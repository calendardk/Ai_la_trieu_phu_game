@echo off
setlocal
title Ai la trieu phu - Viet Nam 2026
pushd "%~dp0"

echo ========================================================
echo    AI LA TRIEU PHU - VIET NAM 2026
echo ========================================================
echo.

where node >nul 2>&1
if errorlevel 1 (
    echo [LOI] Khong tim thay Node.js tren may. Vui long cai Node.js truoc.
    pause
    exit /b 1
)

set "APP_PORT=3026"
if exist ".env" (
    for /f "usebackq tokens=1,* delims==" %%A in (".env") do (
        if /i "%%A"=="PORT" if not "%%B"=="" set "APP_PORT=%%B"
    )
)

echo Dang kiem tra cong %APP_PORT%...
powershell -NoProfile -Command "Get-NetTCPConnection -LocalPort %APP_PORT% -State Listen -ErrorAction SilentlyContinue | ForEach-Object { $p = Get-Process -Id $_.OwningProcess -ErrorAction SilentlyContinue; if ($p -and $p.ProcessName -eq 'node') { Stop-Process -Id $p.Id -Force -ErrorAction SilentlyContinue } }" >nul 2>&1

echo Dang khoi dong may chu tai http://localhost:%APP_PORT% ...
start "" /min powershell -NoProfile -Command "Start-Sleep -Seconds 2; Start-Process http://localhost:%APP_PORT%"

node server\index.js

echo.
echo May chu da dung.
popd
pause
