@echo off
pushd "%~dp0"
node build.mjs
if errorlevel 1 (
 echo Install Node.js and try again.
 pause
) else (
 start "" "warrior.html"
)
popd
