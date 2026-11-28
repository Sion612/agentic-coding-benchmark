@echo off
setlocal DisableDelayedExpansion
pushd "%~dp0" || exit /b 1
where node.exe >nul 2>nul
if errorlevel 1 (
    echo Please install Node.js 22.12 or later, then reopen this launcher.
    pause
    popd
    exit /b 1
)
node.exe start.mjs --open
set "folio_exit=%errorlevel%"
if not "%folio_exit%"=="0" pause
popd
exit /b %folio_exit%
