import os
import shutil
from pathlib import Path

from fastapi import APIRouter

from bilinotex.core.ffmpeg import ensure_ffmpeg_or_raise
from bilinotex.core.paths import (
    DATA_DIR,
    DOWNLOADS_DIR,
    FRAMES_DIR,
    GRIDS_DIR,
    LOGS_DIR,
    WHISPER_MODELS_DIR,
)
from bilinotex.core.responses import ResponseWrapper as R
from bilinotex.infrastructure.transcription.config import TranscriberConfigManager
from bilinotex.infrastructure.transcription.whisper.service import check_model_downloaded
from bilinotex.services.task_executor import task_executor

router = APIRouter()
transcriber_config_manager = TranscriberConfigManager()


@router.get("/sys_health")
async def sys_health():
    """结构化健康状态——任何子项异常都不应让整个 endpoint 5xx。

    每个字段：'ok' | 'missing' | 'error'。
    前端 useCheckBackend 用 /sys_check 做存活判定（不依赖外部依赖），
    /sys_health 用来在设置页区分「后端没起」vs「后端起了但 ffmpeg 缺」vs「DB 写不进去」等更细的状态。
    """
    ffmpeg_status = "ok"
    try:
        ensure_ffmpeg_or_raise()
    except Exception:
        ffmpeg_status = "missing"

    db_status = "ok"
    try:
        from bilinotex.infrastructure.db.engine import engine
        from sqlalchemy import text
        with engine.connect() as conn:
            conn.execute(text("SELECT 1"))
    except Exception:
        db_status = "error"

    # 当前转写器配置 + 模型是否已下载（用 model.bin 落盘判定，与 transcriber 加载逻辑一致）
    whisper_info: dict = {"size": None, "type": None, "downloaded": False, "checked": False}
    try:
        cfg = transcriber_config_manager.get_config()
        size = cfg["whisper_model_size"]
        ttype = cfg["transcriber_type"]
        whisper_info["size"] = size
        whisper_info["type"] = ttype
        # 只有本地引擎才有「下载」概念；bcut / groq 在线引擎跳过
        if ttype == "fast-whisper":
            whisper_info["downloaded"] = check_model_downloaded(size, "whisper")
            whisper_info["checked"] = True
    except Exception:
        pass

    return R.success(data={
        "backend": "ok",
        "ffmpeg": ffmpeg_status,
        "db": db_status,
        "whisper_model": whisper_info,
    })


@router.get("/sys_check")
async def sys_check():
    """轻量存活判定：后端进程能响应这个 endpoint 就算「起来了」，不查外部依赖。

    供前端 useCheckBackend 启动轮询使用。
    """
    return R.success()


@router.get("/deploy_status")
async def deploy_status():
    """返回部署监控所需的所有状态信息。

    所有子项都用 try 包起来——监控页本身不应该被任何一个子项打死。
    特别是 torch：它只在 fast-whisper 路径用得到，用 Groq / 必剪在线
    引擎的轻量部署完全可以不装，那种情况这个 endpoint 不应该 500。
    """
    # CUDA 状态（faster-whisper 走 ctranslate2，优先用它检测）
    try:
        import ctranslate2
        cuda_available = ctranslate2.get_cuda_device_count() > 0
        cuda_info = {
            "available": cuda_available,
            "torch_installed": False,
            "version": f"ctranslate2 {ctranslate2.__version__}" if cuda_available else None,
            "gpu_name": None,
        }
        if cuda_available:
            try:
                import torch
                cuda_info["torch_installed"] = True
                cuda_info["version"] = torch.version.cuda
                cuda_info["gpu_name"] = torch.cuda.get_device_name(0)
            except Exception:
                try:
                    import subprocess
                    out = subprocess.check_output(
                        ["nvidia-smi", "--query-gpu=name", "--format=csv,noheader"],
                        text=True, timeout=5,
                    ).strip().splitlines()
                    if out:
                        cuda_info["gpu_name"] = out[0]
                except Exception:
                    pass
    except Exception:
        cuda_info = {
            "available": False,
            "torch_installed": False,
            "version": None,
            "gpu_name": None,
        }

    # Whisper 模型 / 转写器配置 + 本地下载状态
    try:
        transcriber_cfg = transcriber_config_manager.get_config()
        size = transcriber_cfg["whisper_model_size"]
        ttype = transcriber_cfg["transcriber_type"]
        if ttype == "fast-whisper":
            downloaded = check_model_downloaded(size, "whisper")
        else:
            downloaded = False  # 在线引擎无下载概念
        whisper_info = {
            "model_size": size,
            "transcriber_type": ttype,
            "downloaded": downloaded,
        }
    except Exception:
        whisper_info = {"model_size": None, "transcriber_type": None, "downloaded": False}

    # FFmpeg 状态
    try:
        ensure_ffmpeg_or_raise()
        ffmpeg_ok = True
    except Exception:
        ffmpeg_ok = False

    return R.success(data={
        "backend": {"status": "running", "port": int(os.getenv("BACKEND_PORT", 8483))},
        "cuda": cuda_info,
        "whisper": whisper_info,
        "ffmpeg": {"available": ffmpeg_ok},
    })


# ---------------- 存储维护：统计 / 一键清理 ----------------

# 可一键清理的白名单：仅可重建的缓存目录。绝不接受前端传入路径。
_CLEARABLE_CACHE_DIRS = {
    "downloads": DOWNLOADS_DIR,
    "frames": FRAMES_DIR,
    "grids": GRIDS_DIR,
}


def _dir_size_bytes(path: Path) -> int:
    if not path.exists():
        return 0
    total = 0
    seen = set()
    for p in path.rglob("*"):
        try:
            if p.is_file():
                # 软链（HF cache 的 snapshots → blobs）按真实路径去重，避免同一文件重复计数
                real = os.path.realpath(p)
                if real in seen:
                    continue
                seen.add(real)
                total += os.stat(real).st_size
        except OSError:
            pass
    return total


def _clear_dir_contents(path: Path) -> None:
    """清空目录内容但保留目录本身；单个条目失败（如被占用）时跳过。"""
    if not path.is_dir():
        return
    for child in path.iterdir():
        try:
            if child.is_dir():
                shutil.rmtree(child, ignore_errors=True)
            else:
                child.unlink()
        except OSError:
            pass


def _truncate_logs() -> None:
    """日志用截断而非删除：app.log 被 FileHandler 持有、启动日志被启动器
    stdout 持有，Windows 上删除会 PermissionError，截断字节归零后可继续写。"""
    if not LOGS_DIR.is_dir():
        return
    for f in LOGS_DIR.iterdir():
        if not f.is_file():
            continue
        try:
            with open(f, "w", encoding="utf-8"):
                pass
        except OSError:
            pass


@router.get("/storage_stats")
async def storage_stats():
    """各目录占用统计（字节）：缓存/日志为可清理项，模型/数据只读展示，不参与清理。"""
    cache = {k: _dir_size_bytes(v) for k, v in _CLEARABLE_CACHE_DIRS.items()}
    cache["total"] = sum(cache.values())
    return R.success(data={
        "cache": cache,
        "logs": {"total": _dir_size_bytes(LOGS_DIR)},
        "models": {"total": _dir_size_bytes(WHISPER_MODELS_DIR)},
        "data": {"total": _dir_size_bytes(DATA_DIR)},
        "active_tasks": task_executor.active_count,
    })


@router.post("/clear_storage")
async def clear_storage(payload: dict | None = None):
    """一键清理：只接受白名单目标 cache / logs，默认两者都清。"""
    targets = (payload or {}).get("targets") or ["cache", "logs"]
    if not isinstance(targets, list):
        return R.error(msg="targets 必须是数组", code=400)
    unknown = [t for t in targets if t not in ("cache", "logs")]
    if unknown:
        return R.error(msg=f"不支持的清理目标: {unknown}", code=400)
    if task_executor.active_count > 0:
        return R.error(msg="有任务正在执行中，请等待任务结束后再清理", code=409)

    freed = 0
    if "cache" in targets:
        for d in _CLEARABLE_CACHE_DIRS.values():
            freed += _dir_size_bytes(d)
            _clear_dir_contents(d)
    if "logs" in targets:
        freed += _dir_size_bytes(LOGS_DIR)
        _truncate_logs()
    return R.success(data={"freed": freed}, msg="清理完成")
