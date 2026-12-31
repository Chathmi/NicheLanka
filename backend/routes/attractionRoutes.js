const express = require('express');
const { listAttractions, getFilterOptions } = require('../controllers/attractionController');
const {
  getAttraction,
  getAttractionForEdit,
  createAttraction,
  updateAttraction,
  deleteAttraction,
} = require('../controllers/attractionManageController');
const requireRole = require('../middleware/requireRole');

const router = express.Router();

// TEMPORARY: lets you test create/edit before real login exists. Remove when auth is merged.
if (process.env.DEV_FAKE_AUTH === 'true') {
  router.use(require('../middleware/devAuth'));
}

router.get('/', listAttractions);
// Literal routes must stay ABOVE '/:id'
router.get('/filters', getFilterOptions);
router.get('/:id', getAttraction);

// Content management
router.get('/:id/edit', requireRole('admin', 'contributor'), getAttractionForEdit);
router.post('/', requireRole('admin', 'contributor'), createAttraction);
router.put('/:id', requireRole('admin', 'contributor'), updateAttraction);
router.delete('/:id', requireRole('admin'), deleteAttraction);

module.exports = router;
