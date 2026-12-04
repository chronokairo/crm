const express = require('express');
const router = express.Router();
const {
  listLeads,
  getLead,
  createLead,
  updateLead,
  deleteLead,
  updateLeadStage,
} = require('./controller');

/**
 * Rotas de Prospecção — gerenciamento de leads.
 * Endpoints: GET/POST /leads, GET/PUT/DELETE /leads/:id, PATCH /leads/:id/stage
 */

router.get('/', listLeads);
router.post('/', createLead);
router.get('/:id', getLead);
router.put('/:id', updateLead);
router.delete('/:id', deleteLead);
router.patch('/:id/stage', updateLeadStage);

module.exports = router;
