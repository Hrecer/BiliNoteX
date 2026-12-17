from bilinotex.infrastructure.db.models.video_task import VideoTask
from bilinotex.infrastructure.db.engine import get_engine, Base

def init_db():
    engine = get_engine()

    Base.metadata.create_all(bind=engine)