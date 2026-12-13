@echo off
chcp 65001 >nul
cd /d "%~dp0"
echo [1/2] Python venv
py -3 -m venv .venv || (echo Python 3.12 install first: https://www.python.org/downloads/ & pause & exit /b 1)
echo [2/2] pip install
.venv\Scripts\python -m pip install --upgrade pip
.venv\Scripts\python -m pip install -r requirements.txt
.venv\Scripts\python photo_sync.py --init-config
pause
