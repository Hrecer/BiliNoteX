import importlib.util
import pathlib
import threading
import time
import unittest


ROOT = pathlib.Path(__file__).resolve().parents[1]
MODULE_PATH = ROOT / "src" / "bilinotex" / "services" / "task_executor.py"
spec = importlib.util.spec_from_file_location("task_executor", MODULE_PATH)
if spec is None or spec.loader is None:
    raise ImportError("task_executor module spec not found")
task_executor_module = importlib.util.module_from_spec(spec)
spec.loader.exec_module(task_executor_module)
ConcurrentTaskExecutor = task_executor_module.ConcurrentTaskExecutor


class TestTaskExecutor(unittest.TestCase):
    def test_runs_tasks_concurrently_within_worker_limit(self):
        """线程池并发执行，但同时运行的 worker 数不超过 max_workers。"""
        executor = ConcurrentTaskExecutor(max_workers=2)
        state_lock = threading.Lock()
        state = {"active": 0, "peak_active": 0}

        def critical_work():
            with state_lock:
                state["active"] += 1
                state["peak_active"] = max(state["peak_active"], state["active"])
            time.sleep(0.1)
            with state_lock:
                state["active"] -= 1

        barrier = threading.Barrier(4)

        def submit():
            barrier.wait()
            executor.run(critical_work)

        threads = [threading.Thread(target=submit) for _ in range(4)]
        for t in threads:
            t.start()
        for t in threads:
            t.join()

        executor.shutdown()
        self.assertEqual(state["peak_active"], 2)


if __name__ == "__main__":
    unittest.main()
