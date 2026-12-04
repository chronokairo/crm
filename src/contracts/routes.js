const express = require('express');
const router = express.Router();
const {
  listContracts,
  getContract,
  createContract,
  updateContract,
  deleteContract,
  updateContractStatus,
  closingSummary,
} = require('./controller');

/**
 * Rotas de Fechamento de Contratos.
 * Endpoints: GET/POST /contracts, GET/PUT/DELETE /contracts/:id,
 *            PATCH /contracts/:id/status, GET /contracts/summary/closing
 */

router.get('/', listContracts);
router.post('/', createContract);
router.get('/:id', getContract);
router.put('/:id', updateContract);
router.delete('/:id', deleteContract);
router.patch('/:id/status', updateContractStatus);
router.get('/summary/closing', closingSummary);

module.exports = router;
