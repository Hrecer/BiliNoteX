@echo off
chcp 65001 >nul
set "PY=%~dp0..\apps\api\.venv\Scripts\python.exe"
if not exist "%PY%" (
  echo [ERROR] 找不到 Python 虚拟环境：%PY%
  exit /b 1
)
"%PY%" "%~dp0start.py"
