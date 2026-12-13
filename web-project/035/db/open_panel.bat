@echo off
chcp 65001 >nul
cd /d "%~dp0"
rem settings page: http://127.0.0.1:8735
.venv\Scripts\python control_panel.py
pause
