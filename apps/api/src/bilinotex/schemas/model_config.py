from dataclasses import dataclass
from typing import Any, Optional


@dataclass
class ModelConfig:
    """
    存储每个模型提供商的调用参数信息，用于从 JSON 配置读取并动态构建 GPT 调用实例。
    """
    name: str                   # 展示名，如 "GPT-4 Turbo"（用于前端展示）
    provider: str               # 模型提供商，如 "openai"、"qwen"、"deepseek"
    api_key: str                # 调用该模型使用的 API Key
    base_url: str               # 模型 API 接口地址（OpenAI SDK兼容）
    model_name: str             # 实际请求用的模型名称，如 "gpt-4-turbo"
    reasoning_level: Optional[str] = None
    reasoning_map: Optional[dict[str, Any]] = None
    max_output_tokens: Optional[int] = None
    max_output_map: Optional[dict[str, Any]] = None