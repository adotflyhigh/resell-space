@echo off
title Resell Space
cd /d "%~dp0"
echo ======================================
echo  Resell Space
echo ======================================
echo.
where node >nul 2>&1
if errorlevel 1 (
  echo Node.js is not installed on this computer.
  echo.
  echo Opening https://nodejs.org - install Node LTS, then double-click this file again.
  start https://nodejs.org
  echo.
  pause
  exit /b 1
)
echo Starting the Resell Space server...
echo.
start /min cmd /c "timeout /t 3 /nobreak >nul && start http://localhost:3000"
node server.js
echo.
echo The server stopped. Press any key to close this window.
pause >nul
