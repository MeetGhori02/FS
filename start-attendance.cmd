@echo off
cd /d "%~dp0"
echo Visit http://127.0.0.1:8765/ in your browser. Keep this window open.
python server.py
if errorlevel 1 pause
