@echo off
rem MÁXIMO · abre o executor local e a página. Deixe a janela do executor aberta.
cd /d "%~dp0"
where python >nul 2>nul && (set PY=python) || (set PY=py)
start "MAX executor local" cmd /k %PY% collector\rodar_local.py
timeout /t 2 /nobreak >nul
start "" "%~dp0index.html"
