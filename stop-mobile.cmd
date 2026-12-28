@echo off
cd /d "%~dp0"
powershell.exe -NoProfile -Command "$exe=(Resolve-Path -LiteralPath 'datacloudflared.exe').Path; Get-Process -Name cloudflared -ErrorAction SilentlyContinue | Where-Object { $_.Path -eq $exe } | Stop-Process"
echo Mobile tunnel stopped. The student link and its QR codes will no longer work.
pause
