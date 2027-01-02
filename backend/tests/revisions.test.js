const test = require('node:test');
const assert = require('node:assert/strict');
const { install } = require('./helpers/fakeModels');
install();
const Contribution = require('../models/Contribution');
const { submitRevision } = require('../controllers/contributionController');
const { reviewRevision } = require('../controllers/adminContributionsController');

const id = '000000000000000000000001';
const payload = { name: 'Boat Tour', town: 'Koggala', category: 'Community Experience', description: 'A guided boat ride on the lagoon.', contactPhone: '0771234567' };
const doc = { _id: id, user: 'u1', type: 'service', status: 'approved', payload: { name: 'Old name' }, save: async () => {} };
Contribution.findById = async () => doc;

async function call(handler, req) {
  const out = { code: 200 };
  const res = { status(c) { out.code = c; return this; }, json(b) { out.body = b; } };
  await handler(req, res, (e) => assert.fail(e));
  return out;
}

test('a change to approved content stays hidden until an admin accepts it', async () => {
  const other = await call(submitRevision, { params: { id }, user: { id: 'u2' }, body: { payload } });
  assert.equal(other.code, 403);

  await call(submitRevision, { params: { id }, user: { id: 'u1' }, body: { payload } });
  assert.equal(doc.payload.name, 'Old name');
  assert.equal(doc.revision.status, 'pending');

  await call(reviewRevision, { params: { id }, user: { id: 'admin' }, body: { decision: 'approve' }, headers: {} });
  assert.equal(doc.payload.name, 'Boat Tour');
  assert.equal(doc.revision, null);
});
