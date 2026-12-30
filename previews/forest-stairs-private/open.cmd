@echo off
setlocal
cd /d "%~dp0..\.."
echo UPCLASS - Private Queen practice. Close this window to stop this room.
node --import tsx previews/forest-stairs-private/server.mjs --open
if errorlevel 1 pause
