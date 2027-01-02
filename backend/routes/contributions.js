const express = require('express');
const { requireAuth } = require('../middleware/auth');
const {
  listApprovedServices,
  submitRevision,
  createContribution,
  getMyContributionSummary,
  listMyContributions,
  getMyContributionById,
  updateMyContribution,
  submitContributionDraft,
  deleteMyContribution,
} = require('../controllers/contributionController');

const router = express.Router();

router.get('/services', listApprovedServices); // public, must stay above the id routes
router.post('/', requireAuth, createContribution);
router.get('/my/summary', requireAuth, getMyContributionSummary);
router.get('/my', requireAuth, listMyContributions);
router.get('/:id', requireAuth, getMyContributionById);
router.put('/:id', requireAuth, updateMyContribution);
router.patch('/:id/submit', requireAuth, submitContributionDraft);
router.put('/:id/revision', requireAuth, submitRevision);
router.delete('/:id', requireAuth, deleteMyContribution);

module.exports = router;
