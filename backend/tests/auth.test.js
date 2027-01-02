// Authentication and access-permission tests. Run: npm test  (no database needed)
process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test-secret-for-auth-tests';

const test = require('node:test');
const assert = require('node:assert');
const express = require('express');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const fake = require('./helpers/fakeModels');
fake.install();

const app = express();
app.use(express.json());
app.use('/api/auth', require('../routes/auth'));
app.use('/api/admin', require('../routes/admin'));
app.use((err, req, res, next) => res.status(err.status || 500).json({ success: false, error: { code: 'INTERNAL_ERROR' } }));

let server, base;
test.before(async () => {
  await new Promise((r) => (server = app.listen(0, r)));
  base = `http://127.0.0.1:${server.address().port}`;
});
test.after(() => server.close());
test.beforeEach(() => fake.reset());

const call = async (method, path, { token, body } = {}) => {
  const res = await fetch(base + path, {
    method,
    headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  return { status: res.status, json: await res.json() };
};
const tokenFor = (user, opts = {}) => jwt.sign({ sub: user._id.toString() }, process.env.JWT_SECRET, { expiresIn: '1h', ...opts });
const makeUser = async (role = 'tourist', extra = {}) => {
  const n = fake.users.length + 1;
  return fake.FakeUser.create({ name: `User ${n}`, email: `user${n}@example.com`, passwordHash: await bcrypt.hash('Password1', 4), role, ...extra });
};
const register = (body) => call('POST', '/api/auth/register', { body });
const login = (email, password) => call('POST', '/api/auth/login', { body: { email, password } });

// ---------------------------------------------------------------- registration
test('register: creates a tourist, hashes the password and never returns it', async () => {
  const r = await register({ name: 'Nimal Perera', email: ' Nimal@Example.COM ', password: 'Password1' });
  assert.equal(r.status, 201);
  assert.equal(r.json.data.user.email, 'nimal@example.com');
  assert.equal(r.json.data.user.role, 'tourist');
  assert.ok(!JSON.stringify(r.json).includes('passwordHash'));
  const stored = fake.users[0];
  assert.notEqual(stored.passwordHash, 'Password1');
  assert.match(stored.passwordHash, /^\$2[aby]\$/);
});

test('register: a role sent by the client is ignored (no self-promotion to admin)', async () => {
  const r = await register({ name: 'Mallory', email: 'm@example.com', password: 'Password1', role: 'admin' });
  assert.equal(r.status, 201);
  assert.equal(fake.users[0].role, 'tourist');
});

test('register: duplicate email gets 409', async () => {
  await register({ name: 'A One', email: 'dup@example.com', password: 'Password1' });
  const r = await register({ name: 'A Two', email: 'DUP@example.com', password: 'Password1' });
  assert.equal(r.status, 409);
  assert.equal(r.json.error.code, 'EMAIL_IN_USE');
});

test('register: invalid input is rejected', async () => {
  const bad = [
    { email: 'a@b.co', password: 'Password1' },
    { name: 'X', email: 'not-an-email', password: 'Password1' },
    { name: 'X', email: 'a@b.co', password: 'short' },
    { name: 'X', email: 'a@b.co' },
    { name: { $gt: '' }, email: 'a@b.co', password: 'Password1' },
    { name: 'X', email: { $ne: null }, password: 'Password1' },
    { name: 'X', email: 'a@b.co', password: ['Password1'] },
  ];
  for (const body of bad) assert.equal((await register(body)).status, 400, JSON.stringify(body));
  assert.equal(fake.users.length, 0);
});

// ---------------------------------------------------------------- login + JWT
test('login: returns a signed JWT that names the user', async () => {
  const u = await makeUser();
  const r = await login(u.email, 'Password1');
  assert.equal(r.status, 200);
  const payload = jwt.verify(r.json.data.token, process.env.JWT_SECRET);
  assert.equal(payload.sub, u._id.toString());
  assert.ok(payload.exp > payload.iat);
  assert.equal(r.json.data.user.role, 'tourist');
  assert.ok(!JSON.stringify(r.json).includes('passwordHash'));
});

test('login: wrong password and unknown email give the same generic error', async () => {
  const u = await makeUser();
  const wrong = await login(u.email, 'WrongPass1');
  const unknown = await login('nobody@example.com', 'Password1');
  assert.equal(wrong.status, 401);
  assert.equal(unknown.status, 401);
  assert.deepEqual(wrong.json, unknown.json);
});

test('login: suspended accounts are refused', async () => {
  const u = await makeUser('tourist', { status: 'suspended' });
  assert.equal((await login(u.email, 'Password1')).status, 403);
});

test('login: non-string credentials are rejected (NoSQL injection)', async () => {
  await makeUser();
  assert.equal((await call('POST', '/api/auth/login', { body: { email: { $ne: '' }, password: 'Password1' } })).status, 400);
  assert.equal((await call('POST', '/api/auth/login', { body: { email: 'user1@example.com', password: { $ne: '' } } })).status, 400);
});

// ---------------------------------------------------------------- token checks
test('/me: requires a valid token', async () => {
  const u = await makeUser();
  assert.equal((await call('GET', '/api/auth/me')).status, 401);
  assert.equal((await call('GET', '/api/auth/me', { token: 'garbage' })).status, 401);
  assert.equal((await call('GET', '/api/auth/me', { token: tokenFor(u, { expiresIn: -10 }) })).status, 401); // expired
  const forged = jwt.sign({ sub: u._id.toString() }, 'some-other-secret');
  assert.equal((await call('GET', '/api/auth/me', { token: forged })).status, 401);
  const none = jwt.sign({ sub: u._id.toString() }, '', { algorithm: 'none' });
  assert.equal((await call('GET', '/api/auth/me', { token: none })).status, 401);
  const ok = await call('GET', '/api/auth/me', { token: tokenFor(u) });
  assert.equal(ok.status, 200);
  assert.equal(ok.json.data.user.email, u.email);
});

test('/me: a token for a deleted user is rejected, a suspended user gets 403', async () => {
  const u = await makeUser();
  const t = tokenFor(u);
  fake.users.length = 0; // account removed
  assert.equal((await call('GET', '/api/auth/me', { token: t })).status, 401);
  const s = await makeUser('tourist', { status: 'suspended' });
  assert.equal((await call('GET', '/api/auth/me', { token: tokenFor(s) })).status, 403);
});

// ---------------------------------------------------------------- role-based access
test('admin routes: 401 without a token, 403 for tourist and contributor, 200 for admin', async () => {
  const tourist = await makeUser('tourist');
  const contributor = await makeUser('contributor');
  const admin = await makeUser('admin');
  for (const path of ['/api/admin/users', '/api/admin/contributions', '/api/admin/inquiries', '/api/admin/audit-logs']) {
    assert.equal((await call('GET', path)).status, 401, path);
    assert.equal((await call('GET', path, { token: tokenFor(tourist) })).status, 403, path);
    assert.equal((await call('GET', path, { token: tokenFor(contributor) })).status, 403, path);
  }
  const list = await call('GET', '/api/admin/users', { token: tokenFor(admin) });
  assert.equal(list.status, 200);
  assert.equal(list.json.data.users.length, 3);
  assert.ok(!JSON.stringify(list.json).includes('passwordHash'));
});

test('role changes use the role stored in the database, not the token', async () => {
  const u = await makeUser('admin');
  const t = tokenFor(u);
  assert.equal((await call('GET', '/api/admin/users', { token: t })).status, 200);
  fake.users[0].role = 'tourist'; // demoted after the token was issued
  assert.equal((await call('GET', '/api/admin/users', { token: t })).status, 403);
});

test('role management: only admins change roles, with validation and self-protection', async () => {
  const admin = await makeUser('admin');
  const tourist = await makeUser('tourist');
  const patch = (actor, id, body) => call('PATCH', `/api/admin/users/${id}/role`, { token: tokenFor(actor), body });

  assert.equal((await patch(tourist, tourist._id, { role: 'admin' })).status, 403); // cannot self-promote
  assert.equal((await patch(admin, tourist._id, { role: 'superuser' })).status, 400);
  assert.equal((await patch(admin, 'not-an-id', { role: 'contributor' })).status, 400);
  assert.equal((await patch(admin, admin._id, { role: 'tourist' })).status, 400); // cannot demote yourself
  assert.equal((await patch(admin, new (require('mongoose').Types.ObjectId)(), { role: 'contributor' })).status, 404);

  const ok = await patch(admin, tourist._id, { role: 'contributor' });
  assert.equal(ok.status, 200);
  assert.equal(fake.users.find((u) => u._id.equals(tourist._id)).role, 'contributor');
  assert.equal(fake.audit.at(-1).action, 'user.role_changed');
});

test('account status: admin can suspend, the suspended user is locked out, no self-suspension', async () => {
  const admin = await makeUser('admin');
  const user = await makeUser('contributor');
  const setStatus = (actor, id, status) => call('PATCH', `/api/admin/users/${id}/status`, { token: tokenFor(actor), body: { status } });

  assert.equal((await setStatus(user, admin._id, 'suspended')).status, 403);
  assert.equal((await setStatus(admin, admin._id, 'suspended')).status, 400);
  assert.equal((await setStatus(admin, user._id, 'banned')).status, 400);

  const t = tokenFor(user);
  assert.equal((await setStatus(admin, user._id, 'suspended')).status, 200);
  assert.equal((await call('GET', '/api/auth/me', { token: t })).status, 403);
  assert.equal((await login(user.email, 'Password1')).status, 403);

  assert.equal((await setStatus(admin, user._id, 'active')).status, 200);
  assert.equal((await call('GET', '/api/auth/me', { token: t })).status, 200);
  assert.equal(fake.audit.at(-1).action, 'user.status_changed');
});

// ---------------------------------------------------------------- profile + password
test('profile: needs login, shows own data, edits only the name', async () => {
  const u = await makeUser('tourist');
  assert.equal((await call('GET', '/api/auth/profile')).status, 401);
  assert.equal((await call('PUT', '/api/auth/profile', { body: { name: 'X Y' } })).status, 401);

  const t = tokenFor(u);
  const me = await call('GET', '/api/auth/profile', { token: t });
  assert.equal(me.status, 200);
  assert.equal(me.json.data.user.email, u.email);

  const r = await call('PUT', '/api/auth/profile', { token: t, body: { name: '  New   Name ', role: 'admin', email: 'evil@example.com', status: 'active' } });
  assert.equal(r.status, 200);
  assert.equal(r.json.data.user.name, 'New Name');
  const stored = fake.users[0];
  assert.equal(stored.role, 'tourist');           // mass assignment blocked
  assert.equal(stored.email, u.email);

  for (const name of ['', ' ', 'A', 'x'.repeat(81), 123, { $ne: 1 }, undefined]) {
    assert.equal((await call('PUT', '/api/auth/profile', { token: t, body: { name } })).status, 400, JSON.stringify(name));
  }
});

test('password change: checks the current password, enforces rules, takes effect', async () => {
  const u = await makeUser('tourist');
  const t = tokenFor(u);
  const change = (body) => call('PUT', '/api/auth/password', { token: t, body });

  assert.equal((await call('PUT', '/api/auth/password', { body: { currentPassword: 'Password1', newPassword: 'NewPassword2' } })).status, 401);
  assert.equal((await change({ currentPassword: 'Wrong1234', newPassword: 'NewPassword2' })).status, 400);
  assert.equal((await change({ currentPassword: 'Password1', newPassword: 'short' })).status, 400);
  assert.equal((await change({ currentPassword: 'Password1', newPassword: 'Password1' })).status, 400);
  assert.equal((await change({ currentPassword: 'Password1', newPassword: 'x'.repeat(73) })).status, 400);
  assert.equal((await change({ currentPassword: { $ne: '' }, newPassword: 'NewPassword2' })).status, 400);

  assert.equal((await change({ currentPassword: 'Password1', newPassword: 'NewPassword2' })).status, 200);
  assert.equal((await login(u.email, 'Password1')).status, 401);
  assert.equal((await login(u.email, 'NewPassword2')).status, 200);
});
