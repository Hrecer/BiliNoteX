from fastapi import APIRouter, BackgroundTasks
from pydantic import BaseModel

from bilinotex.services.chat_service import chat as chat_service
from bilinotex.infrastructure.storage.vector_store import VectorStoreManager
from bilinotex.core.logging import get_logger
from bilinotex.core.responses import ResponseWrapper as R

logger = get_logger(__name__)

router = APIRouter()

# 索引状态追踪: task_id -> "indexing" | "indexed" | "failed"
_index_status: dict[str, str] = {}


class IndexRequest(BaseModel):
    task_id: str
    version_id: str | None = None
    markdown: str | None = None


class ChatMessage(BaseModel):
    role: str
    content: str


class AskRequest(BaseModel):
    task_id: str
    version_id: str | None = None
    markdown: str | None = None
    question: str
    history: list[ChatMessage] = []
    provider_id: str
    model_name: str
    reasoning_level: str | None = None


def _status_key(task_id: str, version_id: str | None) -> str:
    return f"{task_id}::{version_id}" if version_id else task_id


def _do_index(task_id: str, version_id: str | None = None, markdown: str | None = None):
    """后台执行索引任务。"""
    key = _status_key(task_id, version_id)
    try:
        _index_status[key] = "indexing"
        store = VectorStoreManager()
        store.index_task(task_id, version_id=version_id, markdown_override=markdown)
        _index_status[key] = "indexed"
        logger.info(f"索引完成: {key}")
    except Exception as e:
        _index_status[key] = "failed"
        logger.error(f"索引失败: {key}, {e}")


@router.post("/chat/index")
def index_task(data: IndexRequest, background_tasks: BackgroundTasks):
    """触发后台索引，立即返回。指定 version_id 时为该版本正文建立独立索引。"""
    key = _status_key(data.task_id, data.version_id)
    if _index_status.get(key) == "indexing":
        return R.success(msg="正在索引中")

    # 如果已经索引过，直接返回
    store = VectorStoreManager()
    if store.is_indexed(data.task_id, data.version_id):
        _index_status[key] = "indexed"
        return R.success(msg="已完成索引")

    _index_status[key] = "indexing"
    background_tasks.add_task(_do_index, data.task_id, data.version_id, data.markdown)
    return R.success(msg="开始索引")


@router.get("/chat/status")
def chat_status(task_id: str, version_id: str | None = None):
    """返回索引状态：idle / indexing / indexed / failed。"""
    key = _status_key(task_id, version_id)
    try:
        # 优先检查内存状态
        status = _index_status.get(key)
        if status:
            return R.success(data={"status": status, "indexed": status == "indexed"})

        # 内存没有记录，检查持久化
        store = VectorStoreManager()
        indexed = store.is_indexed(task_id, version_id)
        if indexed:
            _index_status[key] = "indexed"
        return R.success(data={"status": "indexed" if indexed else "idle", "indexed": indexed})
    except Exception as e:
        logger.error(f"查询索引状态失败: {e}")
        return R.success(data={"status": "idle", "indexed": False})


@router.post("/chat/ask")
def ask_question(data: AskRequest):
    """基于笔记内容的 RAG 问答。"""
    try:
        history = [{"role": m.role, "content": m.content} for m in data.history]
        result = chat_service(
            task_id=data.task_id,
            question=data.question,
            history=history,
            provider_id=data.provider_id,
            model_name=data.model_name,
            reasoning_level=data.reasoning_level,
            version_id=data.version_id,
            markdown=data.markdown,
        )
        return R.success(data=result)
    except ValueError as e:
        return R.error(msg=str(e))
    except Exception as e:
        logger.error(f"Chat 问答失败: {e}", exc_info=True)
        return R.error(msg=f"问答失败: {str(e)}")
