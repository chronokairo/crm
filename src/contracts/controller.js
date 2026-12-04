const db = require('../shared/database');
const { contractSchema, validate } = require('../shared/models');

/**
 * Controlador de Fechamento de Contratos.
 * Gerencia propostas, status de assinatura e fechamento de negócios.
 * Foco exclusivo: conversão de proposta em contrato assinado.
 */

function listContracts(req, res) {
  const { leadId, meetingId, status, owner } = req.query;
  let contracts = db.collection('contracts');

  if (leadId) contracts = contracts.filter((c) => c.leadId === leadId);
  if (meetingId) contracts = contracts.filter((c) => c.meetingId === meetingId);
  if (status) contracts = contracts.filter((c) => c.status === status);
  if (owner) contracts = contracts.filter((c) => c.owner === owner);

  contracts.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  res.json({ total: contracts.length, contracts });
}

function getContract(req, res) {
  const contract = db.findById('contracts', req.params.id);
  if (!contract) return res.status(404).json({ error: 'Contrato não encontrado' });
  res.json(contract);
}

function createContract(req, res) {
  const { error, value } = validate(contractSchema, req.body);
  if (error) {
    const details = error.details.map((d) => d.message);
    return res.status(400).json({ error: 'Dados inválidos', details });
  }

  const contract = db.insert('contracts', value);
  res.status(201).json(contract);
}

function updateContract(req, res) {
  const { error, value } = validate(contractSchema, req.body);
  if (error) {
    const details = error.details.map((d) => d.message);
    return res.status(400).json({ error: 'Dados inválidos', details });
  }

  const contract = db.update('contracts', req.params.id, value);
  if (!contract) return res.status(404).json({ error: 'Contrato não encontrado' });
  res.json(contract);
}

function deleteContract(req, res) {
  const removed = db.remove('contracts', req.params.id);
  if (!removed) return res.status(404).json({ error: 'Contrato não encontrado' });
  res.status(204).send();
}

/**
 * Atualiza o status do contrato.
 * Fluxo: draft -> sent -> signed | cancelled | expired
 */
function updateContractStatus(req, res) {
  const { status, signedAt } = req.body;
  const validStatuses = ['draft', 'sent', 'signed', 'cancelled', 'expired'];

  if (!status || !validStatuses.includes(status)) {
    return res.status(400).json({ error: `Status inválido. Use: ${validStatuses.join(', ')}` });
  }

  const changes = { status };
  if (status === 'signed') changes.signedAt = signedAt || new Date().toISOString();

  const contract = db.update('contracts', req.params.id, changes);
  if (!contract) return res.status(404).json({ error: 'Contrato não encontrado' });
  res.json(contract);
}

/**
 * Resumo de fechamento (pipeline de vendas): total de propostas, assinadas,
 * valor total fechado e taxa de conversão.
 */
function closingSummary(req, res) {
  const contracts = db.collection('contracts');
  const total = contracts.length;
  const signed = contracts.filter((c) => c.status === 'signed');
  const signedValue = signed.reduce((sum, c) => sum + (c.value || 0), 0);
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
