import json
import os
from pathlib import Path
from typing import Optional, Dict, Any

from bilinotex.core.paths import SECRETS_DIR


DEFAULT_GROQ_BASE_URL = "https://api.groq.com/openai/v1"
DEFAULT_GROQ_MODEL = "whisper-large-v3-turbo"


class TranscriberConfigManager:
    """管理转写器配置，存储在 JSON 文件中，支持前端动态修改。"""

    def __init__(self, filepath: str | None = None):
        self.path = Path(filepath) if filepath else SECRETS_DIR / "transcriber.json"
        self.path.parent.mkdir(parents=True, exist_ok=True)

    def _read(self) -> Dict[str, Any]:
        if not self.path.exists():
            return {}
        try:
            with self.path.open("r", encoding="utf-8") as f:
                return json.load(f)
        except Exception:
            return {}

    def _write(self, data: Dict[str, Any]):
        with self.path.open("w", encoding="utf-8") as f:
            json.dump(data, f, ensure_ascii=False, indent=2)

    def _groq_defaults(self) -> Dict[str, str]:
        return {
            "base_url": DEFAULT_GROQ_BASE_URL,
            "model": os.getenv("GROQ_TRANSCRIBER_MODEL") or DEFAULT_GROQ_MODEL,
        }

    def get_groq_config(self) -> Dict[str, str]:
        """返回 Groq 转写器的原始配置；只在后端内部使用，不回传前端。"""
        data = self._read()
        stored = data.get("groq") or {}
        defaults = self._groq_defaults()
        return {
            "api_key": str(stored.get("api_key") or os.getenv("GROQ_API_KEY") or "").strip(),
            "base_url": str(stored.get("base_url") or defaults["base_url"]).strip() or defaults["base_url"],
            "model": str(stored.get("model") or defaults["model"]).strip() or defaults["model"],
        }

    def get_config(self) -> Dict[str, Any]:
        """获取当前转写器配置，fallback 到环境变量默认值。

        API Key 只回传是否已配置，不回传明文。
        """
        data = self._read()
        transcriber_type = data.get(
            "transcriber_type",
            os.getenv("TRANSCRIBER_TYPE", "bcut"),
        )
        if transcriber_type == "mlx-whisper":
            # 已移除的引擎：旧配置自动回退到本地 Whisper，避免任务直接失败
            transcriber_type = "fast-whisper"
        if transcriber_type == "kuaishou":
            # 快手在线接口已失效：旧配置自动回退到可用的必剪
            transcriber_type = "bcut"
        groq = self.get_groq_config()
        return {
            "transcriber_type": transcriber_type,
            "whisper_model_size": data.get(
                "whisper_model_size",
                os.getenv("WHISPER_MODEL_SIZE", "tiny"),
            ),
            "groq_api_key_configured": bool(groq["api_key"]),
            "groq_base_url": groq["base_url"],
            "groq_model": groq["model"],
        }

    def update_config(
        self,
        transcriber_type: str,
        whisper_model_size: Optional[str] = None,
        groq_api_key: Optional[str] = None,
        groq_base_url: Optional[str] = None,
        groq_model: Optional[str] = None,
    ) -> Dict[str, Any]:
        """更新转写器配置并持久化。

        Groq API Key 留空表示保持不变，避免已配置密钥被空输入框清掉。
        """
        data = self._read()
        data["transcriber_type"] = transcriber_type
        if whisper_model_size is not None:
            data["whisper_model_size"] = whisper_model_size

        groq = dict(data.get("groq") or {})
        defaults = self._groq_defaults()
        if groq_api_key is not None:
            key = str(groq_api_key).strip()
            if key and "*" not in key and "•" not in key:
                groq["api_key"] = key
        if groq_base_url is not None:
            groq["base_url"] = str(groq_base_url).strip() or defaults["base_url"]
        if groq_model is not None:
            groq["model"] = str(groq_model).strip() or defaults["model"]
        if groq:
            data["groq"] = groq

        self._write(data)
        return self.get_config()

    def get_transcriber_type(self) -> str:
        return self.get_config()["transcriber_type"]

    def get_whisper_model_size(self) -> str:
        return self.get_config()["whisper_model_size"]

    def is_model_ready(self) -> Dict[str, Any]:
        """当前转写器是否就绪可用。

        返回 {ready, transcriber_type, model_size, reason}：
          - bcut：永远 ready（不需要本地模型）
          - groq：检查 API Key，避免任务被接受后到转写阶段才失败
          - fast-whisper：检查本地模型文件是否就绪
        给 /generate_note 入口做「开始视频前先确认模型就绪」的门禁用。
        """
        cfg = self.get_config()
        ttype = cfg["transcriber_type"]
        size = cfg["whisper_model_size"]
        result = {
            "ready": True,
            "transcriber_type": ttype,
            "model_size": size,
            "reason": "",
        }
        if ttype == "groq" and not self.get_groq_config()["api_key"]:
            result["ready"] = False
            result["reason"] = "Groq 转写引擎的 API Key 未配置，请先在「设置 → 音频转写配置」里填写"
            return result
        if ttype != "fast-whisper":
            return result  # 在线引擎无需本地模型

        # 就绪检查逻辑已下沉到 transcriber.whisper.service，与路由层共用同一实现
        from bilinotex.infrastructure.transcription.whisper.service import check_model_downloaded

        if check_model_downloaded(size, "whisper"):
            return result
        result["ready"] = False
        result["reason"] = (
            f"转写模型 {ttype} / {size} 尚未就绪，请先按「设置 → 音频转写配置」页的指引下载模型"
        )
        return result
