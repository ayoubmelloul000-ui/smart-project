@echo off
REM ==========================================================================
REM  Prepare le firmware pour Arduino IDE 2.
REM  Arduino IDE exige que main.ino soit dans un dossier nomme "main".
REM  Ce script copie src\main.ino + config\config.h + config\secrets.h
REM  dans build\main\ (ignore par Git) puis ouvre le sketch.
REM
REM  IMPORTANT : modifiez toujours src\main.ino et config\*.h,
REM  puis relancez ce script (build\ est ecrase a chaque fois).
REM ==========================================================================
setlocal
set "ROOT=%~dp0"
set "OUT=%ROOT%build\main"

if not exist "%ROOT%config\secrets.h" (
  echo.
  echo [ERREUR] config\secrets.h introuvable.
  echo Copiez config\secrets.example.h en config\secrets.h puis remplissez
  echo le Wi-Fi et les identifiants MQTT de l'ESP32.
  echo.
  pause
  exit /b 1
)

if not exist "%OUT%" mkdir "%OUT%"
copy /Y "%ROOT%src\main.ino"       "%OUT%\main.ino"   >nul
copy /Y "%ROOT%config\config.h"    "%OUT%\config.h"   >nul
copy /Y "%ROOT%config\secrets.h"   "%OUT%\secrets.h"  >nul

echo Sketch pret : %OUT%\main.ino
echo Ouverture dans Arduino IDE...
start "" "%OUT%\main.ino"
endlocal
