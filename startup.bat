@echo off
setlocal enabledelayedexpansion
pushd "%~dp0"

title Q-PILOT · Track 08 Agentic Quantum Simulator Launcher

echo ============================================================================
echo   Q-PILOT : Autonomous Agentic Quantum Circuit Architect ^& 3D Cryo-QPU
echo   Track 08 - Agentic AI in Quantum Computing
echo ============================================================================
echo.

where node >nul 2>nul
if errorlevel 1 (
    echo [ERROR] Node.js was not found in PATH.
    echo Please install Node.js 20+ from https://nodejs.org/ and try again.
    pause
    popd
    exit /b 1
)

where npm >nul 2>nul
if errorlevel 1 (
    echo [ERROR] npm was not found in PATH.
    pause
    popd
    exit /b 1
)

for /f "delims=" %%v in ('node -v') do set NODE_VER=%%v
echo [OK] Detected Node.js %NODE_VER%

if not exist "node_modules" (
    echo.
    echo [SETUP] Installing npm dependencies ^(first-time setup^)...
    call npm install
    if errorlevel 1 (
        echo [ERROR] npm install failed.
        pause
        popd
        exit /b 1
    )
)

if /I "%~1"=="test" (
    echo.
    echo [TEST] Running quantum verification tests...
    call npm test
    popd
    exit /b %errorlevel%
)

if /I "%~1"=="bench" (
    echo.
    echo [BENCH] Generating Track 08 benchmark CSV/JSON...
    call node benchmarks/run_benchmarks.mjs
    popd
    exit /b %errorlevel%
)

if /I "%~1"=="build" (
    echo.
    echo [BUILD] Running TypeScript check and Vite production build...
    call npm run build
    popd
    exit /b %errorlevel%
)

REM Stop any stale server holding port 5173 to avoid vite:command-lock collisions
for /f "tokens=5" %%p in ('netstat -ano ^| findstr ":5173 " ^| findstr "LISTENING"') do (
    echo [INFO] Restarting existing dev server on port 5173 ^(PID %%p^)...
    taskkill /PID %%p /F >nul 2>nul
)

echo.
echo [LAUNCH] Starting Q-PILOT at http://localhost:5173 ...
echo [TIP]    Press Ctrl+C in this window to stop the server.
echo.

REM Open browser cleanly once Vite binds port 5173
start "" cmd /c "timeout /t 2 /nobreak >nul && start http://localhost:5173"

call npm run dev -- --host localhost --port 5173 --bypass-lock
if errorlevel 1 (
    echo.
    echo [ERROR] Dev server exited with an error.
    pause
)

popd
endlocal