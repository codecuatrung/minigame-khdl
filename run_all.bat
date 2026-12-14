@echo off
chcp 65001 >nul
cd /d "%~dp0"
echo ============================================================
echo   HUPH WINTER QUEST - KHOI DONG HE THONG FULL-STACK
echo ============================================================
if not exist node_modules (
  echo Dang cai dat thu vien lan dau...
  call npm.cmd install
)
echo Dang khoi dong Web + API + Database SQLite (cong 3000)...
start "HUPH Winter Quest (Port 3000)" cmd /k "npm.cmd run dev"
timeout /t 4 /nobreak >nul
start "" "http://127.0.0.1:3000"
start "" "http://127.0.0.1:3000/admin"
echo Da mo trinh duyet tai http://127.0.0.1:3000 va http://127.0.0.1:3000/admin
