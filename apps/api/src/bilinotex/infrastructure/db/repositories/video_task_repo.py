from bilinotex.infrastructure.db.models.video_task import VideoTask
from bilinotex.infrastructure.db.engine import get_db
from bilinotex.core.logging import get_logger

logger = get_logger(__name__)


# 插入任务
def insert_video_task(video_id: str, platform: str, task_id: str):
    db = next(get_db())
    try:
        task = VideoTask(video_id=video_id, platform=platform, task_id=task_id)
        db.add(task)
        db.commit()
        db.refresh(task)
        logger.info(f"Video task inserted successfully. video_id: {video_id}, platform: {platform}, task_id: {task_id}")
    except Exception as e:
        logger.error(f"Failed to insert video task: {e}")
    finally:
        db.close()


# 删除任务：按 video_id + platform 删除全部匹配行，返回被删 task_id 列表
def delete_task_by_video(video_id: str, platform: str) -> list:
    db = next(get_db())
    task_ids = []
    try:
        tasks = (
            db.query(VideoTask)
            .filter_by(video_id=video_id, platform=platform)
            .all()
        )
        for task in tasks:
            task_ids.append(task.task_id)
            db.delete(task)
        db.commit()
        logger.info(f"Task(s) deleted for video_id: {video_id} and platform: {platform}, task_ids={task_ids}")
    except Exception as e:
        logger.error(f"Failed to delete task by video: {e}")
    finally:
        db.close()
    return task_ids