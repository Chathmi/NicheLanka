const express = require('express');
const { requireAuth } = require('../middleware/auth');
const c = require('../controllers/favoriteController');

const router = express.Router();

router.use(requireAuth); // every favorites route needs a logged-in user
router.get('/', c.listFavorites);
router.get('/ids', c.listFavoriteIds);
router.post('/', c.addFavorite);
router.delete('/:attractionId', c.removeFavorite);

module.exports = router;
