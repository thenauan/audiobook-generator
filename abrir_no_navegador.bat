@echo off
cd /d "%~dp0"
title BookStudio
node -v >nul 2>&1
if errorlevel 1 (
    echo [ERRO] Node.js nao encontrado. Rode o Installer.exe.
    pause
    exit /b 1
)
echo Abrindo o BookStudio no navegador...
call npm start
pause
