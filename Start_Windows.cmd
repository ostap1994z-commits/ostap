@echo off
setlocal
cd /d "%~dp0"
set "STUDIO_PY=%LOCALAPPDATA%\SpektrStudio\venv\Scripts\python.exe"
if exist "%STUDIO_PY%" goto dependencies
py -3.12 -m venv "%LOCALAPPDATA%\SpektrStudio\venv" 2>nul
if exist "%STUDIO_PY%" goto dependencies
python -c "import sys; sys.exit(0 if sys.version_info[:2] in ((3,10),(3,11),(3,12),(3,13),(3,14)) else 1)" 2>nul
if errorlevel 1 goto missing
python -m venv "%LOCALAPPDATA%\SpektrStudio\venv"
if errorlevel 1 goto failed
:dependencies
if not exist "vendor\*.whl" goto online
"%STUDIO_PY%" -m pip --disable-pip-version-check install --no-index --find-links "%~dp0vendor" -r "03-greeting\requirements.txt"
goto checked
:online
"%STUDIO_PY%" -m pip --disable-pip-version-check install -r "03-greeting\requirements.txt"
:checked
if errorlevel 1 goto failed
"%STUDIO_PY%" desktop.py
if errorlevel 1 goto failed
exit /b 0
:missing
echo Python 3.12 is recommended. To preview without Python, open Spektr.html.
pause
exit /b 1
:failed
echo Startup failed. See the message above.
pause
exit /b 1
