#!/usr/bin/env node
/**
 * Chronokairo CRM — Agent de Fechamento de Contratos
 *
 * Função exclusiva: fechamento de contratos.
 * - Busca leads com stage "proposal" (proposta)
 * - Cria um contrato em "draft" vinculado ao lead
 * - Avança para "sent" (enviado) para simular fechamento
 *
 * Rodar com: node crons/contract-agent.js
 */

require('dotenv').config();

const BASE = process.env.CRM_BASE_URL || 'http://127.0.0.1:3000';

async function get(path) {
  const res = await fetch(`${BASE}${path}`);
  if (!res.ok) throw new Error(`GET ${path} falhou: ${res.status}`);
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
  console.log(`[contract-agent] ${agoraISO()} — verificando leads em proposta`);

  try {
    const { leads } = await get('/leads?stage=proposal');

    if (!leads || leads.length === 0) {
      console.log('[contract-agent] Nenhum lead em estágio de proposta.');
      return;
    }

    console.log(`[contract-agent] ${leads.length} lead(s) em proposta.`);

    for (const lead of leads) {
      // Verifica se já existe contrato para este lead
      const { contracts } = await get(`/contracts?leadId=${lead.id}`);
      const jaExiste = contracts && contracts.some((c) => c.status !== 'cancelled');

      if (jaExiste) {
        console.log(
          `[contract-agent] Lead ${lead.id} já possui contrato. Pulando.`
        );
        continue;
      }

      // Cria contrato em rascunho
      const valor = lead.estimatedValue || 1000;
      const contrato = await post('/contracts', {
        leadId: lead.id,
        title: `Contrato de prestação de serviços — ${lead.company || lead.name}`,
        value: valor,
        template: 'standard',
        status: 'draft',
        owner: 'system',
      });

      console.log(
        `[contract-agent] Contrato ${contrato.id} criado (draft) para lead ${lead.id} — R$ ${valor}`
      );

      // Avança para "sent" (enviado ao cliente)
      const enviado = await patch(`/contracts/${contrato.id}/status`, {
        status: 'sent',
      });

      console.log(
        `[contract-agent] Contrato ${contrato.id} enviado ao cliente (status: sent)`
      );
    }

    console.log('[contract-agent] Verificação concluída.');
  } catch (err) {
    console.error('[contract-agent] Erro:', err.message);
  }
}

rodar();
