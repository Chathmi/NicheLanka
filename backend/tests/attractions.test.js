// Attraction permission, approval and publishing tests. Run: npm test  (no database needed)
process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test-secret-for-attraction-tests';

const test = require('node:test');
const assert = require('node:assert');
const express = require('express');
const jwt = require('jsonwebtoken');
const fake = require('./helpers/fakeModels');
fake.install();

const Attraction = require('../models/Attraction');
const { syncContributionAttraction } = require('../utils/publishContribution');

// keep attractions in memory; the real schema validation still runs
const store = new Map();
Attraction.prototype.save = async function () {
  await this.validate();
  store.set(String(this._id), this);
  return this;
};
const query = (value) => {
  const q = {
    select: () => q,
    sort: () => q,
    lean: () => q,
    then: (ok, bad) => Promise.resolve(value).then(ok, bad),
  };
  return q;
};
const matches = (doc, filter) => Object.entries(filter).every(([k, v]) => String(doc[k]) === String(v));
Attraction.findById = (id) => query(store.get(String(id)) || null);
Attraction.findOne = (f) => query([...store.values()].find((d) => matches(d, f)) || null);
Attraction.find = (f) => query([...store.values()].filter((d) => matches(d, f)));

const app = express();
app.use(express.json());
app.use('/api/attractions', require('../routes/attractionRoutes'));

let server, base;
test.before(async () => {
  await new Promise((r) => (server = app.listen(0, r)));
  base = `http://127.0.0.1:${server.address().port}/api/attractions`;
});
test.after(() => server.close());
test.beforeEach(() => {
  fake.reset();
  store.clear();
});

const login = async (role) => {
  const user = await fake.FakeUser.create({ name: role, email: `${role}${fake.users.length}@x.lk`, role });
  return jwt.sign({ sub: String(user._id) }, process.env.JWT_SECRET);
};
const call = async (method, path, token, body) => {
  const res = await fetch(base + path, {
    method,
    headers: { 'Content-Type': 'application/json', ...(token && { Authorization: `Bearer ${token}` }) },
    body: body && JSON.stringify(body),
  });
  return { status: res.status, data: (await res.json()).data };
};
const valid = { name: 'Test Falls', description: 'A quiet waterfall for testing only.', town: 'Neluwa', category: 'Nature' };
const create = async (token, extra) => (await call('POST', '', token, { ...valid, ...extra })).data.attraction;

test('only admins and contributors can create', async () => {
  assert.equal((await call('POST', '', null, valid)).status, 401);
  assert.equal((await call('POST', '', await login('tourist'), valid)).status, 403);
});

test('a client cannot set status on create', async () => {
  const a = await create(await login('contributor'), { status: 'approved' });
  assert.equal(a.status, 'pending');
  assert.equal((await call('GET', `/${a._id}`)).status, 404);
});

test('missing required details are rejected', async () => {
  assert.equal((await call('POST', '', await login('admin'), {})).status, 400);
});

test('a contributor cannot edit another contributor\'s attraction', async () => {
  const a = await create(await login('contributor'));
  const res = await call('PUT', `/${a._id}`, await login('contributor'), { town: 'Galle' });
  assert.equal(res.status, 403);
});

test('only an admin can list and approve pending attractions, and it is audited', async () => {
  const contributor = await login('contributor');
  const admin = await login('admin');
  const a = await create(contributor);
  assert.equal((await call('GET', '/pending', contributor)).status, 403);
  assert.equal((await call('GET', '/pending', admin)).data.items.length, 1);
  assert.equal((await call('PATCH', `/${a._id}/status`, contributor, { status: 'approved' })).status, 403);
  assert.equal((await call('PATCH', `/${a._id}/status`, admin, { status: 'approved' })).status, 200);
  assert.equal((await call('GET', `/${a._id}`)).status, 200);
  assert.equal(fake.audit.length, 1);
});

test('an approved contribution is published once and hidden when rejected', async () => {
  const contribution = { _id: 'aaaaaaaaaaaaaaaaaaaaaaaa', type: 'attraction', user: 'bbbbbbbbbbbbbbbbbbbbbbbb', payload: valid };
  await syncContributionAttraction(contribution, 'approved');
  await syncContributionAttraction(contribution, 'approved');
  assert.equal(store.size, 1);
  assert.equal([...store.values()][0].status, 'approved');
  await syncContributionAttraction(contribution, 'rejected');
  assert.equal([...store.values()][0].status, 'rejected');
});

test('service contributions are not published', async () => {
  await syncContributionAttraction({ type: 'service', payload: valid }, 'approved');
  assert.equal(store.size, 0);
});
