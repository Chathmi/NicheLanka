// Image upload tests. Run: npm test  (no database needed)
process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test-secret-for-upload-tests';
const fs = require('fs');
const os = require('os');
const path = require('path');
process.env.UPLOAD_DIR = fs.mkdtempSync(path.join(os.tmpdir(), 'nl-uploads-'));

const test = require('node:test');
const assert = require('node:assert');
const express = require('express');
const jwt = require('jsonwebtoken');
const fake = require('./helpers/fakeModels');
fake.install();

const app = express();
app.use('/api/uploads', require('../routes/uploads'));

let server, base, token;
test.before(async () => {
  await new Promise((r) => (server = app.listen(0, r)));
  base = `http://127.0.0.1:${server.address().port}/api/uploads`;
  const user = await fake.FakeUser.create({ name: 'C', email: 'c@x.lk', role: 'contributor' });
  token = jwt.sign({ sub: String(user._id) }, process.env.JWT_SECRET);
});
test.after(() => {
  server.close();
  fs.rmSync(process.env.UPLOAD_DIR, { recursive: true, force: true });
});

const png = Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), Buffer.alloc(16)]);
const send = (body, auth = true) =>
  fetch(base, { method: 'POST', headers: { 'Content-Type': 'image/png', ...(auth && { Authorization: `Bearer ${token}` }) }, body });

test('a logged-in user can upload an image', async () => {
  const res = await send(png);
  assert.equal(res.status, 201);
  const { url } = (await res.json()).data;
  assert.ok(fs.existsSync(path.join(process.env.UPLOAD_DIR, path.basename(url))));
});

test('visitors, fake images and large files are rejected', async () => {
  assert.equal((await send(png, false)).status, 401);
  assert.equal((await send(Buffer.from('<script>alert(1)</script>'))).status, 400);
  assert.equal((await send(Buffer.concat([png, Buffer.alloc(5 * 1024 * 1024)]))).status, 413);
});
