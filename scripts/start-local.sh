#!/usr/bin/env bash
# Chronokairo CRM — Iniciar apenas a aplicação local (API)
#
# Uso: bash scripts/start-local.sh
# A API ficará disponível em http://127.0.0.1:3000 (apenas localhost)

set -e

echo "=================================================="
echo " Chronokairo CRM — Aplicação Local"
echo "=================================================="

if [ ! -f .env ]; then
  echo "[!] Arquivo .env não encontrado. Copiando de .env.example..."
  cp .env.example .env
  echo "[+] Preencha o arquivo .env com suas credenciais do Supabase antes de continuar."
fi

export NODE_ENV=${NODE_ENV:-development}
export PORT=${PORT:-3000}
export HOST=${HOST:-127.0.0.1}

echo "[+] Iniciando API em http://${HOST}:${PORT}"
echo "    Pressione Ctrl+C para parar."
echo ""

npm start
