const test = require('node:test');
const assert = require('node:assert/strict');
const Inquiry = require('../models/Inquiry');
const { createInquiry } = require('../controllers/inquiryController');

const call = async (body) => {
  const out = {};
  const res = { status(s) { out.status = s; return this; }, json(b) { out.body = b; return this; } };
  await createInquiry({ body }, res);
  return out;
};
const valid = { name: 'Nimal', email: 'nimal@example.com', subject: 'Boat tour', message: 'Is it open?' };

test('a visitor can send an inquiry but cannot set its status', async () => {
  let saved;
  Inquiry.create = async (d) => { saved = d; return { _id: 'x1' }; };
  const out = await call({ ...valid, status: 'closed', adminReply: 'hi' });
  assert.equal(out.status, 201);
  assert.equal('status' in saved, false);
  assert.equal('adminReply' in saved, false);
});

test('missing or invalid fields are rejected', async () => {
  assert.equal((await call({ ...valid, message: ' ' })).status, 400);
  assert.equal((await call({ ...valid, email: 'nope' })).status, 400);
});
