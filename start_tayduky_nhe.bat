@echo off
cd /d "c:\Users\Lenovo\Desktop\tiktok\game-src\tay-du-ky-online"
start /min "" cmd /c "node server.js"
timeout /t 2 /nobreak >nul
start "" "http://127.0.0.1:3010/launcher.html"
start "" "http://127.0.0.1:3010/"
