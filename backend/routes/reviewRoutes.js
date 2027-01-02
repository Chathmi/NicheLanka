const express = require('express');
const { requireAuth } = require('../middleware/auth');
const c = require('../controllers/reviewController');

const router = express.Router();

router.get('/', c.listReviews); // public
router.get('/my', requireAuth, c.listMyReviews); // keep above any '/:id' GET
router.post('/', requireAuth, c.createReview);
router.put('/:id', requireAuth, c.updateReview);
router.delete('/:id', requireAuth, c.deleteReview);

module.exports = router;
