@echo off
chcp 65001 >nul
cd /d "%~dp0"
if not exist "node_modules" (
  echo [1/2] Dang cai dat thu vien lan dau...
  call npm install
)
echo [2/2] Dang mo Tay Du Ky Online LIVE...
call npx electron .
