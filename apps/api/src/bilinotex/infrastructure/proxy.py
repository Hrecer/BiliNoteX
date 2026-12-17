"""自动代理检测。

后端始终自动识别当前系统代理，并把它注入到所有出网请求里。

识别优先级：
1. 外部环境变量 HTTP_PROXY / HTTPS_PROXY / ALL_PROXY（含小写）
2. 操作系统系统代理—— Windows 读注册表、macOS 读系统网络配置
   （代理软件打开「系统代理」后即可被识别）

结果缓存几秒，换端口后无需重启即可生效。
本地地址（localhost / 127.0.0.1）和 NO_PROXY 命中的地址会自动跳过代理。
"""
import os
import sys
import time
import urllib.parse
import urllib.request
from typing import Optional

# 环境变量优先级：https 优先，其余按常见约定顺序
_ENV_PROXY_KEYS = (
    "HTTPS_PROXY", "https_proxy",
    "HTTP_PROXY", "http_proxy",
    "ALL_PROXY", "all_proxy",
)

# apply_to_env 需要写全大小写别名，覆盖不同库的读取习惯
_ENV_ALIASES = (
    "HTTP_PROXY", "HTTPS_PROXY", "ALL_PROXY",
    "http_proxy", "https_proxy", "all_proxy",
)

_LOOPBACK_HOSTS = {"localhost", "127.0.0.1", "::1", "0.0.0.0"}

# 模块级缓存：多个 ProxyConfigManager 实例共享，避免每次都读系统设置
_cached_url: Optional[str] = None
_cache_expires_at: float = 0.0
_cache_ttl_seconds = 3.0

# 本模块写入环境变量的记录（key -> value）。检测时若当前值与记录一致，
# 说明是「自己写进去的」，不能作为检测来源；否则会把旧代理当成外部配置，
# 代理关闭 / 换端口后仍走旧代理。
_applied_env: dict[str, str] = {}


def _normalize_proxy_url(url: str) -> str:
    """Windows 注册表里的代理值可能不带协议头（如 127.0.0.1:1234），补成 http://。"""
    url = url.strip()
    if not url:
        return ""
    if "://" not in url:
        return f"http://{url}"
    return url


def _is_self_applied(key: str, value: str) -> bool:
    """判断该 env 值是否由 apply_to_env 写入。

    Windows 的环境变量不区分大小写，写入 HTTP_PROXY 后 http_proxy 读到的
    也是同一个值，但记录里只有大写 key，所以三种写法都要检查。
    """
    return value in (
        _applied_env.get(key),
        _applied_env.get(key.upper()),
        _applied_env.get(key.lower()),
    )


def _detect_env_proxy() -> Optional[str]:
    for key in _ENV_PROXY_KEYS:
        value = os.environ.get(key)
        if not value or not value.strip():
            continue
        if _is_self_applied(key, value.strip()):
            # 这是 apply_to_env 自己写进去的，不能作为检测来源
            continue
        return _normalize_proxy_url(value)
    return None


def _detect_windows_proxy() -> Optional[str]:
    try:
        import winreg
    except ImportError:
        return None

    try:
        with winreg.OpenKey(
            winreg.HKEY_CURRENT_USER,
            r"Software\Microsoft\Windows\CurrentVersion\Internet Settings",
        ) as key:
            enabled, _ = winreg.QueryValueEx(key, "ProxyEnable")
            if not enabled:
                return None
            server, _ = winreg.QueryValueEx(key, "ProxyServer")
    except OSError:
        return None

    if not server:
        return None

    # ProxyServer 可能是 "host:port" 或 "http=host:port;https=host:port"
    if "=" in server:
        mapping = {
            item.split("=", 1)[0].strip().lower(): item.split("=", 1)[1].strip()
            for item in server.split(";")
            if "=" in item
        }
        server = mapping.get("https") or mapping.get("http") or ""
    return _normalize_proxy_url(server) or None


def _detect_macos_proxy() -> Optional[str]:
    getter = getattr(urllib.request, "getproxies_macosx_sysconf", None)
    if getter is None:
        return None
    try:
        proxies = getter()
    except Exception:
        return None
    for scheme in ("https", "http"):
        value = proxies.get(scheme)
        if value and value.strip():
            return _normalize_proxy_url(value)
    return None


def _detect_os_proxy() -> Optional[str]:
    if sys.platform == "win32":
        return _detect_windows_proxy()
    if sys.platform == "darwin":
        return _detect_macos_proxy()
    return None


def _detect_proxy_url() -> Optional[str]:
    return _detect_env_proxy() or _detect_os_proxy()


def _is_bypassed(host: str) -> bool:
    if not host:
        return False
    if host.lower() in _LOOPBACK_HOSTS:
        return True
    try:
        return urllib.request.proxy_bypass(host)
    except Exception:
        return False


def _sync_env(proxy: Optional[str]) -> None:
    """让环境变量与检测结果保持一致，供只认环境变量的库使用。"""
    if proxy:
        for key in _ENV_ALIASES:
            existing = os.environ.get(key)
            os.environ[key] = proxy
            # 只记录真正由我们改写的 key；外部本来就有同值的不记录，
            # 这样 Linux / Docker 下外部环境变量仍能被后续检测识别
            if existing != proxy:
                _applied_env[key] = proxy
            else:
                _applied_env.pop(key, None)
        return

    # 代理已关闭：只清理此前由本模块写入的变量，避免误删外部配置
    for key, value in list(_applied_env.items()):
        if os.environ.get(key) == value:
            os.environ.pop(key, None)
        _applied_env.pop(key, None)


class ProxyConfigManager:
    """全局代理检测器（自动模式，无用户配置）。"""

    def get_proxy_url(self, force_refresh: bool = False) -> Optional[str]:
        global _cached_url, _cache_expires_at
        now = time.monotonic()
        if force_refresh or now >= _cache_expires_at:
            _cached_url = _detect_proxy_url()
            _cache_expires_at = now + _cache_ttl_seconds
            _sync_env(_cached_url)
        return _cached_url

    def proxy_for_url(self, url: Optional[str]) -> Optional[str]:
        """返回该 URL 实际应使用的代理；本地地址 / NO_PROXY 命中时返回 None。"""
        proxy = self.get_proxy_url()
        if not proxy or not url:
            return proxy
        try:
            host = urllib.parse.urlsplit(url).hostname or ""
        except Exception:
            return proxy
        return None if _is_bypassed(host) else proxy

    def apply_to_env(self) -> Optional[str]:
        """把检测到的代理写入环境变量，供 huggingface_hub / requests 等只认环境变量的库使用。"""
        return self.get_proxy_url(force_refresh=True)

    @staticmethod
    def clear_cache() -> None:
        """测试用：清空检测缓存。"""
        global _cached_url, _cache_expires_at
        _cached_url = None
        _cache_expires_at = 0.0

    @classmethod
    def set_cache_ttl(cls, seconds: float) -> None:
        global _cache_ttl_seconds
        _cache_ttl_seconds = seconds