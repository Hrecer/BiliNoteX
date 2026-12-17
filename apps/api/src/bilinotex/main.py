import os
from contextlib import asynccontextmanager

import uvicorn
from fastapi import FastAPI
from dotenv import load_dotenv
from bilinotex.core.paths import ENV_PATH

from bilinotex.app import create_app
from bilinotex.core.logging import get_logger
from bilinotex.infrastructure.db.init import init_db
from bilinotex.infrastructure.proxy import ProxyConfigManager
from bilinotex.infrastructure.transcription.config import TranscriberConfigManager

logger = get_logger(__name__)
load_dotenv(ENV_PATH)


@asynccontextmanager
async def lifespan(app: FastAPI):
    # 启动序列拆成 3 步、每步独立日志 + 异常时打明确的 [startup N/3 FAILED] 标记。
    try:
        logger.info("[startup 1/3] init_db() — 初始化 SQLite 数据库")
        init_db()

        logger.info("[startup 2/3] TranscriberConfigManager — 读取转写器配置")
        # 转写器按需创建，不在启动时强制初始化。
        _cfg = TranscriberConfigManager().get_config()
        logger.info(
            f"           当前转写器: type={_cfg['transcriber_type']}, "
            f"model_size={_cfg['whisper_model_size']}"
        )

        # 把自动检测到的系统代理 export 到环境变量，让出网请求（视频下载等）走代理。
        _proxy = ProxyConfigManager().apply_to_env()
        if _proxy:
            logger.info(f"           已应用系统代理到环境变量: {_proxy}")

        logger.info("[startup 3/3] 启动完成，等待请求")
    except Exception:
        logger.exception("[startup FAILED] 后端启动期异常，详见堆栈")
        raise

    yield


app = create_app(lifespan=lifespan)

if __name__ == "__main__":
    port = int(os.getenv("BACKEND_PORT", 8483))
    host = os.getenv("BACKEND_HOST", "0.0.0.0")
    logger.info(f"Starting server on {host}:{port}")
    uvicorn.run(app, host=host, port=port, reload=False)
