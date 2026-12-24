@echo off
rem (G17.34) Double-click: open the online game after the PC was shut down. Logic is in open-online.mjs.
chcp 65001 >nul
title UPCLASS open online
where node >nul 2>nul
if errorlevel 1 (
  echo ไม่สำเร็จ: ไม่พบโปรแกรม Node ในเครื่อง ส่งภาพหน้าต่างนี้ให้หัวหน้าทีม
  goto wait
)
node "%~dp0open-online.mjs" %*
:wait
echo.
echo กดปุ่มใดก็ได้เพื่อปิดหน้าต่างนี้ (เกมที่เปิดแล้วยังเปิดอยู่)
pause >nul
