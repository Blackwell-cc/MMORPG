@echo off
cd /d "%~dp0"
node hunt.cjs --open
if errorlevel 1 pause
