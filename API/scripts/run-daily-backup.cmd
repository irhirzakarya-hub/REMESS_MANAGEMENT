@echo off
setlocal
cd /d "%~dp0.."
if not exist "..\backups" mkdir "..\backups"
echo. >> "..\backups\backup.log"
echo ===== [%date% %time%] Starting scheduled REMESS backup ===== >> "..\backups\backup.log"
node scripts\backup.js >> "..\backups\backup.log" 2>&1
if %ERRORLEVEL% NEQ 0 (
  echo [%date% %time%] Backup FAILED with exit code %ERRORLEVEL% >> "..\backups\backup.log"
  exit /b %ERRORLEVEL%
)
echo [%date% %time%] Backup completed successfully. >> "..\backups\backup.log"
