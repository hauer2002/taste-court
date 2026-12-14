@echo off
cd /d "%~dp0"
where node >nul 2>nul || (echo Please install Node.js 22 LTS or later. & pause & exit /b 1)
start "" "http://127.0.0.1:8787"
node server.mjs
pause
