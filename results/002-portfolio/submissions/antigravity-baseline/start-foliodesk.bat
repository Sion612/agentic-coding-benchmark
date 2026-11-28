@echo off
setlocal
cd /d "%~dp0"
if not exist "D:\AntigravityTemp" mkdir "D:\AntigravityTemp"
set TEMP=D:\AntigravityTemp
set TMP=D:\AntigravityTemp
set NPM_CONFIG_CACHE=D:\AntigravityTemp\npm-cache

if not exist "dist-server\server\index.js" (
  echo [FolioDesk] 首次启动，正在编译前端与服务端...
  call npm.cmd run build
  if errorlevel 1 (
    echo [FolioDesk] 构建失败，请检查错误信息。
    pause
    exit /b 1
  )
)

echo [FolioDesk] 正在启动本地服务 http://localhost:3456 ...
start "" "http://localhost:3456"
call npm.cmd start
endlocal
