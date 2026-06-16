@echo off
title Daily Focus Launcher
cd /d "%~dp0"
echo =========================================
echo       Starting Daily Focus Dev Server     
echo =========================================
echo.
powershell -ExecutionPolicy Bypass -Command "npm run dev"
echo.
echo Dev server stopped.
pause
