#!/usr/bin/env bash
# Chronokairo CRM — Iniciar apenas os agents (crons)
#
# Uso: bash scripts/start-agents.sh
# Os agents rodam em segundo plano, disparando ações nos módulos
# de prospecção, reuniões e fechamento de contratos.

set -e

echo "=================================================="
echo " Chronokairo CRM — Agents / Crons"
echo "=================================================="

if [ ! -f .env ]; then
  echo "[!] Arquivo .env não encontrado. Copiando de .env.example..."
  cp .env.example .env
fi

export NODE_ENV=${NODE_ENV:-development}

echo "[+] Iniciando cron-runner de agents..."
echo "    Pressione Ctrl+C para parar."
echo ""

npm run agents
