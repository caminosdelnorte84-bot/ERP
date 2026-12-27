@echo off
REM Fusion de CMR dentro de eprAI como modulo
REM Script: CMR Integration into eprAI
REM Fecha: 2026-08-30

setlocal enabledelayedexpansion

cd /d "%~dp0"

echo.
echo === FUSION CMR -> eprAI/src/modules/cmr ===
echo.

REM Crear directorio base
if not exist "eprAI\src\modules\cmr" (
  mkdir "eprAI\src\modules\cmr"
  echo [+] Directorio creado: eprAI\src\modules\cmr
)

REM Copiar carpetas
mkdir "eprAI\src\modules\cmr\lib" 2>nul
mkdir "eprAI\src\modules\cmr\store" 2>nul
mkdir "eprAI\src\modules\cmr\pages" 2>nul
mkdir "eprAI\src\modules\cmr\components" 2>nul

echo [+] Directorios base creados

REM Copiar archivos
echo.
echo Copiando archivos...
echo.

REM lib/
copy "CMR\src\lib\supabase.ts" "eprAI\src\modules\cmr\lib\" >nul 2>&1 && echo [OK] lib/supabase.ts
copy "CMR\src\lib\ollama.ts" "eprAI\src\modules\cmr\lib\" >nul 2>&1 && echo [OK] lib/ollama.ts
copy "CMR\src\lib\evolution.ts" "eprAI\src\modules\cmr\lib\" >nul 2>&1 && echo [OK] lib/evolution.ts

REM store/
copy "CMR\src\store\useCrmStore.ts" "eprAI\src\modules\cmr\store\" >nul 2>&1 && echo [OK] store/useCrmStore.ts

REM pages/
copy "CMR\src\components\ChatWindow.tsx" "eprAI\src\modules\cmr\pages\" >nul 2>&1 && echo [OK] pages/ChatWindow.tsx

REM Copiar SQL schema a eprAI/sql
if not exist "eprAI\sql" mkdir "eprAI\sql"
copy "CMR\sql\001_schema.sql" "eprAI\sql\042_cmr_schema.sql" >nul 2>&1 && echo [OK] sql/042_cmr_schema.sql

REM Copiar README y archivos configuracion
copy "CMR\README.md" "eprAI\src\modules\cmr\README.md" >nul 2>&1 && echo [OK] README.md
copy "CMR\wrangler.jsonc" "eprAI\src\modules\cmr\wrangler.jsonc" >nul 2>&1 && echo [OK] wrangler.jsonc
copy "CMR\AUDIT_LOOP.md" "eprAI\src\modules\cmr\AUDIT_LOOP.md" >nul 2>&1 && echo [OK] AUDIT_LOOP.md

echo.
echo === INTEGRACION COMPLETADA ===
echo.
echo Estructura:
echo   eprAI/src/modules/cmr/
echo   ├── lib/ (supabase, ollama, evolution)
echo   ├── store/ (useCrmStore)
echo   ├── pages/ (ChatWindow)
echo   ├── README.md
echo   ├── wrangler.jsonc
echo   └── AUDIT_LOOP.md
echo.
echo SQL schema:
echo   eprAI/sql/042_cmr_schema.sql
echo.
echo Proximos pasos:
echo   1. Importar en eprAI/src/App.tsx: import ChatWindow from './modules/cmr/pages/ChatWindow'
echo   2. Aplicar schema SQL en Supabase
echo   3. Configurar env vars (OLLAMA_*, EVOLUTION_*, etc)
echo.
echo Carpeta CMR/ original puede eliminarse o mantener como backup
echo.
pause
