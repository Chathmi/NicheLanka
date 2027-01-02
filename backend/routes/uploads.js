const crypto = require('crypto');
const fs = require('fs/promises');
const path = require('path');
const express = require('express');
const cloudinary = require('cloudinary').v2;
const { requireAuth } = require('../middleware/auth');
const { UPLOAD_DIR } = require('../utils/uploadPaths');

cloudinary.config({ secure: true });

const router = express.Router();
const MAX_SIZE = '5mb';

const fail = (res, status, code, message) =>
  res.status(status).json({ success: false, error: { code, message } });

// Check the file's first bytes; the name and Content-Type from the browser can't be trusted.
function detectExtension(buf) {
  if (buf.length < 12) return null;
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return 'jpg';
  if (buf.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return 'png';
  if (buf.toString('ascii', 0, 4) === 'RIFF' && buf.toString('ascii', 8, 12) === 'WEBP') return 'webp';
  return null;
}

function uploadToCloudinary(buffer) {
  return new Promise(function (resolve, reject) {
    const stream = cloudinary.uploader.upload_stream(
      { folder: 'nichelanka', resource_type: 'image' },
      function (error, result) {
        if (error) {
          reject(error);
          return;
        }
        resolve(result.secure_url);
      }
    );
    stream.end(buffer);
  });
}

async function saveImage(buffer, ext) {
  if (process.env.CLOUDINARY_URL) {
    return uploadToCloudinary(buffer);
  }
  const name = `${crypto.randomUUID()}.${ext}`;
  await fs.mkdir(UPLOAD_DIR, { recursive: true });
  await fs.writeFile(path.join(UPLOAD_DIR, name), buffer);
  return `/uploads/${name}`;
}

const readImage = express.raw({ type: ['image/jpeg', 'image/png', 'image/webp'], limit: MAX_SIZE });

// POST /api/uploads   (logged in)  body: the image file itself
router.post('/', requireAuth, (req, res) => {
  readImage(req, res, async (error) => {
    if (error) {
      if (error.type === 'entity.too.large') return fail(res, 413, 'FILE_TOO_LARGE', 'Each image must be 5 MB or smaller.');
      return fail(res, 400, 'BAD_REQUEST', 'The image could not be read.');
    }
    const ext = Buffer.isBuffer(req.body) ? detectExtension(req.body) : null;
    if (!ext) return fail(res, 400, 'VALIDATION_ERROR', 'Choose a JPG, PNG or WebP image.');
    try {
      const url = await saveImage(req.body, ext);
      res.status(201);
      res.json({ success: true, data: { url: url } });
    } catch (e) {
      console.error('upload error:', e.message);
      fail(res, 500, 'SERVER_ERROR', 'Could not save the image.');
    }
  });
});

module.exports = router;
