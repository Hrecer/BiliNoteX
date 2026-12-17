from typing import Any, Optional

from fastapi import APIRouter
from pydantic import BaseModel

from bilinotex.infrastructure.storage.model_providers import (
    get_config,
    list_remote_models,
    resolve_model,
    resolve_smart_config,
    save_config,
)
from bilinotex.core.responses import ResponseWrapper as R

router = APIRouter()


@router.get("/model_config")
def read_model_config():
    try:
        return R.success(data=get_config())
    except Exception as e:
        return R.error(msg=f"读取模型配置失败: {e}")


@router.put("/model_config")
def write_model_config(data: dict[str, Any]):
    try:
        return R.success(data=save_config(data), msg="模型配置已保存")
    except ValueError as e:
        return R.error(msg=str(e))
    except Exception as e:
        return R.error(msg=f"保存模型配置失败: {e}")


class ResolveSmartConfigRequest(BaseModel):
    model_name: str


@router.post("/model_config/resolve")
def resolve_model_smart_config(data: ResolveSmartConfigRequest):
    try:
        return R.success(data=resolve_smart_config(data.model_name))
    except Exception as e:
        return R.error(msg=f"解析智能配置失败: {e}")


class FetchModelsRequest(BaseModel):
    base_url: str
    api_key: str


@router.post("/model_config/fetch_models")
def fetch_remote_models(data: FetchModelsRequest):
    try:
        return R.success(data=list_remote_models(data.base_url.strip(), data.api_key.strip()))
    except Exception as e:
        return R.error(msg=f"拉取模型列表失败: {e}")


class TestProviderRequest(BaseModel):
    provider_id: Optional[str] = None
    model_name: Optional[str] = None
    base_url: Optional[str] = None
    api_key: Optional[str] = None


@router.post("/model_config/test")
def test_model_connection(data: TestProviderRequest):
    try:
        if data.base_url:
            models = list_remote_models(data.base_url.strip(), (data.api_key or "").strip())
            available = {item["id"] for item in models}
        else:
            resolved = resolve_model(data.provider_id, data.model_name)
            models = list_remote_models(resolved["base_url"], resolved["api_key"])
            available = {item["id"] for item in models}
            data.model_name = resolved["model_name"]

        if data.model_name and available and data.model_name not in available:
            return R.error(msg=f"连接成功，但模型列表中未找到 {data.model_name}")
        return R.success(msg=f"连接成功，共 {len(models)} 个模型")
    except Exception as e:
        return R.error(msg=f"连接失败: {e}")