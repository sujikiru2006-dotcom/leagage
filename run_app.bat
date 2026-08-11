@echo off
cd /d "%~dp0"
echo Building AquaGuard UI...
call npm.cmd --prefix "%~dp0aqua-guard-ui" run build
if errorlevel 1 (
  echo UI build failed. Check the error above.
  pause
  exit /b 1
)
echo.
echo AquaGuard is starting on one server.
echo Website: http://localhost:8000/
echo API docs: http://127.0.0.1:8000/docs
echo.
echo Keep this window open. Press Ctrl+C to stop.
python -m uvicorn main:app --host 127.0.0.1 --port 8000
pause
