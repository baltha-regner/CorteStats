@echo off
chcp 65001 >nul
title CorteStats - Servidor Local
cd /d "%~dp0"

where node >nul 2>&1
if errorlevel 1 (
  echo.
  echo [CorteStats] No se encontró Node.js en este equipo.
  echo Instalalo desde: https://nodejs.org/
  echo.
  pause
  exit /b 1
)

if not exist "dist\index.html" (
  echo.
  echo [CorteStats] Compilando la aplicación por primera vez...
  call npm run build
  if errorlevel 1 (
    echo.
    echo [CorteStats] Error al compilar. Revisá los mensajes de arriba.
    pause
    exit /b 1
  )
)

node scripts\serve-local.mjs
if errorlevel 1 (
  echo.
  pause
)
