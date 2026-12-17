"""测试进程内的 sys.modules 自动隔离。

不少测试会在同一进程里给 bilinotex.* 打假模块（桩）来做路径级隔离加载；
若某个测试忘了清理，会污染后续测试（pytest 共享进程）。
这里在每次测试后恢复快照，兜住单个测试内部的临时桩。
"""
import sys

import pytest


@pytest.fixture(autouse=True)
def _restore_sys_modules():
    snapshot = dict(sys.modules)
    yield
    for name in list(sys.modules):
        if name not in snapshot:
            del sys.modules[name]
    for name, module in snapshot.items():
        if sys.modules.get(name) is not module:
            sys.modules[name] = module
