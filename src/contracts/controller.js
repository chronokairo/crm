const { supabaseAdmin } = require('../shared/supabase');
const { contractSchema, validate } = require('../shared/models');

const TABLE = 'contracts';

/**
 * Controlador de Fechamento de Contratos (Supabase).
 * Gerencia propostas, status de assinatura e fechamento de negócios.
 * Foco exclusivo: conversão de proposta em contrato assinado.
 */

async function listContracts(req, res) {
  const { leadId, meetingId, status, owner } = req.query;

  let query = supabaseAdmin.from(TABLE).select('*', { count: 'exact' });

  if (leadId) query = query.eq('lead_id', leadId);
  if (meetingId) query = query.eq('meeting_id', meetingId);
  if (status) query = query.eq('status', status);
  if (owner) query = query.eq('owner', owner);

  query = query.order('created_at', { ascending: false });

  const { data, error, count } = await query;

  if (error) return res.status(500).json({ error: error.message });

  res.json({ total: count || 0, contracts: data || [] });
}

async function getContract(req, res) {
  const { data, error } = await supabaseAdmin.from(TABLE).select('*').eq('id', req.params.id).single();

  if (error) return res.status(404).json({ error: 'Contrato não encontrado' });
  res.json(data);
}

async function createContract(req, res) {
  const { error: valError, value } = validate(contractSchema, req.body);
  if (valError) {
    const details = valError.details.map((d) => d.message);
    return res.status(400).json({ error: 'Dados inválidos', details });
  }

  const { data, error } = await supabaseAdmin.from(TABLE).insert([value]).select().single();

  if (error) return res.status(500).json({ error: error.message });
  res.status(201).json(data);
}

async function updateContract(req, res) {
  const { error: valError, value } = validate(contractSchema, req.body);
  if (valError) {
    const details = valError.details.map((d) => d.message);
    return res.status(400).json({ error: 'Dados inválidos', details });
  }

  const { data, error } = await supabaseAdmin
    .from(TABLE)
    .update(value)
    .eq('id', req.params.id)
    .select()
    .single();

  if (error) return res.status(404).json({ error: 'Contrato não encontrado' });
  res.json(data);
}

async function deleteContract(req, res) {
  const { error } = await supabaseAdmin.from(TABLE).delete().eq('id', req.params.id);

  if (error) return res.status(404).json({ error: 'Contrato não encontrado' });
  res.status(204).send();
}

/**
 * Atualiza o status do contrato.
 * Fluxo: draft -> sent -> signed | cancelled | expired
 */
async function updateContractStatus(req, res) {
  const { status, signedAt } = req.body;
  const validStatuses = ['draft', 'sent', 'signed', 'cancelled', 'expired'];

  if (!status || !validStatuses.includes(status)) {
    return res.status(400).json({ error: `Status inválido. Use: ${validStatuses.join(', ')}` });
  }

  const changes = { status };
  if (status === 'signed') changes.signed_at = signedAt || new Date().toISOString();

  const { data, error } = await supabaseAdmin
    .from(TABLE)
    .update(changes)
    .eq('id', req.params.id)
    .select()
    .single();

  if (error) return res.status(404).json({ error: 'Contrato não encontrado' });
  res.json(data);
}

/**
 * Resumo de fechamento (pipeline de vendas): total de propostas, assinadas,
 * valor total fechado e taxa de conversão.
 */
async function closingSummary(req, res) {
  const { data, error } = await supabaseAdmin.from(TABLE).select('status, value');

  if (error) return res.status(500).json({ error: error.message });

  const contracts = data || [];
  const total = contracts.length;
  const signed = contracts.filter((c) => c.status === 'signed');
  const signedValue = signed.reduce((sum, c) => sum + Number(c.value || 0), 0);
  const conversionRate = total > 0 ? ((signed.length / total) * 100).toFixed(2) : 0;

  res.json({
    totalProposals: total,
    signedContracts: signed.length,
    totalValueClosed: signedValue,
    conversionRate: `${conversionRate}%`,
  });
}

module.exports = {
  listContracts,
  getContract,
  createContract,
  updateContract,
  deleteContract,
  updateContractStatus,
  closingSummary,
};
