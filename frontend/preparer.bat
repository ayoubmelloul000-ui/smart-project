@echo off
cd /d "%~dp0"
call npm install
echo.
echo Lancez maintenant : npm run dev
pause
