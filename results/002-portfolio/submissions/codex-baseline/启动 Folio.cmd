@echo off
chcp 65001 >nul
cd /d "%~dp0"
where node >nul 2>&1
if errorlevel 1 (
  echo 请先安装 Node.js 22.12 或更高版本，再重新双击本文件。
  pause
  exit /b 1
)
node start.mjs --open
if errorlevel 1 pause
