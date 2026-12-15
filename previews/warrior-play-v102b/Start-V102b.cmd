@echo off
setlocal
cd /d "%~dp0"
echo UPCLASS Online - Warrior V102b
echo Keep this window open while playing. Press Ctrl+C to stop.
node serve.mjs --open
if errorlevel 1 pause
