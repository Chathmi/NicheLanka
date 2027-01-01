const test = require('node:test');
const assert = require('node:assert/strict');
const Contribution = require('../models/Contribution');
const { listApprovedServices } = require('../controllers/contributionController');

test('public services list asks only for approved services and hides private fields', async () => {
  let filter;
  Contribution.find = (q) => {
    filter = q;
    return {
      sort: async () => [{ _id: 'a1', user: 'secret', moderatorNote: 'private', payload: { name: 'Boat Tour' } }],
    };
  };
  let body;
  const res = { status() { return this; }, json(b) { body = b; } };
  await listApprovedServices({}, res, assert.fail);

  assert.deepEqual(filter, { type: 'service', status: 'approved' });
  assert.equal(body.data.services[0].name, 'Boat Tour');
  assert.equal('user' in body.data.services[0], false);
  assert.equal('moderatorNote' in body.data.services[0], false);
});
