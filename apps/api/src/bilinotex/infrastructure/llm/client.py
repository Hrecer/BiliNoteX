"""统一构造 OpenAI 兼容客户端：自动注入系统代理 + 校验 api_key。

为什么要这一层：
  - 代理：openai SDK 默认只认进程级 HTTP_PROXY 环境变量，不会读取 Windows
    系统代理；这里通过 ProxyConfigManager 自动识别系统代理并显式注入
    httpx.Client，用户无需在设置页填写任何地址。本地模型地址会自动跳过代理。
  - api_key 校验：空 key 会让 httpx 拼出非法 header `Bearer `，抛出
    `httpx.LocalProtocolError: Illegal header value b'Bearer '` 这种天书报错。
    在入口挡掉，给用户「xxx 的 API Key 未配置」这种能看懂的提示。
"""
from typing import Optional

from openai import OpenAI

from bilinotex.infrastructure.proxy import ProxyConfigManager
from bilinotex.core.logging import get_logger

logger = get_logger(__name__)


def build_openai_client(
    api_key: Optional[str],
    base_url: Optional[str],
    *,
    key_label: str = "API Key",
    timeout: Optional[float] = None,
) -> OpenAI:
    """构造 OpenAI 客户端。api_key 为空直接抛清晰错误；代理已配置则注入。

    key_label 用于错误提示，例如 "Groq 的 API Key" / "OpenAI 供应商的 API Key"。
    """
    if not api_key or not str(api_key).strip():
        raise ValueError(f"{key_label} 未配置，请先在「设置」里填写后再使用")

    kwargs = {"api_key": str(api_key).strip(), "base_url": base_url}
    if timeout is not None:
        kwargs["timeout"] = timeout

    import httpx

    proxy_url = ProxyConfigManager().proxy_for_url(base_url or "https://api.openai.com")
    if proxy_url:
        kwargs["http_client"] = httpx.Client(proxy=proxy_url, timeout=timeout or 600.0)
        logger.info(f"OpenAI 客户端走代理: {proxy_url}")
    else:
        # 显式关闭 trust_env：代理关闭后避免环境变量里残留的旧代理继续生效；
        # 本地模型地址也据此稳定走直连
        kwargs["http_client"] = httpx.Client(trust_env=False, timeout=timeout or 600.0)

    return OpenAI(**kwargs)
