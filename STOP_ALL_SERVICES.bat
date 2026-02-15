@echo off
REM Biometric Web ID - Stop All Services Script

echo.
echo ========================================
echo   Biometric Web ID - Stopping Services
echo ========================================
echo.

echo Stopping all Node.js processes (Blockchain, Frontend)...
taskkill /F /IM node.exe /T 2>nul
if %errorlevel% == 0 (
    echo [OK] Node.js processes stopped
) else (
    echo [INFO] No Node.js processes found
)

echo.
echo Stopping Python processes (Backend)...
taskkill /F /IM python.exe /T 2>nul
if %errorlevel% == 0 (
    echo [OK] Python processes stopped
) else (
    echo [INFO] No Python processes found
)

echo.
echo ========================================
echo   All Services Stopped
echo ========================================
echo.
echo Press any key to exit...
pause >nul
