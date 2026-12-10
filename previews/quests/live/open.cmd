@echo off
pushd "%~dp0"
node build.cjs && start "" quest.html
popd
