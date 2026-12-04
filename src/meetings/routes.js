const express = require('express');
const router = express.Router();
const {
  listMeetings,
  getMeeting,
  createMeeting,
  updateMeeting,
  deleteMeeting,
  closeMeeting,
  pendingFollowUps,
} = require('./controller');

/**
 * Rotas de Reuniões de Venda.
 * Endpoints: GET/POST /meetings, GET/PUT/DELETE /meetings/:id,
 *            PATCH /meetings/:id/close, GET /meetings/follow-ups/pending
 */

router.get('/', listMeetings);
router.post('/', createMeeting);
router.get('/:id', getMeeting);
router.put('/:id', updateMeeting);
router.delete('/:id', deleteMeeting);
router.patch('/:id/close', closeMeeting);
router.get('/follow-ups/pending', pendingFollowUps);

module.exports = router;
