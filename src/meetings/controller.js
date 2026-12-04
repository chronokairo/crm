const db = require('../shared/database');
const { meetingSchema, validate } = require('../shared/models');

/**
 * Controlador de Reuniões de Venda.
 * Gerencia agendamento, pauta, ata e follow-up de reuniões comerciais.
 * Foco exclusivo: reuniões de venda com leads/prospects.
 */

function listMeetings(req, res) {
  const { leadId, outcome, owner, from, to } = req.query;
  let meetings = db.collection('meetings');

  if (leadId) meetings = meetings.filter((m) => m.leadId === leadId);
  if (outcome) meetings = meetings.filter((m) => m.outcome === outcome);
  if (owner) meetings = meetings.filter((m) => m.owner === owner);

  if (from) {
    const fromDate = new Date(from);
    meetings = meetings.filter((m) => new Date(m.scheduledAt) >= fromDate);
  }
  if (to) {
    const toDate = new Date(to);
    meetings = meetings.filter((m) => new Date(m.scheduledAt) <= toDate);
  }

  meetings.sort((a, b) => new Date(a.scheduledAt) - new Date(b.scheduledAt));
  res.json({ total: meetings.length, meetings });
}

function getMeeting(req, res) {
  const meeting = db.findById('meetings', req.params.id);
  if (!meeting) return res.status(404).json({ error: 'Reunião não encontrada' });
  res.json(meeting);
}

function createMeeting(req, res) {
  const { error, value } = validate(meetingSchema, req.body);
  if (error) {
    const details = error.details.map((d) => d.message);
    return res.status(400).json({ error: 'Dados inválidos', details });
  }

  const meeting = db.insert('meetings', value);
  res.status(201).json(meeting);
}

function updateMeeting(req, res) {
  const { error, value } = validate(meetingSchema, req.body);
  if (error) {
    const details = error.details.map((d) => d.message);
    return res.status(400).json({ error: 'Dados inválidos', details });
  }

  const meeting = db.update('meetings', req.params.id, value);
  if (!meeting) return res.status(404).json({ error: 'Reunião não encontrada' });
  res.json(meeting);
}

function deleteMeeting(req, res) {
  const removed = db.remove('meetings', req.params.id);
  if (!removed) return res.status(404).json({ error: 'Reunião não encontrada' });
  res.status(204).send();
}

/**
 * Registra o resultado da reunião e define o próximo follow-up.
 * Resultados: scheduled, held, rescheduled, cancelled, no-show
 */
function closeMeeting(req, res) {
  const { outcome, notes, nextFollowUpAt } = req.body;
  const validOutcomes = ['scheduled', 'held', 'rescheduled', 'cancelled', 'no-show'];

  if (outcome && !validOutcomes.includes(outcome)) {
    return res.status(400).json({ error: `Resultado inválido. Use: ${validOutcomes.join(', ')}` });
  }

  const changes = {};
  if (outcome) changes.outcome = outcome;
  if (notes !== undefined) changes.notes = notes;
  if (nextFollowUpAt !== undefined) changes.nextFollowUpAt = nextFollowUpAt;

  const meeting = db.update('meetings', req.params.id, changes);
  if (!meeting) return res.status(404).json({ error: 'Reunião não encontrada' });
  res.json(meeting);
}

/**
 * Lista reuniões com follow-up pendente (próximo agendamento não preenchido
 * ou data de follow-up já passou).
 */
function pendingFollowUps(req, res) {
  const now = new Date();
  const meetings = db.collection('meetings').filter(
    (m) =>
      !m.nextFollowUpAt ||
      (m.outcome === 'held' && new Date(m.nextFollowUpAt) <= now)
  );
  res.json({ total: meetings.length, meetings });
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
