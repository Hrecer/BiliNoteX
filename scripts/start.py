# -*- coding: utf-8 -*-
"""BiliNoteX 启动器。

启动后端（FastAPI）与前端（Vite dev），就绪后用系统默认浏览器打开；
关闭本窗口或按 Ctrl+C 会同时停止前后端进程。
"""
import atexit
import ctypes
import os
import shutil
import subprocess
import sys
import time
import urllib.request
from ctypes import wintypes
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
API = ROOT / "apps" / "api"
WEB = ROOT / "apps" / "web"
PY = API / ".venv" / "Scripts" / "python.exe"
PNPM = os.getenv("BILINOTEX_PNPM") or shutil.which("pnpm")

DEFAULT_BACKEND_PORT = 8483
DEFAULT_FRONTEND_PORT = 3015

procs = []

# ---- Windows Job Object：启动器窗口关闭时系统自动杀掉所有子进程 ----
JOB_OBJECT_LIMIT_KILL_ON_JOB_CLOSE = 0x2000
JobBasic = None
JobExtended = None
job_handle = None
k32 = None


def info(msg):   print(f"[BiliNoteX] {msg}", flush=True)
def ok(msg):     print(f"[OK] {msg}", flush=True)
def warn(msg):   print(f"[WARN] {msg}", flush=True)
def err(msg):    print(f"[ERROR] {msg}", flush=True)


def read_ports():
    """从 config/.env 读取后端/前端端口，缺失或非法时用缺省 8483 / 3015。"""
    values = {}
    env_path = ROOT / "config" / ".env"
    try:
        for raw in env_path.read_text(encoding="utf-8").splitlines():
            line = raw.split("#", 1)[0].strip()
            if "=" in line:
                key, val = line.split("=", 1)
                values[key.strip()] = val.strip()
    except OSError:
        pass

    def _port(key, default):
        try:
            port = int(values.get(key, ""))
            return port if 0 < port < 65536 else default
        except ValueError:
            return default

    return (
        _port("BACKEND_PORT", DEFAULT_BACKEND_PORT),
        _port("VITE_FRONTEND_PORT", DEFAULT_FRONTEND_PORT),
    )


def _setup_job():
    global JobBasic, JobExtended, job_handle, k32
    if sys.platform != "win32":
        return
    try:
        class JOBOBJECT_BASIC_LIMIT_INFORMATION(ctypes.Structure):
            _fields_ = [
                ("PerProcessUserTimeLimit", wintypes.LARGE_INTEGER),
                ("PerJobUserTimeLimit", wintypes.LARGE_INTEGER),
                ("LimitFlags", wintypes.DWORD),
                ("MinimumWorkingSetSize", ctypes.c_size_t),
                ("MaximumWorkingSetSize", ctypes.c_size_t),
                ("ActiveProcessLimit", wintypes.DWORD),
                ("Affinity", ctypes.c_size_t),
                ("PriorityClass", wintypes.DWORD),
                ("SchedulingClass", wintypes.DWORD),
            ]

        class IO_COUNTERS(ctypes.Structure):
            _fields_ = [(n, ctypes.c_ulonglong) for n in (
                "ReadOperationCount", "WriteOperationCount", "OtherOperationCount",
                "ReadTransferCount", "WriteTransferCount", "OtherTransferCount",
            )]

        class JOBOBJECT_EXTENDED_LIMIT_INFORMATION(ctypes.Structure):
            _fields_ = [
                ("BasicLimitInformation", JOBOBJECT_BASIC_LIMIT_INFORMATION),
                ("IoInfo", IO_COUNTERS),
                ("ProcessMemoryLimit", ctypes.c_size_t),
                ("JobMemoryLimit", ctypes.c_size_t),
                ("PeakProcessMemoryUsed", ctypes.c_size_t),
                ("PeakJobMemoryUsed", ctypes.c_size_t),
            ]

        JobBasic = JOBOBJECT_BASIC_LIMIT_INFORMATION
        JobExtended = JOBOBJECT_EXTENDED_LIMIT_INFORMATION
        k32 = ctypes.WinDLL("kernel32", use_last_error=True)
        k32.OpenProcess.argtypes = [wintypes.DWORD, wintypes.BOOL, wintypes.DWORD]
        k32.OpenProcess.restype = wintypes.HANDLE
        k32.AssignProcessToJobObject.argtypes = [wintypes.HANDLE, wintypes.HANDLE]
        k32.AssignProcessToJobObject.restype = wintypes.BOOL
        k32.CloseHandle.argtypes = [wintypes.HANDLE]
        create_job = getattr(k32, "CreateJobObjectW")  # Windows 导出带 W 后缀
        create_job.argtypes = [ctypes.c_void_p, ctypes.c_wchar_p]
        create_job.restype = wintypes.HANDLE
        k32.SetInformationJobObject.argtypes = [wintypes.HANDLE, ctypes.c_int, ctypes.c_void_p, wintypes.DWORD]
        k32.SetInformationJobObject.restype = wintypes.BOOL
        job_handle = create_job(None, None)
        info = JobExtended()
        info.BasicLimitInformation.LimitFlags = JOB_OBJECT_LIMIT_KILL_ON_JOB_CLOSE
        k32.SetInformationJobObject(job_handle, 9, ctypes.byref(info), ctypes.sizeof(info))
    except Exception as e:
        warn(f"Job Object 初始化失败（关闭启动器窗口可能不会自动停止子进程）：{e}")


def _add_to_job(proc):
    if not job_handle or not k32:
        return
    try:
        handle = k32.OpenProcess(0x001F0FFF, False, proc.pid)  # PROCESS_ALL_ACCESS
        if handle:
            k32.AssignProcessToJobObject(job_handle, handle)
            k32.CloseHandle(handle)
    except Exception as e:
        warn(f"进程 {proc.pid} 加入 Job Object 失败：{e}")


def stop_all():
    if not procs:
        return
    print(flush=True)
    info("正在关闭前后端...")
    for p in procs:
        if p.poll() is None:
            try:
                p.terminate()
                p.wait(timeout=5)
            except Exception:
                p.kill()
    ok("前后端已全部关闭")


atexit.register(stop_all)


def wait_http(url, timeout=2):
    try:
        with urllib.request.urlopen(url, timeout=timeout) as r:
            return r.status == 200
    except Exception:
        return False


def open_browser(url):
    """用系统默认浏览器打开页面，成功返回 True。"""
    try:
        if sys.platform == "win32":
            subprocess.Popen(["cmd", "/c", "start", "", url])
        else:
            import webbrowser
            webbrowser.open(url)
        return True
    except Exception as e:
        err(f"浏览器启动失败：{e}")
        return False


def main():
    if sys.stdout.encoding and sys.stdout.encoding.lower() != "utf-8":
        try:
            sys.stdout.reconfigure(encoding="utf-8")
        except Exception:
            pass

    backend_port, frontend_port = read_ports()
    frontend_url = f"http://localhost:{frontend_port}"

    print("=" * 50, flush=True)
    print("  BiliNoteX 启动器", flush=True)
    print("=" * 50, flush=True)
    print(flush=True)

    info("检查运行环境...")
    if not PY.exists():
        err(f"找不到 Python：{PY}")
        return 1
    if not PNPM:
        err("找不到 pnpm，请安装后加入 PATH，或设置环境变量 BILINOTEX_PNPM")
        return 1
    ok(f"Python {sys.version_info.major}.{sys.version_info.minor} 环境 / pnpm 正常")

    _setup_job()

    info("清理占用端口的旧进程...")
    subprocess.run(["powershell", "-NoProfile", "-Command",
                    f"Get-NetTCPConnection -LocalPort {backend_port},{frontend_port} -State Listen -ErrorAction SilentlyContinue | "
                    "ForEach-Object { Stop-Process -Id $_.OwningProcess -Force -ErrorAction SilentlyContinue }"],
                   capture_output=True)
    time.sleep(1)
    ok(f"端口 {backend_port}/{frontend_port} 已清理")

    info(f"启动后端（端口 {backend_port}）...")
    be_log = ROOT / "runtime" / "logs" / "start_backend.log"
    be_log.parent.mkdir(parents=True, exist_ok=True)
    backend_env = os.environ.copy()
    backend_env["PYTHONPATH"] = str(API / "src")
    be = subprocess.Popen([str(PY), "-m", "bilinotex.main"], cwd=str(API), env=backend_env,
                          stdout=open(be_log, "w", encoding="utf-8"),
                          stderr=subprocess.STDOUT)
    procs.append(be)
    _add_to_job(be)
    ok(f"后端已启动（PID {be.pid}）")

    info(f"启动前端（端口 {frontend_port}）...")
    fe_log = ROOT / "runtime" / "logs" / "start_frontend.log"
    fe = subprocess.Popen([str(PNPM), "dev"], cwd=str(WEB),
                          stdout=open(fe_log, "w", encoding="utf-8"),
                          stderr=subprocess.STDOUT)
    procs.append(fe)
    _add_to_job(fe)
    ok(f"前端已启动（PID {fe.pid}）")

    info("等待服务就绪...")
    ready = False
    for i in range(30):
        time.sleep(1)
        if wait_http(f"http://localhost:{backend_port}/api/sys_health") and wait_http(f"http://localhost:{frontend_port}/"):
            ready = True
            break
        print(f"  等待中... {i + 1}/30", flush=True)
    if ready:
        ok("前后端均已就绪")
    else:
        warn("启动较慢，浏览器打开后前端会自动重试连接")

    print(flush=True)
    print("=" * 50, flush=True)
    print("  BiliNoteX 已启动", flush=True)
    print(f"  访问地址：{frontend_url}", flush=True)
    print("  关闭此窗口或按 Ctrl+C 会同时停止前后端", flush=True)
    print("=" * 50, flush=True)
    print(flush=True)

    if open_browser(frontend_url + "/"):
        ok("已在系统默认浏览器中打开")
    else:
        warn(f"请手动在浏览器打开 {frontend_url}")

    info("运行中（按 Ctrl+C 或关闭此窗口停止）...")
    try:
        while True:
            time.sleep(2)
            # 子进程退出（关闭窗口 / Ctrl+C 的连锁反应）按正常关闭处理，
            # 返回 0 让 bat 不再显示「启动失败」和 pause
            for p in procs:
                if p.poll() is not None:
                    warn(f"检测到子进程退出（PID {p.pid}），即将关闭全部")
                    return 0
    except KeyboardInterrupt:
        info("收到 Ctrl+C")
        return 0


if __name__ == "__main__":
    sys.exit(main() or 0)
