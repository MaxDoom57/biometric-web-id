@echo off
echo.
echo ╔════════════════════════════════════════════════════════════╗
echo ║                                                            ║
echo ║        🚀 Biometric Web ID - Control Panel 🚀             ║
echo ║                                                            ║
echo ╚════════════════════════════════════════════════════════════╝
echo.
echo Starting Control Panel Server...
echo.

cd launcher
start http://localhost:3333
npm start
