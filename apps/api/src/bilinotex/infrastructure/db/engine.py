import os
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker, declarative_base
from dotenv import load_dotenv
from bilinotex.core.paths import ENV_PATH

from bilinotex.core.paths import DB_PATH, ensure_dir

load_dotenv(ENV_PATH)

# 默认 SQLite 落盘在 runtime/data/db/；想换 PostgreSQL 或 MySQL 可改 .env 的 DATABASE_URL
_env_database_url = os.getenv("DATABASE_URL")
DATABASE_URL = _env_database_url or f"sqlite:///{DB_PATH.as_posix()}"
if _env_database_url is None:
    ensure_dir(DB_PATH.parent)

# SQLite 需要特定连接参数，其他数据库不需要
engine_args = {}
if DATABASE_URL.startswith("sqlite"):
    engine_args["connect_args"] = {"check_same_thread": False}

_pool_args = {}
if not DATABASE_URL.startswith("sqlite"):
    _pool_args = {
        "pool_size": int(os.getenv("DB_POOL_SIZE", "10")),
        "max_overflow": int(os.getenv("DB_MAX_OVERFLOW", "20")),
        "pool_pre_ping": True,
    }

engine = create_engine(
    DATABASE_URL,
    echo=os.getenv("SQLALCHEMY_ECHO", "false").lower() == "true",
    **engine_args,
    **_pool_args,
)

SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

Base = declarative_base()


def get_engine():
    return engine


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()