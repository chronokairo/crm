const { supabaseAdmin } = require('../shared/supabase');
const { leadSchema, validate } = require('../shared/models');

const TABLE = 'leads';

/**
 * Controlador de Prospecção (Supabase).
 * Gerencia leads: cadastro, listagem, atualização de estágio e score.
 * Foco exclusivo: captação e qualificação de leads.
 */

async function listLeads(req, res) {
  const { stage, source, owner, minScore } = req.query;

  let query = supabaseAdmin.from(TABLE).select('*', { count: 'exact' });

  if (stage) query = query.eq('stage', stage);
  if (source) query = query.eq('source', source);
  if (owner) query = query.eq('owner', owner);
  if (minScore) {
    const score = Number(minScore);
    if (!isNaN(score)) query = query.gte('score', score);
  }

  query = query.order('score', { ascending: false }).order('created_at', { ascending: false });

  const { data, error, count } = await query;

  if (error) return res.status(500).json({ error: error.message });

  res.json({ total: count || 0, leads: data || [] });
}

async function getLead(req, res) {
  const { data, error } = await supabaseAdmin.from(TABLE).select('*').eq('id', req.params.id).single();

  if (error) return res.status(404).json({ error: 'Lead não encontrado' });
  res.json(data);
}

async function createLead(req, res) {
  const { error: valError, value } = validate(leadSchema, req.body);
  if (valError) {
    const details = valError.details.map((d) => d.message);
    return res.status(400).json({ error: 'Dados inválidos', details });
  }

  const { data, error } = await supabaseAdmin.from(TABLE).insert([value]).select().single();

  if (error) return res.status(500).json({ error: error.message });
  res.status(201).json(data);
}

async function updateLead(req, res) {
  const { error: valError, value } = validate(leadSchema, req.body);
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

  if (error) return res.status(404).json({ error: 'Lead não encontrado' });
  res.json(data);
}

async function deleteLead(req, res) {
  const { error } = await supabaseAdmin.from(TABLE).delete().eq('id', req.params.id);

  if (error) return res.status(404).json({ error: 'Lead não encontrado' });
  res.status(204).send();
}

/**
 * Atualiza apenas o estágio e score do lead (funil de prospecção).
 * Estágios: new -> contacted -> qualified -> proposal -> won/lost
 */
async function updateLeadStage(req, res) {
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

  const { data, error } = await supabaseAdmin
    .from(TABLE)
    .update(changes)
    .eq('id', req.params.id)
    .select()
    .single();

  if (error) return res.status(404).json({ error: 'Lead não encontrado' });
  res.json(data);
}

module.exports = {
  listLeads,
  getLead,
  createLead,
  updateLead,
  deleteLead,
  updateLeadStage,
};
