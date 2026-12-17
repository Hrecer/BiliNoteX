"""OpenAI 兼容的供应商 / 模型配置（JSON 持久化）。

配置结构如下：
  - provider：name + base_url + api_key（全部按 OpenAI Chat Completions 兼容处理）
  - model：id / enabled / reasoning_levels / default_reasoning_level /
           max_output_tokens / reasoning_map / max_output_map
  - default：默认选中项

不做任何模型上下文预设，也不做自动分块；context 由模型服务端决定。
"""
import json
import os
import re
import threading
import uuid
from pathlib import Path
from typing import Any, Dict, Optional

from bilinotex.core.logging import get_logger
from bilinotex.core.paths import SECRETS_DIR

logger = get_logger(__name__)

_CONFIG_LOCK = threading.Lock()
_CONFIG_PATH = Path(os.getenv("MODEL_PROVIDER_CONFIG_PATH") or (SECRETS_DIR / "model_providers.json"))

_DEFAULT_REASONING_MAP = {"reasoning_effort": "reasoningLevel"}
_DEFAULT_MAX_OUTPUT_MAP = {"max_tokens": "maxOutputTokens"}


def _empty_config() -> Dict[str, Any]:
    return {"providers": [], "default": None}


def _read_raw() -> Dict[str, Any]:
    if not _CONFIG_PATH.exists():
        return _empty_config()
    try:
        data = json.loads(_CONFIG_PATH.read_text(encoding="utf-8"))
    except Exception as e:
        logger.warning(f"读取模型配置失败，按空配置处理: {e}")
        return _empty_config()
    if not isinstance(data, dict):
        return _empty_config()
    return data


def _write_raw(data: Dict[str, Any]) -> None:
    _CONFIG_PATH.parent.mkdir(parents=True, exist_ok=True)
    tmp = _CONFIG_PATH.with_suffix(".tmp")
    tmp.write_text(json.dumps(data, ensure_ascii=False, indent=2), encoding="utf-8")
    tmp.replace(_CONFIG_PATH)


def _clean_levels(value: Any) -> list[str]:
    if not isinstance(value, list):
        return []
    out: list[str] = []
    for item in value:
        text = str(item or "").strip()
        if text and text not in out:
            out.append(text)
    return out


def _clean_map(value: Any) -> Optional[Dict[str, Any]]:
    if value is None or value == "":
        return None
    if not isinstance(value, dict):
        raise ValueError("option map 必须是 JSON 对象")
    return value


def normalize_config(data: Any) -> Dict[str, Any]:
    """校验并规范化前端提交的整份配置。"""
    if not isinstance(data, dict):
        raise ValueError("配置必须是 JSON 对象")

    providers_in = data.get("providers") or []
    if not isinstance(providers_in, list):
        raise ValueError("providers 必须是数组")

    providers: list[dict] = []
    provider_ids: set[str] = set()
    for raw_provider in providers_in:
        if not isinstance(raw_provider, dict):
            raise ValueError("provider 必须是对象")
        provider_id = str(raw_provider.get("id") or "").strip() or str(uuid.uuid4())
        if provider_id in provider_ids:
            raise ValueError(f"供应商 id 重复: {provider_id}")
        provider_ids.add(provider_id)

        name = str(raw_provider.get("name") or "").strip()
        base_url = str(raw_provider.get("base_url") or "").strip()
        if not name:
            raise ValueError("供应商名称不能为空")
        if not base_url:
            raise ValueError(f"供应商「{name}」的 Base URL 不能为空")
        if not base_url.startswith(("http://", "https://")):
            raise ValueError(f"供应商「{name}」的 Base URL 必须以 http:// 或 https:// 开头")

        models: list[dict] = []
        model_ids: set[str] = set()
        for raw_model in raw_provider.get("models") or []:
            if not isinstance(raw_model, dict):
                raise ValueError("model 必须是对象")
            model_id = str(raw_model.get("id") or "").strip()
            if not model_id:
                raise ValueError(f"供应商「{name}」存在空模型名")
            if model_id in model_ids:
                raise ValueError(f"供应商「{name}」存在重复模型: {model_id}")
            model_ids.add(model_id)

            levels = _clean_levels(raw_model.get("reasoning_levels"))
            default_level = str(raw_model.get("default_reasoning_level") or "").strip() or None
            if default_level and default_level not in levels:
                raise ValueError(f"模型「{model_id}」的默认档位不在档位列表中")
            if levels and not default_level:
                default_level = levels[-1]

            max_output = raw_model.get("max_output_tokens")
            if max_output in ("", None):
                max_output = None
            else:
                max_output = int(max_output)
                if max_output <= 0:
                    raise ValueError(f"模型「{model_id}」的最大输出 token 必须大于 0")

            input_format_raw = raw_model.get("input_format")
            if not isinstance(input_format_raw, dict):
                input_format_raw = {}
            input_format = {
                "supportsText": bool(input_format_raw.get("supportsText", True)),
                "supportsImage": bool(input_format_raw.get("supportsImage", False)),
                "supportsVideo": bool(input_format_raw.get("supportsVideo", False)),
                "supportsAudio": bool(input_format_raw.get("supportsAudio", False)),
                "supportsPdf": bool(input_format_raw.get("supportsPdf", False)),
            }

            models.append({
                "id": model_id,
                "name": str(raw_model.get("name") or model_id).strip() or model_id,
                "enabled": bool(raw_model.get("enabled", True)),
                "reasoning_levels": levels,
                "default_reasoning_level": default_level,
                "max_output_tokens": max_output,
                "reasoning_map": _clean_map(raw_model.get("reasoning_map")) or _DEFAULT_REASONING_MAP,
                "max_output_map": _clean_map(raw_model.get("max_output_map")) or _DEFAULT_MAX_OUTPUT_MAP,
                "input_format": input_format,
            })

        providers.append({
            "id": provider_id,
            "name": name,
            "base_url": base_url,
            "api_key": str(raw_provider.get("api_key") or ""),
            "enabled": bool(raw_provider.get("enabled", True)),
            "models": models,
        })

    default = data.get("default")
    if default is not None:
        if not isinstance(default, dict):
            raise ValueError("default 必须是对象")
        provider_id = str(default.get("provider_id") or "").strip()
        model_name = str(default.get("model_name") or "").strip()
        provider = next((p for p in providers if p["id"] == provider_id), None)
        if not provider:
            raise ValueError("默认供应商不存在")
        model = next((m for m in provider["models"] if m["id"] == model_name), None)
        if not model:
            raise ValueError("默认模型不存在")
        level = str(default.get("reasoning_level") or "").strip() or None
        if level and level not in model["reasoning_levels"]:
            level = model["default_reasoning_level"]
        default = {
            "provider_id": provider_id,
            "model_name": model_name,
            "reasoning_level": level,
        }

    return {"providers": providers, "default": default}


def get_config() -> Dict[str, Any]:
    with _CONFIG_LOCK:
        return normalize_config(_read_raw())


def save_config(data: Any) -> Dict[str, Any]:
    normalized = normalize_config(data)
    with _CONFIG_LOCK:
        _write_raw(normalized)
    return normalized


def _find_model(config: Dict[str, Any], provider_id: str, model_name: str):
    provider = next((p for p in config["providers"] if p["id"] == provider_id), None)
    if not provider:
        return None, None
    model = next((m for m in provider["models"] if m["id"] == model_name), None)
    return provider, model


def resolve_model(
    provider_id: Optional[str],
    model_name: Optional[str],
    reasoning_level: Optional[str] = None,
) -> Dict[str, Any]:
    """解析实际调用参数；显式选择优先，否则回退到默认模型。"""
    config = get_config()
    provider_id = (provider_id or "").strip()
    model_name = (model_name or "").strip()

    if not provider_id or not model_name:
        default = config.get("default")
        if not default:
            raise ValueError("尚未配置任何模型，请先在「设置 → AI 模型设置」添加供应商和模型")
        provider_id = default["provider_id"]
        model_name = default["model_name"]
        reasoning_level = reasoning_level or default.get("reasoning_level")

    provider, model = _find_model(config, provider_id, model_name)
    if not provider or not model:
        raise ValueError(f"模型不存在或已被删除: {provider_id}/{model_name}")
    if not provider.get("enabled", True):
        raise ValueError(f"供应商已停用: {provider['name']}")
    if not model.get("enabled", True):
        raise ValueError(f"模型已停用: {model_name}")
    if not provider.get("api_key"):
        raise ValueError(f"供应商「{provider['name']}」尚未填写 API Key")

    levels = model.get("reasoning_levels") or []
    level = (reasoning_level or "").strip() or None
    if levels:
        if level not in levels:
            level = model.get("default_reasoning_level") or levels[-1]
    else:
        level = None

    return {
        "provider_id": provider["id"],
        "provider_name": provider["name"],
        "api_key": provider["api_key"],
        "base_url": provider["base_url"],
        "model_name": model["id"],
        "model_label": model.get("name") or model["id"],
        "reasoning_level": level,
        "reasoning_map": model.get("reasoning_map"),
        "max_output_tokens": model.get("max_output_tokens"),
        "max_output_map": model.get("max_output_map"),
        "input_format": model.get("input_format"),
    }


# 智能配置规则：只匹配“怎么调”，不做上下文预设。
# 认不出的模型返回 matched=False，前端就不会展示任何档位，按普通 OpenAI 请求发送。
_SMART_RULES: list[dict[str, Any]] = [
    {
        "pattern": re.compile(r"(^|[/:_-])(gpt-5|gpt-6|o[1-9]|reason|thinking)", re.I),
        "reasoning_levels": ["minimal", "low", "medium", "high"],
        "default_reasoning_level": "medium",
        "reasoning_map": {"reasoning_effort": "reasoningLevel"},
    },
    {
        "pattern": re.compile(r"claude", re.I),
        "reasoning_levels": ["low", "medium", "high"],
        "default_reasoning_level": "high",
        "reasoning_map": {
            "thinking": {"type": "adaptive"},
            "output_config": {"effort": "reasoningLevel"},
        },
    },
    {
        "pattern": re.compile(r"(glm|qwen|deepseek|kimi|moonshot|minimax)", re.I),
        "reasoning_levels": ["none", "low", "medium", "high"],
        "default_reasoning_level": "high",
        "reasoning_map": {"reasoning_effort": "reasoningLevel"},
    },
]


def resolve_smart_config(model_name: str) -> Dict[str, Any]:
    """按模型名匹配智能配置。只返回“调用参数”，不涉及 contextWindow。"""
    name = (model_name or "").strip()
    for rule in _SMART_RULES:
        if rule["pattern"].search(name):
            return {
                "matched": True,
                "reasoning_levels": list(rule["reasoning_levels"]),
                "default_reasoning_level": rule["default_reasoning_level"],
                "max_output_tokens": None,
                "reasoning_map": rule["reasoning_map"],
                "max_output_map": _DEFAULT_MAX_OUTPUT_MAP,
            }
    return {
        "matched": False,
        "reasoning_levels": [],
        "default_reasoning_level": None,
        "max_output_tokens": None,
        "reasoning_map": {},
        "max_output_map": {},
    }


def list_remote_models(base_url: str, api_key: str) -> list[dict]:
    from bilinotex.infrastructure.llm.client import build_openai_client

    logger.info(f"拉取远程模型列表: {base_url}")
    client = build_openai_client(api_key=api_key, base_url=base_url, key_label="API Key")
    result = client.models.list()
    items = []
    for model in getattr(result, "data", []) or []:
        model_id = getattr(model, "id", None)
        if model_id:
            items.append({"id": model_id})
    items.sort(key=lambda item: item["id"])
    return items