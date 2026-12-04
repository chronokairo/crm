const db = require('../shared/database');
const { leadSchema, validate } = require('../shared/models');

/**
 * Controlador de Prospecção.
 * Gerencia leads: cadastro, listagem, atualização de estágio e score.
 * Foco exclusivo: captação e qualificação de leads.
 */

function listLeads(req, res) {
  const { stage, source, owner, minScore } = req.query;
  let leads = db.collection('leads');

  if (stage) leads = leads.filter((l) => l.stage === stage);
  if (source) leads = leads.filter((l) => l.source === source);
  if (owner) leads = leads.filter((l) => l.owner === owner);
  if (minScore) {
    const score = Number(minScore);
    if (!isNaN(score)) leads = leads.filter((l) => (l.score || 0) >= score);
  }

  // Ordena por score desc, depois por data de criação
  leads.sort((a, b) => (b.score || 0) - (a.score || 0) || new Date(b.createdAt) - new Date(a.createdAt));

  res.json({ total: leads.length, leads });
}

function getLead(req, res) {
  const lead = db.findById('leads', req.params.id);
  if (!lead) return res.status(404).json({ error: 'Lead não encontrado' });
  res.json(lead);
}

function createLead(req, res) {
  const { error, value } = validate(leadSchema, req.body);
  if (error) {
    const details = error.details.map((d) => d.message);
    return res.status(400).json({ error: 'Dados inválidos', details });
  }

  const lead = db.insert('leads', value);
  res.status(201).json(lead);
}

function updateLead(req, res) {
  const { error, value } = validate(leadSchema, req.body);
  if (error) {
    const details = error.details.map((d) => d.message);
    return res.status(400).json({ error: 'Dados inválidos', details });
  }

  const lead = db.update('leads', req.params.id, value);
  if (!lead) return res.status(404).json({ error: 'Lead não encontrado' });
  res.json(lead);
}

function deleteLead(req, res) {
  const removed = db.remove('leads', req.params.id);
  if (!removed) return res.status(404).json({ error: 'Lead não encontrado' });
  res.status(204).send();
}

/**
 * Atualiza apenas o estágio e score do lead (funil de prospecção).
 * Estágios: new -> contacted -> qualified -> proposal -> won/lost
 */
function updateLeadStage(req, res) {
  const { stage, score } = req.body;
  const validStages = ['new', 'contacted', 'qualified', 'proposal', 'lost', 'won'];

  if (stage && !validStages.includes(stage)) {
    return res.status(400).json({ error: `Estágio inválido. Use: ${validStages.join(', ')}` });
  }

  const changes = {};
  if (stage) changes.stage = stage;
  if (score !== undefined) {
    const s = Number(score);
    if (isNaN(s) || s < 0 || s > 100) {
      return res.status(400).json({ error: 'Score deve ser entre 0 e 100' });
    }
    changes.score = s;
  }

  const lead = db.update('leads', req.params.id, changes);
  if (!lead) return res.status(404).json({ error: 'Lead não encontrado' });
  res.json(lead);
}

module.exports = {
  listLeads,
  getLead,
  createLead,
  updateLead,
  deleteLead,
  updateLeadStage,
};
