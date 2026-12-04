#!/usr/bin/env node
/**
 * Chronokairo CRM — Agent de Reuniões de Venda
 *
 * Função exclusiva: reuniões de venda.
 * - Verifica reuniões agendadas com data próxima ou já passada
 * - Marca como "held" (realizada) e registra próximo follow-up
 *
 * Rodar com: node crons/meeting-agent.js
 */

require('dotenv').config();

const BASE = process.env.CRM_BASE_URL || 'http://127.0.0.1:3000';

async function get(path) {
  const res = await fetch(`${BASE}${path}`);
  if (!res.ok) throw new Error(`GET ${path} falhou: ${res.status}`);
  return res.json();
}

async function patch(path, body) {
  const res = await fetch(`${BASE}${path}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  if (!res.ok) throw new Error(`PATCH ${path} falhou: ${res.status}`);
  return res.json();
}

function agoraISO() {
  return new Date().toISOString();
}

async function rodar() {
  console.log(`[meeting-agent] ${agoraISO()} — verificando reuniões agendadas`);

  try {
    // Busca reuniões com outcome 'scheduled' (agendadas)
    const { meetings } = await get('/meetings?outcome=scheduled');

    if (!meetings || meetings.length === 0) {
      console.log('[meeting-agent] Nenhuma reunião agendada pendente.');
      return;
    }

    console.log(`[meeting-agent] ${meetings.length} reunião(ões) agendada(s).`);

    for (const meeting of meetings) {
      const dataReuniao = new Date(meeting.scheduledAt);
      const agora = new Date();

      // Se a reunião já passou ou está para agora, marca como realizada
      if (dataReuniao <= agora) {
        const atualizada = await patch(`/meetings/${meeting.id}/close`, {
          outcome: 'held',
          notes: 'Reunião realizada automaticamente pelo agent.',
          // follow-up em 3 dias
          nextFollowUpAt: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000).toISOString(),
        });

        console.log(
          `[meeting-agent] Reunião ${meeting.id} marcada como realizada. ` +
            `Próximo follow-up em ${atualizada.nextFollowUpAt}`
        );
      } else {
        console.log(
          `[meeting-agent] Reunião ${meeting.id} ainda futura (${meeting.scheduledAt}). Aguardando.`
        );
      }
    }

    console.log('[meeting-agent] Verificação concluída.');
  } catch (err) {
    console.error('[meeting-agent] Erro:', err.message);
  }
}

rodar();
