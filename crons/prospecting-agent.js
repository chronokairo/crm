#!/usr/bin/env node
/**
 * Chronokairo CRM — Agent de Prospecção
 *
 * Função exclusiva: prospecção de leads.
 * - Lista leads com stage "new"
 * - Simula qualificação (score + avanço de estágio)
 * - Se qualificado, agenda uma reunião de venda automaticamente
 *
 * Rodar com: node crons/prospecting-agent.js
 */

require('dotenv').config();

const BASE = process.env.CRM_BASE_URL || 'http://127.0.0.1:3000';

async function get(path) {
  const res = await fetch(`${BASE}${path}`);
  if (!res.ok) throw new Error(`GET ${path} falhou: ${res.status}`);
  return res.json();
}

async function put(path, body) {
  const res = await fetch(`${BASE}${path}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  if (!res.ok) throw new Error(`PUT ${path} falhou: ${res.status}`);
  return res.json();
}

async function post(path, body) {
  const res = await fetch(`${BASE}${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  if (!res.ok) throw new Error(`POST ${path} falhou: ${res.status}`);
  return res.json();
}

function scoreAleatorio() {
  // Score simulado de qualificação (0 a 100)
  return Math.floor(Math.random() * 101);
}

function agoraISO() {
  return new Date().toISOString();
}

async function rodar() {
  console.log(`[prospecting-agent] ${agoraISO()} — iniciando varredura de leads`);

  try {
    const { leads } = await get('/leads?stage=new&minScore=0');

    if (!leads || leads.length === 0) {
      console.log('[prospecting-agent] Nenhum lead novo para qualificar.');
      return;
    }

    console.log(`[prospecting-agent] ${leads.length} lead(s) novo(s) encontrado(s).`);

    for (const lead of leads) {
      const score = scoreAleatorio();
      let novoStage = lead.stage;

      // Regras simples de qualificação
      if (score >= 70) novoStage = 'qualified';
      else if (score >= 40) novoStage = 'contacted';
      else novoStage = 'lost';

      await put(`/leads/${lead.id}/stage`, { stage: novoStage, score });
      console.log(
        `[prospecting-agent] Lead ${lead.id}: ${lead.stage} → ${novoStage} (score ${score})`
      );

      // Se qualificado, agenda reunião de venda automaticamente
      if (novoStage === 'qualified') {
        const amanha = new Date();
        amanha.setDate(amanha.getDate() + 1);
        amanha.setHours(10, 0, 0, 0);

        const meeting = await post('/meetings', {
          leadId: lead.id,
          title: `Reunião de vendas — ${lead.company || lead.name}`,
          scheduledAt: amanha.toISOString(),
          durationMinutes: 30,
          attendees: [lead.email],
          agenda: 'Apresentação de proposta e qualificação de necessidades',
          owner: 'system',
        });

        console.log(
          `[prospecting-agent] Reunião agendada para lead ${lead.id}: ${meeting.id}`
        );
      }
    }

    console.log('[prospecting-agent] Varredura concluída.');
  } catch (err) {
    console.error('[prospecting-agent] Erro:', err.message);
  }
}

rodar();
