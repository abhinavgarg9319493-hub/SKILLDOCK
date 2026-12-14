@echo off
title AI Skill Hub - Universal Agent Installer
cd /d "%~dp0"

echo ======================================================
echo   Starting AI Skill Hub...
echo   Local URL: http://localhost:3456
echo ======================================================

start http://localhost:3456
node server/index.js
pause
