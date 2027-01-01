// In-memory stand-ins for the User and AuditLog models, so auth and permission logic can be tested
// without MongoDB. Call install() BEFORE requiring any route/controller/middleware.
const mongoose = require('mongoose');

const users = [];
const audit = [];

class FakeUser {
  constructor(data) {
    this._id = new mongoose.Types.ObjectId();
    this.role = 'tourist';
    this.status = 'active';
    this.createdAt = new Date();
    this.updatedAt = new Date();
    Object.assign(this, data);
  }
  async save() {
    this.updatedAt = new Date();
    const i = users.findIndex((u) => u._id.equals(this._id));
    if (i === -1) users.push(this);
    else users[i] = this;
    return this;
  }
  static async create(data) {
    if (users.some((u) => u.email === data.email)) {
      const err = new Error('E11000 duplicate key');
      err.code = 11000;
      throw err;
    }
    const u = new FakeUser(data);
    await u.save();
    return u;
  }
  static findOne(q) {
    return query(users.find((u) => u.email === q.email) || null);
  }
  static findById(id) {
    return query(users.find((u) => u._id.toString() === String(id)) || null);
  }
  static find() {
    return query([...users]);
  }
}
// minimal chainable/awaitable query object (supports .select())
function query(result) {
  return { select: () => query(result), then: (res, rej) => Promise.resolve(result).then(res, rej) };
}

const FakeAudit = { create: async (d) => { audit.push(d); return d; } };

function install() {
  const stub = (rel, exports) => {
    const file = require.resolve(rel);
    require.cache[file] = { id: file, filename: file, loaded: true, exports };
  };
  stub('../../models/User', FakeUser);
  stub('../../models/AuditLog', FakeAudit);
}

module.exports = { install, FakeUser, users, audit, reset: () => { users.length = 0; audit.length = 0; } };
