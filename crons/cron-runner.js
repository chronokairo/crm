#!/usr/bin/env node
/**
 * Chronokairo CRM — Cron Runner de Agents
 *
 * Orquestra a execução periódica dos agents de:
 * - prospecção (leads)
 * - reuniões de venda
 * - fechamento de contratos
 *
 * Rodar com: node crons/cron-runner.js
 * ou: npm run agents
 */

require('dotenv').config();
const cron = require('node-cron');
const { execFileSync } = require('child_process');

const INTERVALO_SEGUNDOS =
  parseInt(process.env.CRON_INTERVAL_SECONDS, 10) || 300; // padrão 5 min

const AGENTES_HABILITADOS =
  (process.env.ENABLED_AGENTS || 'prospecting,meetings,contracts')
    .split(',')
    .map((a) => a.trim())
    .filter(Boolean);

const CAMPO = {
  prospecting: 'crons/prospecting-agent.js',
  meetings: 'crons/meeting-agent.js',
  contracts: 'crons/contract-agent.js',
};

function agoraISO() {
  return new Date().toISOString();
}

function executar(agente) {
  const script = CAMPO[agente];
  if (!script) {
    console.error(`[cron-runner] Agente desconhecido: ${agente}`);
    return;
  }

  console.log(`[cron-runner] ${agoraISO()} — disparando agent: ${agente}`);
  try {
    const saida = execFileSync('node', [script], {
      encoding: 'utf8',
      stdio: ['pipe', 'pipe', 'pipe'],
      timeout: 60_000, // 1 minuto de timeout por agent
    });
    if (saida) {
      for (const linha of saida.trim().split('\n')) {
        console.log(`[${agente}] ${linha}`);
      }
    }
  } catch (err) {
    console.error(`[cron-runner] Erro no agent ${agente}:`, err.message);
    if (err.stdout) {
      for (const linha of err.stdout.toString().trim().split('\n')) {
        console.log(`[${agente}] ${linha}`);
      }
    }
    if (err.stderr) {
      for (const linha of err.stderr.toString().trim().split('\n')) {
        console.error(`[${agente}] ${linha}`);
      }
    }
  }
}

// Converte segundos para expressão cron (*/N * * * * *)
const cronExpressao = `*/${INTERVALO_SEGUNDOS} * * * * *`;

console.log('==================================================');
console.log(' Chronokairo CRM — Cron Runner de Agents');
console.log('==================================================');
console.log(` Intervalo:   ${INTERVALO_SEGUNDOS}s (${cronExpressao})`);
console.log(` Agents:      ${AGENTES_HABILITADOS.join(', ')}`);
console.log(` Base URL:    ${process.env.CRM_BASE_URL || 'http://127.0.0.1:3000'}`);
console.log('==================================================');

// Executa uma vez imediatamente ao iniciar
AGENTES_HABILITADOS.forEach(executar);

// Depois roda no intervalo definido
cron.schedule(cronExpressao, () => {
  console.log(`\n[cron-runner] ${agoraISO()} — disparo agendado`);
  AGENTES_HABILITADOS.forEach(executar);
});
