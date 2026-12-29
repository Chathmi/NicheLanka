const express = require('express');
const { requireAuth } = require('../middleware/auth');
const {
  createContribution,
  listMyContributions,
  getMyContributionById,
  updateMyContribution,
  deleteMyContribution,
} = require('../controllers/contributionController');

const router = express.Router();

router.post('/', requireAuth, createContribution);
router.get('/my', requireAuth, listMyContributions);
router.get('/:id', requireAuth, getMyContributionById);
router.put('/:id', requireAuth, updateMyContribution);
router.delete('/:id', requireAuth, deleteMyContribution);

module.exports = router;
