@echo off
cd /d "%~dp0\.."
echo.
echo  [cursor-to-api] Loading .env and starting proxy + test UI
echo.
node bin\cursor-to-api.mjs start
pause
