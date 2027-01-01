const path = require('path');

const UPLOAD_DIR = process.env.UPLOAD_DIR || path.join(__dirname, '..', 'uploads');
// only file names produced by our upload route are accepted
const UPLOADED_URL = /^\/uploads\/[0-9a-f-]{36}\.(jpg|png|webp)$/;

module.exports = { UPLOAD_DIR, UPLOADED_URL, isUploadedUrl: (url) => UPLOADED_URL.test(url) };
