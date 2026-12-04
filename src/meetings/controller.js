const { supabaseAdmin } = require('../shared/supabase');
const { meetingSchema, validate } = require('../shared/models');

const TABLE = 'meetings';

/**
 * Controlador de Reuniões de Venda (Supabase).
 * Gerencia agendamento, pauta, ata e follow-up de reuniões comerciais.
 * Foco exclusivo: reuniões de venda com leads/prospects.
 */

async function listMeetings(req, res) {
  const { leadId, outcome, owner, from, to } = req.query;

  let query = supabaseAdmin.from(TABLE).select('*', { count: 'exact' });

  if (leadId) query = query.eq('lead_id', leadId);
  if (outcome) query = query.eq('outcome', outcome);
  if (owner) query = query.eq('owner', owner);

  if (from) query = query.gte('scheduled_at', from);
  if (to) query = query.lte('scheduled_at', to);

  query = query.order('scheduled_at', { ascending: true });

  const { data, error, count } = await query;

  if (error) return res.status(500).json({ error: error.message });

  res.json({ total: count || 0, meetings: data || [] });
}

async function getMeeting(req, res) {
  const { data, error } = await supabaseAdmin
    .from(TABLE)
    .select('*')
    .eq('id', req.params.id)
    .single();

  if (error) return res.status(404).json({ error: 'Reunião não encontrada' });
  res.json(data);
}

async function createMeeting(req, res) {
  const { error: valError, value } = validate(meetingSchema, req.body);
  if (valError) {
    const details = valError.details.map((d) => d.message);
    return res.status(400).json({ error: 'Dados inválidos', details });
  }

  const { data, error } = await supabaseAdmin.from(TABLE).insert([value]).select().single();

  if (error) return res.status(500).json({ error: error.message });
  res.status(201).json(data);
}

async function updateMeeting(req, res) {
  const { error: valError, value } = validate(meetingSchema, req.body);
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

  if (error) return res.status(404).json({ error: 'Reunião não encontrada' });
  res.json(data);
}

async function deleteMeeting(req, res) {
  const { error } = await supabaseAdmin.from(TABLE).delete().eq('id', req.params.id);

  if (error) return res.status(404).json({ error: 'Reunião não encontrada' });
  res.status(204).send();
}

/**
 * Registra o resultado da reunião e define o próximo follow-up.
 * Resultados: scheduled, held, rescheduled, cancelled, no-show
 */
async function closeMeeting(req, res) {
  const { outcome, notes, nextFollowUpAt } = req.body;
  const validOutcomes = ['scheduled', 'held', 'rescheduled', 'cancelled', 'no-show'];

  if (outcome && !validOutcomes.includes(outcome)) {
    return res.status(400).json({ error: `Resultado inválido. Use: ${validOutcomes.join(', ')}` });
  }

  const changes = {};
  if (outcome) changes.outcome = outcome;
  if (notes !== undefined) changes.notes = notes;
  if (nextFollowUpAt !== undefined) changes.next_follow_up_at = nextFollowUpAt;

  const { data, error } = await supabaseAdmin
    .from(TABLE)
    .update(changes)
    .eq('id', req.params.id)
    .select()
    .single();

  if (error) return res.status(404).json({ error: 'Reunião não encontrada' });
  res.json(data);
}

/**
 * Lista reuniões com follow-up pendente (sem próxima data ou data já passou).
 */
async function pendingFollowUps(req, res) {
  const now = new Date().toISOString();

  const { data, error } = await supabaseAdmin
    .from(TABLE)
    .select('*')
    .or(`next_follow_up_at.is.null,next_follow_up_at.lte.${now}`)
    .eq('outcome', 'held')
    .order('scheduled_at', { ascending: true });

  if (error) return res.status(500).json({ error: error.message });

  res.json({ total: (data || []).length, meetings: data || [] });
}

module.exports = {
  listMeetings,
  getMeeting,
  createMeeting,
  updateMeeting,
  deleteMeeting,
  closeMeeting,
  pendingFollowUps,
};
