const Joi = require('joi');

/**
 * Esquemas de validação (Joi) para as três entidades do CRM.
 * Cada esquema valida apenas os campos relevantes ao seu módulo.
 */

// ---------- Prospecção: Lead ----------
const leadSchema = Joi.object({
  name: Joi.string().min(2).max(100).required().messages({
    'string.empty': 'Nome do lead é obrigatório',
    'any.required': 'Nome do lead é obrigatório',
  }),
  email: Joi.string().email().required().messages({
    'string.email': 'E-mail inválido',
    'any.required': 'E-mail é obrigatório',
  }),
  phone: Joi.string().optional(),
  company: Joi.string().max(100).optional(),
  source: Joi.string().valid('indication', 'outbound', 'inbound', 'event').required(),
  stage: Joi.string()
    .valid('new', 'contacted', 'qualified', 'proposal', 'lost', 'won')
    .default('new'),
  score: Joi.number().integer().min(0).max(100).default(0),
  estimatedValue: Joi.number().min(0).default(0),
  owner: Joi.string().optional(), // vendedor responsável
  notes: Joi.string().max(1000).optional(),
});

// ---------- Reuniões de venda: Meeting ----------
const meetingSchema = Joi.object({
  leadId: Joi.string().required().messages({
    'any.required': 'ID do lead é obrigatório',
  }),
  title: Joi.string().min(3).max(150).required(),
  scheduledAt: Joi.date().iso().required(),
  durationMinutes: Joi.number().integer().min(15).max(480).default(60),
  attendees: Joi.array().items(Joi.string()).default([]),
  agenda: Joi.string().max(2000).optional(),
  outcome: Joi.string()
    .valid('scheduled', 'held', 'rescheduled', 'cancelled', 'no-show')
    .default('scheduled'),
  notes: Joi.string().max(3000).optional(),
  nextFollowUpAt: Joi.date().iso().optional(),
  owner: Joi.string().optional(),
});

// ---------- Fechamento de contratos: Contract ----------
const contractSchema = Joi.object({
  leadId: Joi.string().required().messages({
    'any.required': 'ID do lead é obrigatório',
  }),
  meetingId: Joi.string().optional(), // reunião que gerou a proposta
  title: Joi.string().min(3).max(150).required(),
  value: Joi.number().min(0).required(),
  template: Joi.string().valid('standard', 'enterprise', 'partner').default('standard'),
  status: Joi.string()
    .valid('draft', 'sent', 'signed', 'cancelled', 'expired')
    .default('draft'),
  signedAt: Joi.date().iso().optional(),
  expiresAt: Joi.date().iso().optional(),
  commission: Joi.number().min(0).default(0),
  owner: Joi.string().optional(),
});

function validate(schema, data) {
  return schema.validate(data, { abortEarly: false, stripUnknown: true });
}

module.exports = {
  leadSchema,
  meetingSchema,
  contractSchema,
  validate,
};
