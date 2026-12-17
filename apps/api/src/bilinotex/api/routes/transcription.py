from typing import Optional

from fastapi import APIRouter
from pydantic import BaseModel

from bilinotex.core.responses import ResponseWrapper as R
from bilinotex.infrastructure.transcription.config import TranscriberConfigManager
from bilinotex.infrastructure.transcription.whisper.registry import BUILTIN_WHISPER_MODELS, get_registry
from bilinotex.infrastructure.transcription.whisper.service import check_model_downloaded

router = APIRouter()
transcriber_config_manager = TranscriberConfigManager()


AVAILABLE_TRANSCRIBER_TYPES = [
    {"value": "bcut", "label": "必剪（在线）"},
    {"value": "fast-whisper", "label": "Faster Whisper（本地）"},
    {"value": "groq", "label": "Groq（在线）"},
]


class TranscriberConfigRequest(BaseModel):
    transcriber_type: str
    whisper_model_size: Optional[str] = None
    groq_api_key: Optional[str] = None
    groq_base_url: Optional[str] = None
    groq_model: Optional[str] = None


@router.get("/transcriber_config")
def get_transcriber_config():
    registry = get_registry()
    config = transcriber_config_manager.get_config()
    return R.success(data={
        **config,
        "available_types": AVAILABLE_TRANSCRIBER_TYPES,
        # 内置可见档位 + 用户自定义模型，供前端下拉
        "whisper_model_sizes": registry.visible_model_names(),
        "whisper_builtin_models": BUILTIN_WHISPER_MODELS,
        "whisper_custom_models": registry.get_custom_models(),
    })


@router.post("/transcriber_config")
def update_transcriber_config(data: TranscriberConfigRequest):
    config = transcriber_config_manager.update_config(
        transcriber_type=data.transcriber_type,
        whisper_model_size=data.whisper_model_size,
        groq_api_key=data.groq_api_key,
        groq_base_url=data.groq_base_url,
        groq_model=data.groq_model,
    )
    return R.success(data=config)


class WhisperCustomModelRequest(BaseModel):
    name: str
    target: str  # HF repo_id（如 Systran/faster-whisper-large-v3）或本地模型目录路径


@router.get("/whisper_models")
def list_whisper_models():
    """列出内置 + 用户自定义的 whisper 模型映射。"""
    reg = get_registry()
    return R.success(data={"builtin": BUILTIN_WHISPER_MODELS, "custom": reg.get_custom_models()})


@router.post("/whisper_models")
def add_whisper_model(data: WhisperCustomModelRequest):
    """新增自定义 whisper 模型映射（名称 → HF repo_id 或本地路径）。"""
    try:
        custom = get_registry().add_custom_model(data.name, data.target)
    except ValueError as e:
        return R.error(msg=str(e))
    return R.success(data={"custom": custom}, msg="已添加自定义模型")


@router.delete("/whisper_models/{name}")
def delete_whisper_model(name: str):
    """删除自定义 whisper 模型映射（不会删除已下载的模型文件）。"""
    custom = get_registry().remove_custom_model(name)
    return R.success(data={"custom": custom}, msg="已删除自定义模型")


# ---- Whisper 模型就绪状态查询 ----
# 模型由用户自行下载到本地，本接口只做只读检查，不提供任何下载能力。

@router.get("/transcriber_models_status")
def get_transcriber_models_status():
    """返回所有 whisper 模型的本地就绪状态（含用户自定义模型）。"""
    statuses = []
    for size in get_registry().visible_model_names():
        downloaded = check_model_downloaded(size, "whisper")
        statuses.append({"model_size": size, "downloaded": downloaded})

    return R.success(data={"whisper": statuses})
