import json
import os
import uuid
from typing import Optional
from urllib.parse import urlparse

from fastapi import APIRouter, HTTPException, BackgroundTasks, UploadFile, File
from pydantic import BaseModel, field_validator, model_validator
from dataclasses import asdict

from bilinotex.shared.enums.error_codes import NoteErrorEnum
from bilinotex.shared.enums.download_quality import DownloadQuality
from bilinotex.exceptions.note_error import NoteError
from bilinotex.services.note_pipeline.orchestrator import NoteGenerator, logger
from bilinotex.services.task_executor import task_executor
from bilinotex.core.responses import ResponseWrapper as R
from bilinotex.shared.url import extract_video_id, normalize_video_url
from bilinotex.api.validators.video_url_validator import is_supported_video_url
from fastapi import Request
from fastapi.responses import StreamingResponse
import httpx
from bilinotex.shared.enums.task_status import TaskStatus

router = APIRouter()


class RecordRequest(BaseModel):
    video_id: str
    platform: str


class VideoRequest(BaseModel):
    video_url: str
    platform: str
    quality: DownloadQuality
    screenshot: Optional[bool] = False
    link: Optional[bool] = False
    model_name: str
    provider_id: str
    reasoning_level: Optional[str] = None
    task_id: Optional[str] = None
    format: Optional[list] = []
    style: str = None
    extras: Optional[str]=None
    video_understanding: Optional[bool] = False
    video_interval: Optional[int] = 0
    grid_size: Optional[list] = []
    verify_transcript: Optional[bool] = False

    @model_validator(mode="before")
    @classmethod
    def normalize_url(cls, data):
        # 稍后再看/收藏夹/带追踪参数的 B 站链接先规范化成标准 /video/BVxxx 形式，
        # 后续校验和 yt-dlp 下载拿到的都是干净链接
        if isinstance(data, dict) and data.get("platform") == "bilibili" and data.get("video_url"):
            data["video_url"] = normalize_video_url(str(data["video_url"]))
        return data

    @field_validator("video_url")
    def validate_supported_url(cls, v):
        url = str(v)
        parsed = urlparse(url)
        if parsed.scheme in ("http", "https"):
            # 是网络链接，继续用原有平台校验
            if not is_supported_video_url(url):
                raise NoteError(code=NoteErrorEnum.PLATFORM_NOT_SUPPORTED.code,
                                message=NoteErrorEnum.PLATFORM_NOT_SUPPORTED.message)

        return v


from bilinotex.core.paths import NOTE_RESULTS_DIR, UPLOADS_DIR
NOTE_OUTPUT_DIR = str(NOTE_RESULTS_DIR)
UPLOAD_DIR = str(UPLOADS_DIR)


def save_note_to_file(task_id: str, note):
    os.makedirs(NOTE_OUTPUT_DIR, exist_ok=True)
    with open(os.path.join(NOTE_OUTPUT_DIR, f"{task_id}.json"), "w", encoding="utf-8") as f:
        json.dump(asdict(note), f, ensure_ascii=False, indent=2)


def run_note_task(task_id: str, video_url: str, platform: str, quality: DownloadQuality,
                  link: bool = False, screenshot: bool = False, model_name: str = None, provider_id: str = None,
                  reasoning_level: str = None,
                  _format: list = None, style: str = None, extras: str = None, video_understanding: bool = False,
                  video_interval=0, grid_size=[], verify_transcript: bool = False
                  ):

    if not model_name or not provider_id:
        raise HTTPException(status_code=400, detail="请选择模型和提供者")

    def _execute_note_task():
        return NoteGenerator().generate(
            video_url=video_url,
            platform=platform,
            quality=quality,
            task_id=task_id,
            model_name=model_name,
            provider_id=provider_id,
            reasoning_level=reasoning_level,
            link=link,
            _format=_format,
            style=style,
            extras=extras,
            screenshot=screenshot,
            video_understanding=video_understanding,
            video_interval=video_interval,
            grid_size=grid_size,
            verify_transcript=verify_transcript,
        )

    logger.info(f"任务进入执行队列 (task_id={task_id})")
    note = task_executor.run(_execute_note_task)
    logger.info(f"Note generated: {task_id}")
    if not note or not note.markdown:
        logger.warning(f"任务 {task_id} 执行失败，跳过保存")
        return
    save_note_to_file(task_id, note)

    # 自动建立向量索引（用于 AI 问答），失败不影响笔记生成
    try:
        from bilinotex.infrastructure.storage.vector_store import VectorStoreManager
        VectorStoreManager().index_task(task_id)
    except Exception as e:
        logger.warning(f"向量索引失败（不影响笔记）: {e}")


@router.post('/delete_task')
def delete_task(data: RecordRequest):
    try:
        deleted = NoteGenerator().delete_note(video_id=data.video_id, platform=data.platform)
        if not deleted:
            return R.error(msg='未找到对应的笔记任务', code=404)
        return R.success(msg=f'删除成功（{deleted} 个任务）')
    except Exception as e:
        return R.error(msg=e)


@router.post("/upload")
async def upload(file: UploadFile = File(...)):
    os.makedirs(UPLOAD_DIR, exist_ok=True)
    file_location = os.path.join(UPLOAD_DIR, file.filename)

    with open(file_location, "wb+") as f:
        f.write(await file.read())

    # 假设你静态目录挂载了 /uploads
    return R.success({"url": f"/uploads/{file.filename}"})


@router.post("/generate_note")
def generate_note(data: VideoRequest, background_tasks: BackgroundTasks):
    try:
        # 原片跳转依赖视频理解；两者又都依赖模型视觉能力，缺一不可
        link_format_requested = "link" in (data.format or [])
        if link_format_requested and not data.video_understanding:
            logger.warning("拒绝 generate_note：原片跳转需要同时开启视频理解")
            return R.error(
                msg="原片跳转依赖视频理解，请先开启视频理解",
                code=300104,
                data={"reason": "original_link_requires_video_understanding"},
            )
        if data.video_understanding or link_format_requested:
            from bilinotex.infrastructure.storage.model_providers import resolve_model

            try:
                resolved = resolve_model(data.provider_id, data.model_name, data.reasoning_level)
            except Exception:
                resolved = None  # 模型解析失败交给后续流程报出更具体的错误
            if resolved is not None:
                input_format = resolved.get("input_format") or {}
                if not input_format.get("supportsImage"):
                    feature = "视频理解" if data.video_understanding else "原片跳转"
                    logger.warning(
                        f"拒绝 generate_note：模型 {data.model_name} 未开启视觉能力，不能使用{feature}"
                    )
                    return R.error(
                        msg=f"当前模型未开启「视觉」能力，不能使用{feature}",
                        code=300103,
                        data={
                            "reason": (
                                "video_understanding_requires_vision"
                                if data.video_understanding
                                else "original_link_requires_vision"
                            )
                        },
                    )

        # FFmpeg 门禁：ffmpeg 由用户自行安装，未就绪时在创建任务前直接拒绝
        from bilinotex.core.ffmpeg import check_ffmpeg_exists
        if not check_ffmpeg_exists():
            logger.warning("拒绝 generate_note：未检测到 ffmpeg")
            return R.error(
                msg="未检测到 FFmpeg，请先安装，并将安装路径写入 .env 的 FFMPEG_BIN_PATH",
                code=300105,
                data={"reason": "ffmpeg_not_ready"},
            )

        # 就绪门禁：本地转写引擎（fast-whisper）必须等模型就位后才能跑视频，
        # 模型需用户自行下载，未就绪时在创建任务前直接拒绝并引导到设置页。
        from bilinotex.infrastructure.transcription.config import TranscriberConfigManager
        readiness = TranscriberConfigManager().is_model_ready()
        if not readiness["ready"]:
            logger.warning(f"拒绝 generate_note：{readiness['reason']}")
            return R.error(
                msg=readiness["reason"],
                code=300102,
                data={
                    "reason": "transcriber_model_not_ready",
                    "transcriber_type": readiness["transcriber_type"],
                    "model_size": readiness["model_size"],
                },
            )

        video_id = extract_video_id(data.video_url, data.platform)
        if data.task_id:
            # 如果传了task_id，说明是重试！
            task_id = data.task_id
            logger.info(f"重试模式，复用已有 task_id={task_id}")
        else:
            # 正常新建任务
            task_id = str(uuid.uuid4())

        # 统一先写入 PENDING，表示已进入队列等待串行执行
        NoteGenerator()._update_status(task_id, TaskStatus.PENDING)

        background_tasks.add_task(run_note_task, task_id, data.video_url, data.platform, data.quality, data.link,
                                  data.screenshot, data.model_name, data.provider_id, data.reasoning_level,
                                  data.format, data.style,
                                  data.extras, data.video_understanding, data.video_interval, data.grid_size,
                                  data.verify_transcript)
        return R.success({"task_id": task_id})
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/task_status/{task_id}")
def get_task_status(task_id: str):
    status_path = os.path.join(NOTE_OUTPUT_DIR, f"{task_id}.status.json")
    result_path = os.path.join(NOTE_OUTPUT_DIR, f"{task_id}.json")

    # 优先读状态文件
    if os.path.exists(status_path):
        with open(status_path, "r", encoding="utf-8") as f:
            status_content = json.load(f)

        status = status_content.get("status")
        message = status_content.get("message", "")

        if status == TaskStatus.SUCCESS.value:
            # 成功状态的话，继续读取最终笔记内容
            if os.path.exists(result_path):
                with open(result_path, "r", encoding="utf-8") as rf:
                    result_content = json.load(rf)
                return R.success({
                    "status": status,
                    "result": result_content,
                    "message": message,
                    "task_id": task_id
                })
            else:
                # 理论上不会出现，保险处理
                return R.success({
                    "status": TaskStatus.PENDING.value,
                    "message": "任务完成，但结果文件未找到",
                    "task_id": task_id
                })

        if status == TaskStatus.FAILED.value:
            return R.error(message or "任务失败", code=500)

        # 处理中状态
        return R.success({
            "status": status,
            "message": message,
            "task_id": task_id
        })

    # 没有状态文件，但有结果
    if os.path.exists(result_path):
        with open(result_path, "r", encoding="utf-8") as f:
            result_content = json.load(f)
        return R.success({
            "status": TaskStatus.SUCCESS.value,
            "result": result_content,
            "task_id": task_id
        })

    # 什么都没有，默认PENDING
    return R.success({
        "status": TaskStatus.PENDING.value,
        "message": "任务排队中",
        "task_id": task_id
    })


@router.get("/image_proxy")
async def image_proxy(request: Request, url: str):
    headers = {
        "Referer": "https://www.bilibili.com/",
        "User-Agent": request.headers.get("User-Agent", ""),
    }

    try:
        async with httpx.AsyncClient(timeout=10.0) as client:
            resp = await client.get(url, headers=headers)

            if resp.status_code != 200:
                raise HTTPException(status_code=resp.status_code, detail="图片获取失败")

            content_type = resp.headers.get("Content-Type", "image/jpeg")
            return StreamingResponse(
                resp.aiter_bytes(),
                media_type=content_type,
                headers={
                    "Cache-Control": "public, max-age=86400",  #  缓存一天
                    "Content-Type": content_type,
                }
            )
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
