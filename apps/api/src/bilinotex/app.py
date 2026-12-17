import os

from fastapi import FastAPI
from starlette.middleware.cors import CORSMiddleware
from starlette.middleware.gzip import GZipMiddleware
from starlette.staticfiles import StaticFiles

from bilinotex.core.paths import (
    SCREENSHOTS_DIR,
    STATIC_DIR,
    UPLOADS_DIR,
    WHISPER_MODELS_DIR,
    ensure_dir,
)
from bilinotex.exceptions.handlers import register_exception_handlers

# 允许的源：本地 web 端（127.0.0.1 / localhost 的任意端口）
CORS_ORIGIN_REGEX = r"^http://(localhost|127\.0\.0\.1)(:\d+)?$"


def create_app(lifespan) -> FastAPI:
    # 路由在工厂函数内导入：`import bilinotex.core.*` 不再拉起整条后端依赖链
    from bilinotex.api.routes import (
        notes,
        cookies,
        transcription,
        system,
        chat,
        model_providers,
    )

    app = FastAPI(title="BiliNoteX", lifespan=lifespan)
    app.include_router(notes.router, prefix="/api")
    app.include_router(cookies.router, prefix="/api")
    app.include_router(transcription.router, prefix="/api")
    app.include_router(system.router, prefix="/api")
    app.include_router(chat.router, prefix="/api")
    app.include_router(model_providers.router, prefix="/api")

    app.add_middleware(
        CORSMiddleware,
        allow_origin_regex=CORS_ORIGIN_REGEX,
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )
    app.add_middleware(GZipMiddleware, minimum_size=1000)
    register_exception_handlers(app)

    # 运行时目录统一由 core.paths 管理（runtime/）
    # models 目录首次启动即创建（空目录），用户自行把 Whisper 模型放进去
    for path in (STATIC_DIR, UPLOADS_DIR, SCREENSHOTS_DIR, WHISPER_MODELS_DIR):
        ensure_dir(path)

    static_path = os.getenv('STATIC', '/static')
    app.mount(static_path, StaticFiles(directory=str(STATIC_DIR)), name="static")
    app.mount("/uploads", StaticFiles(directory=str(UPLOADS_DIR)), name="uploads")

    return app
