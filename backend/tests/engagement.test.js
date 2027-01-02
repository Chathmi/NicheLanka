// Reviews, ratings and favorites: authentication, ownership rules, duplicates, validation.
// Run with `npm test` (no database needed).
process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test-secret-for-engagement-tests';

const test = require('node:test');
const assert = require('node:assert');
const express = require('express');
const jwt = require('jsonwebtoken');
const fake = require('./helpers/fakeModels');
const eng = require('./helpers/fakeEngagementModels');
fake.install();
eng.install();

const app = express();
app.use(express.json());
app.use('/api/reviews', require('../routes/reviewRoutes'));
app.use('/api/favorites', require('../routes/favoriteRoutes'));

let server, base;
test.before(async () => { await new Promise((r) => (server = app.listen(0, r))); base = `http://127.0.0.1:${server.address().port}`; });
test.after(() => server.close());
test.beforeEach(() => { fake.reset(); eng.reset(); });

const call = async (method, path, { token, body } = {}) => {
  const res = await fetch(base + path, {
    method,
    headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  return { status: res.status, json: await res.json() };
};
const tokenFor = (u, opts = {}) => jwt.sign({ sub: u._id.toString() }, process.env.JWT_SECRET, { expiresIn: '1h', ...opts });
const makeUser = (role = 'tourist', name) => fake.FakeUser.create({ name: name || `User ${fake.users.length + 1}`, email: `u${fake.users.length + 1}@example.com`, passwordHash: 'x', role });
const makeAttraction = (status = 'approved') => eng.Attraction.create({ name: 'Hidden Falls', status });
const ID = 'a'.repeat(24);

// ------------------------------------------------------------------ authentication
test('protected endpoints need a valid login', async () => {
  const u = await makeUser();
  for (const [m, p] of [['POST', '/api/reviews'], ['PUT', `/api/reviews/${ID}`], ['DELETE', `/api/reviews/${ID}`], ['GET', '/api/reviews/my'],
    ['GET', '/api/favorites'], ['GET', '/api/favorites/ids'], ['POST', '/api/favorites'], ['DELETE', `/api/favorites/${ID}`]]) {
    assert.equal((await call(m, p)).status, 401, `${m} ${p}`);
    assert.equal((await call(m, p, { token: 'garbage' })).status, 401);
    assert.equal((await call(m, p, { token: tokenFor(u, { expiresIn: -5 }) })).status, 401);
  }
  assert.equal((await call('GET', '/api/reviews?attraction=' + ID)).status, 200); // reading reviews is public
});

// ------------------------------------------------------------------ validation
test('reviews: ids, ratings and text are validated', async () => {
  const t = tokenFor(await makeUser());
  const a = await makeAttraction();
  const post = (body) => call('POST', '/api/reviews', { token: t, body });
  assert.equal((await call('GET', '/api/reviews')).status, 400);
  assert.equal((await call('GET', '/api/reviews?attraction[$ne]=x')).status, 400);
  assert.equal((await post({ rating: 5 })).status, 400);
  assert.equal((await post({ attractionId: 'nope', rating: 5 })).status, 400);
  for (const rating of [0, 6, 3.5, -1, 'abc', null, undefined, {}, [5]]) assert.equal((await post({ attractionId: a._id.toString(), rating })).status, 400, JSON.stringify(rating));
  for (const text of ['x'.repeat(1001), { $gt: '' }, 123]) assert.equal((await post({ attractionId: a._id.toString(), rating: 4, text })).status, 400);
  assert.equal((await call('PUT', `/api/reviews/${ID}`, { token: t, body: {} })).status, 400);
  assert.equal((await call('PUT', '/api/reviews/not-an-id', { token: t, body: { rating: 4 } })).status, 400);
});

// ------------------------------------------------------------------ reviews
test('reviews: create once per user per attraction and keep the attraction rating in sync', async () => {
  const [u1, u2] = [await makeUser('tourist', 'Nimal'), await makeUser('tourist', 'Kamala')];
  const a = await makeAttraction();
  const aid = a._id.toString();

  const r1 = await call('POST', '/api/reviews', { token: tokenFor(u1), body: { attractionId: aid, rating: 5, text: '  Lovely  ', userName: 'spoofed', user: ID } });
  assert.equal(r1.status, 201);
  assert.equal(r1.json.data.review.userName, 'Nimal');           // name comes from the account, not the body
  assert.equal(r1.json.data.review.text, 'Lovely');
  assert.equal(String(r1.json.data.review.user), u1._id.toString());

  const dup = await call('POST', '/api/reviews', { token: tokenFor(u1), body: { attractionId: aid, rating: 1 } });
  assert.equal(dup.status, 409);
  assert.equal(dup.json.error.code, 'DUPLICATE_REVIEW');

  await call('POST', '/api/reviews', { token: tokenFor(u2), body: { attractionId: aid, rating: 4 } });
  assert.equal(a.averageRating, 4.5);
  assert.equal(a.ratingCount, 2);

  const list = await call('GET', `/api/reviews?attraction=${aid}&sort=lowest`);
  assert.equal(list.json.data.items[0].rating, 4);
  assert.deepEqual(list.json.data.summary, { average: 4.5, count: 2, distribution: { 1: 0, 2: 0, 3: 0, 4: 1, 5: 1 } });
});

test('reviews: only approved attractions can be reviewed', async () => {
  const t = tokenFor(await makeUser());
  const pending = await makeAttraction('pending');
  assert.equal((await call('POST', '/api/reviews', { token: t, body: { attractionId: pending._id.toString(), rating: 5 } })).status, 404);
  assert.equal((await call('POST', '/api/reviews', { token: t, body: { attractionId: ID, rating: 5 } })).status, 404);
});

test('reviews: only the owner can edit; owner or admin can delete', async () => {
  const [owner, other, admin] = [await makeUser('tourist'), await makeUser('tourist'), await makeUser('admin')];
  const a = await makeAttraction();
  const created = await call('POST', '/api/reviews', { token: tokenFor(owner), body: { attractionId: a._id.toString(), rating: 2, text: 'meh' } });
  const id = created.json.data.review._id;

  assert.equal((await call('PUT', `/api/reviews/${id}`, { token: tokenFor(other), body: { rating: 1 } })).status, 403);
  assert.equal((await call('PUT', `/api/reviews/${id}`, { token: tokenFor(admin), body: { text: 'edited by admin' } })).status, 403); // admins moderate by deleting, not rewriting
  assert.equal((await call('DELETE', `/api/reviews/${id}`, { token: tokenFor(other) })).status, 403);
  assert.equal(eng.store.reviews[0].rating, 2);

  const upd = await call('PUT', `/api/reviews/${id}`, { token: tokenFor(owner), body: { rating: 5, text: 'actually great', user: ID } });
  assert.equal(upd.status, 200);
  assert.equal(upd.json.data.review.edited, true);
  assert.equal(String(eng.store.reviews[0].user), owner._id.toString()); // ownership cannot be reassigned
  assert.equal(a.averageRating, 5);

  assert.equal((await call('DELETE', `/api/reviews/${id}`, { token: tokenFor(admin) })).status, 200);
  assert.equal(eng.store.reviews.length, 0);
  assert.equal(a.ratingCount, 0);
  assert.equal(a.averageRating, 0);
  assert.equal((await call('DELETE', `/api/reviews/${id}`, { token: tokenFor(owner) })).status, 404);
});

test('reviews: "my reviews" only returns the caller\'s own', async () => {
  const [u1, u2] = [await makeUser(), await makeUser()];
  const a = await makeAttraction();
  await call('POST', '/api/reviews', { token: tokenFor(u1), body: { attractionId: a._id.toString(), rating: 3 } });
  await call('POST', '/api/reviews', { token: tokenFor(u2), body: { attractionId: a._id.toString(), rating: 4 } });
  const mine = await call('GET', `/api/reviews/my?attraction=${a._id}`, { token: tokenFor(u1) });
  assert.equal(mine.json.data.items.length, 1);
  assert.equal(mine.json.data.items[0].rating, 3);
});

// ------------------------------------------------------------------ favorites
test('favorites: add, no duplicates, list only mine, remove', async () => {
  const [u1, u2] = [await makeUser(), await makeUser()];
  const a = await makeAttraction();
  const aid = a._id.toString();
  const add = (u, id = aid) => call('POST', '/api/favorites', { token: tokenFor(u), body: { attractionId: id } });

  assert.equal((await add(u1)).status, 201);
  const dup = await add(u1);
  assert.equal(dup.status, 409);
  assert.equal(dup.json.error.code, 'ALREADY_FAVORITED');
  assert.equal(eng.store.favorites.length, 1);

  assert.equal((await add(u2)).status, 201); // another user can save the same place
  assert.deepEqual((await call('GET', '/api/favorites/ids', { token: tokenFor(u1) })).json.data.attractionIds, [aid]);
  const list = await call('GET', '/api/favorites', { token: tokenFor(u1) });
  assert.equal(list.json.data.items.length, 1);
  assert.equal(list.json.data.items[0].name, 'Hidden Falls');

  // removing affects only the caller's own entry
  assert.equal((await call('DELETE', `/api/favorites/${aid}`, { token: tokenFor(u1) })).status, 200);
  assert.equal((await call('DELETE', `/api/favorites/${aid}`, { token: tokenFor(u1) })).status, 404);
  assert.equal(eng.store.favorites.length, 1);
  assert.equal(String(eng.store.favorites[0].user), u2._id.toString());
});

test('favorites: unknown or unapproved attractions cannot be saved and are hidden once unapproved', async () => {
  const u = await makeUser();
  const t = tokenFor(u);
  const pending = await makeAttraction('pending');
  assert.equal((await call('POST', '/api/favorites', { token: t, body: { attractionId: pending._id.toString() } })).status, 404);
  assert.equal((await call('POST', '/api/favorites', { token: t, body: { attractionId: ID } })).status, 404);
  assert.equal((await call('POST', '/api/favorites', { token: t, body: { attractionId: { $ne: null } } })).status, 400);
  assert.equal((await call('DELETE', '/api/favorites/nope', { token: t })).status, 400);

  const a = await makeAttraction();
  await call('POST', '/api/favorites', { token: t, body: { attractionId: a._id.toString() } });
  a.status = 'rejected';
  assert.equal((await call('GET', '/api/favorites', { token: t })).json.data.items.length, 0);
});
