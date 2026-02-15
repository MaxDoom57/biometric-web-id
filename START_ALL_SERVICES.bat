@echo off
REM Biometric Web ID - Complete Startup Script
REM This script starts all services in the correct order

echo.
echo ========================================
echo   Biometric Web ID - Starting Services
echo ========================================
echo.

REM Check if already running
netstat -ano | findstr ":8545" >nul
if %errorlevel% == 0 (
    echo [WARNING] Blockchain already running on port 8545
) else (
    echo [1/4] Starting Blockchain (Hardhat Node)...
    start "Blockchain" cmd /k "cd blockchain && npx hardhat node"
    timeout /t 5 /nobreak >nul
)

netstat -ano | findstr ":8000" >nul
if %errorlevel% == 0 (
    echo [WARNING] Backend already running on port 8000
) else (
    echo [2/4] Deploying Smart Contracts...
    cd blockchain
    call npx hardhat run scripts/deploy.js --network localhost
    cd ..
    
    echo [3/4] Starting Backend (FastAPI)...
    start "Backend" cmd /k "cd backend && uvicorn main:app --reload --port 8000"
    timeout /t 5 /nobreak >nul
)

netstat -ano | findstr ":5173" >nul
if %errorlevel% == 0 (
    echo [WARNING] Frontend already running on port 5173
) else (
    echo [4/4] Starting Frontend (Vite)...
    start "Frontend" cmd /k "cd frontend && npm run dev"
    timeout /t 3 /nobreak >nul
)

echo.
echo ========================================
echo   All Services Started Successfully!
echo ========================================
echo.
echo   Blockchain:  http://localhost:8545
echo   Backend API: http://localhost:8000/docs
echo   Frontend:    http://localhost:5173
echo.
echo Opening application in browser...
timeout /t 2 /nobreak >nul
start http://localhost:5173

echo.
echo Press any key to exit this window...
pause >nul
