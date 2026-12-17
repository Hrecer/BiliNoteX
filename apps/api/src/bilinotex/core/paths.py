"""后端运行时路径的统一出口。

所有可变数据都落在项目级 runtime/ 下（可用环境变量 BILINOTEX_RUNTIME_DIR 覆盖），
其中 data/ 需备份、cache/ 可重建、logs/ 可清理；配置与敏感项集中在项目级 config/。
"""
import os
from pathlib import Path

PROJECT_ROOT = Path(__file__).resolve().parents[5]
API_ROOT = PROJECT_ROOT / "apps" / "api"
RUNTIME_DIR = Path(os.getenv("BILINOTEX_RUNTIME_DIR") or (PROJECT_ROOT / "runtime"))

# 人工维护资源与敏感配置
CONFIG_DIR = Path(os.getenv("BILINOTEX_CONFIG_DIR") or (PROJECT_ROOT / "config"))
SECRETS_DIR = CONFIG_DIR / "secrets"
ENV_PATH = CONFIG_DIR / ".env"
FONTS_DIR = API_ROOT / "fonts"

# 运行时数据：data 需备份，cache 可重建，logs 可清理
DATA_DIR = RUNTIME_DIR / "data"
CACHE_DIR = RUNTIME_DIR / "cache"
DB_PATH = DATA_DIR / "db" / "bilinotex.db"
LOGS_DIR = RUNTIME_DIR / "logs"
DOWNLOADS_DIR = CACHE_DIR / "downloads"
FRAMES_DIR = CACHE_DIR / "frames"
GRIDS_DIR = CACHE_DIR / "grids"
NOTE_RESULTS_DIR = DATA_DIR / "notes"
STATIC_DIR = DATA_DIR / "static"
SCREENSHOTS_DIR = STATIC_DIR / "screenshots"
UPLOADS_DIR = DATA_DIR / "uploads"
VECTOR_DB_DIR = DATA_DIR / "vector_db"
WHISPER_MODELS_DIR = CACHE_DIR / "models"


def ensure_dir(path: Path) -> Path:
    path.mkdir(parents=True, exist_ok=True)
    return path


def get_data_dir() -> str:
    """下载媒体缓存目录（各平台下载器共用）。"""
    return str(ensure_dir(DOWNLOADS_DIR))


def get_model_dir(subdir: str = "whisper") -> str:
    """模型权重目录；whisper 统一落在 runtime/cache/models。"""
    base = WHISPER_MODELS_DIR if subdir == "whisper" else RUNTIME_DIR / subdir
    return str(ensure_dir(base))
