const express = require('express');
const { listAttractions, getFilterOptions } = require('../controllers/attractionController');
const {
  getAttraction,
  getAttractionForEdit,
  createAttraction,
  updateAttraction,
  deleteAttraction,
  listPendingAttractions,
  setAttractionStatus,
} = require('../controllers/attractionManageController');
const { requireAuth } = require('../middleware/auth');
const requireRole = require('../middleware/requireRole');

const router = express.Router();

router.get('/', listAttractions);
// Literal routes must stay ABOVE '/:id'
router.get('/filters', getFilterOptions);
router.get('/pending', requireAuth, requireRole('admin'), listPendingAttractions);
router.get('/:id', getAttraction);

// Content management
router.get('/:id/edit', requireAuth, requireRole('admin', 'contributor'), getAttractionForEdit);
router.post('/', requireAuth, requireRole('admin', 'contributor'), createAttraction);
router.put('/:id', requireAuth, requireRole('admin', 'contributor'), updateAttraction);
router.patch('/:id/status', requireAuth, requireRole('admin'), setAttractionStatus);
router.delete('/:id', requireAuth, requireRole('admin'), deleteAttraction);

module.exports = router;
