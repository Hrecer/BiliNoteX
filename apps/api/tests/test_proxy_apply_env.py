import importlib.util
import os
import pathlib
import unittest
from unittest.mock import patch

ROOT = pathlib.Path(__file__).resolve().parents[1]
MODULE_PATH = ROOT / "src" / "bilinotex" / "infrastructure" / "proxy.py"
spec = importlib.util.spec_from_file_location("proxy_config", MODULE_PATH)
if spec is None or spec.loader is None:
    raise ImportError("proxy_config module spec not found")
pcm = importlib.util.module_from_spec(spec)
spec.loader.exec_module(pcm)
ProxyConfigManager = pcm.ProxyConfigManager

PROXY_ENV_KEYS = (
    "HTTP_PROXY", "HTTPS_PROXY", "ALL_PROXY",
    "http_proxy", "https_proxy", "all_proxy",
)


class TestAutoProxyDetection(unittest.TestCase):
    def setUp(self):
        self._saved = {k: os.environ.get(k) for k in PROXY_ENV_KEYS}
        for k in PROXY_ENV_KEYS:
            os.environ.pop(k, None)
        pcm._applied_env.clear()
        ProxyConfigManager.clear_cache()

    def tearDown(self):
        for k, v in self._saved.items():
            if v is None:
                os.environ.pop(k, None)
            else:
                os.environ[k] = v
        pcm._applied_env.clear()
        ProxyConfigManager.clear_cache()

    def test_env_proxy_detected(self):
        os.environ["HTTPS_PROXY"] = "http://10.0.0.1:1080"
        self.assertEqual(ProxyConfigManager().get_proxy_url(), "http://10.0.0.1:1080")

    def test_normalize_without_scheme(self):
        os.environ["HTTP_PROXY"] = "127.0.0.1:7890"
        self.assertEqual(ProxyConfigManager().get_proxy_url(), "http://127.0.0.1:7890")

    def test_system_proxy_used_when_no_env(self):
        with patch.object(pcm, "_detect_os_proxy", return_value="http://127.0.0.1:7890"):
            self.assertEqual(ProxyConfigManager().get_proxy_url(), "http://127.0.0.1:7890")

    def test_no_proxy_returns_none(self):
        with patch.object(pcm, "_detect_os_proxy", return_value=None):
            self.assertIsNone(ProxyConfigManager().get_proxy_url())

    def test_apply_to_env_exports_all_aliases_and_cleans_up(self):
        with patch.object(pcm, "_detect_os_proxy", return_value="http://127.0.0.1:7890"):
            returned = ProxyConfigManager().apply_to_env()
        self.assertEqual(returned, "http://127.0.0.1:7890")
        for k in PROXY_ENV_KEYS:
            self.assertEqual(os.environ.get(k), "http://127.0.0.1:7890", k)

        # 代理关闭后，apply_to_env 应清理自己写进去的变量
        with patch.object(pcm, "_detect_os_proxy", return_value=None):
            ProxyConfigManager.clear_cache()
            self.assertIsNone(ProxyConfigManager().apply_to_env())
        for k in PROXY_ENV_KEYS:
            self.assertIsNone(os.environ.get(k), k)

    def test_proxy_closed_does_not_return_stale_env(self):
        with patch.object(pcm, "_detect_os_proxy", return_value="http://127.0.0.1:7890"):
            ProxyConfigManager().apply_to_env()

        with patch.object(pcm, "_detect_os_proxy", return_value=None):
            ProxyConfigManager.clear_cache()
            self.assertIsNone(ProxyConfigManager().get_proxy_url())
            # 检测到代理关闭时应顺带清理自己写入的环境变量
            for k in PROXY_ENV_KEYS:
                self.assertIsNone(os.environ.get(k), k)

    def test_localhost_bypasses_proxy(self):
        with patch.object(pcm, "_detect_os_proxy", return_value="http://127.0.0.1:7890"), \
                patch.object(pcm.urllib.request, "proxy_bypass", return_value=False):
            mgr = ProxyConfigManager()
            self.assertIsNone(mgr.proxy_for_url("http://127.0.0.1:11434/v1"))
            self.assertEqual(
                mgr.proxy_for_url("https://api.openai.com/v1"),
                "http://127.0.0.1:7890",
            )


if __name__ == "__main__":
    unittest.main()