import os
import threading
from concurrent.futures import ThreadPoolExecutor, Future
from typing import Any, Callable


class ConcurrentTaskExecutor:
    """使用线程池并发执行任务。"""

    def __init__(self, max_workers: int | None = None):
        self._max_workers = max_workers or int(os.getenv("TASK_MAX_WORKERS", "3"))
        self._pool = ThreadPoolExecutor(max_workers=self._max_workers)
        self._lock = threading.Lock()
        self._active = 0

    @property
    def active_count(self) -> int:
        with self._lock:
            return self._active

    def run(self, fn: Callable[..., Any], *args: Any, **kwargs: Any) -> Any:
        with self._lock:
            self._active += 1
        try:
            future: Future = self._pool.submit(fn, *args, **kwargs)
            return future.result()
        finally:
            with self._lock:
                self._active -= 1

    def shutdown(self, wait: bool = True):
        self._pool.shutdown(wait=wait)


task_executor = ConcurrentTaskExecutor()
