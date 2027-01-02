const router = require('express').Router();
const { createInquiry } = require('../controllers/inquiryController');

router.post('/', createInquiry);

module.exports = router;
