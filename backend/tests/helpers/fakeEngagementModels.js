// In-memory Review / Favorite / Attraction models for the engagement tests (see fakeModels.js for User).
// Only the query features the controllers use are implemented. Call install() before requiring routes.
const mongoose = require('mongoose');

const store = { reviews: [], favorites: [], attractions: [] };
const same = (a, b) => String(a) === String(b);
const matches = (row, filter) => Object.entries(filter).every(([k, v]) => same(row[k], v));

function chain(rows) {
  let r = [...rows];
  let pop = null;
  const c = {
    sort(s) {
      const keys = Object.keys(s);
      r.sort((a, b) => { for (const k of keys) { if (a[k] < b[k]) return -s[k]; if (a[k] > b[k]) return s[k]; } return 0; });
      return c;
    },
    skip(n) { r = r.slice(n); return c; },
    limit(n) { r = r.slice(0, n); return c; },
    select() { return c; },
    lean() { return c; },
    populate(spec) { pop = spec; return c; },
    then(res, rej) {
      let out = r.map((x) => ({ ...x }));
      if (pop) {
        const path = typeof pop === 'string' ? pop : pop.path;
        const match = typeof pop === 'object' ? pop.match : null;
        out = out.map((row) => {
          const target = store.attractions.find((a) => same(a._id, row[path]));
          return { ...row, [path]: target && (!match || matches(target, match)) ? { ...target } : null };
        });
      }
      return Promise.resolve(out).then(res, rej);
    },
  };
  return c;
}

function makeModel(list, uniqueKeys, defaults = {}) {
  return class Model {
    constructor(data) {
      this._id = new mongoose.Types.ObjectId();
      this.createdAt = new Date(Date.now() + list.length); // strictly increasing so "newest first" is deterministic
      this.updatedAt = this.createdAt;
      Object.assign(this, defaults, data);
    }
    async save() { this.updatedAt = new Date(); if (!list.includes(this)) list.push(this); return this; }
    async deleteOne() { const i = list.indexOf(this); if (i >= 0) list.splice(i, 1); return { deletedCount: 1 }; }
    set(obj) { Object.assign(this, obj); }
    static async create(data) {
      if (uniqueKeys && list.some((r) => uniqueKeys.every((k) => same(r[k], data[k])))) {
        const e = new Error('E11000 duplicate key'); e.code = 11000; throw e;
      }
      const m = new this(data); await m.save(); return m;
    }
    static async findById(id) { return list.find((r) => same(r._id, id)) || null; }
    static find(filter = {}) { return chain(list.filter((r) => matches(r, filter))); }
    static async deleteOne(filter) {
      const i = list.findIndex((r) => matches(r, filter));
      if (i >= 0) { list.splice(i, 1); return { deletedCount: 1 }; }
      return { deletedCount: 0 };
    }
  };
}

const Review = makeModel(store.reviews, ['user', 'attraction'], { text: '', edited: false });
Review.aggregate = async (pipeline) => {
  const id = pipeline[0].$match.attraction;
  const counts = {};
  store.reviews.filter((r) => same(r.attraction, id)).forEach((r) => { counts[r.rating] = (counts[r.rating] || 0) + 1; });
  return Object.entries(counts).map(([rating, n]) => ({ _id: Number(rating), n }));
};

const Favorite = makeModel(store.favorites, ['user', 'attraction']);

const Attraction = makeModel(store.attractions, null, { status: 'pending', averageRating: 0, ratingCount: 0 });
Attraction.exists = async (filter) => store.attractions.find((a) => matches(a, filter)) || null;
Attraction.updateOne = async (filter, update) => {
  const a = store.attractions.find((x) => matches(x, filter));
  if (a) Object.assign(a, update);
};

function install() {
  const stub = (rel, exports) => {
    const file = require.resolve(rel);
    require.cache[file] = { id: file, filename: file, loaded: true, exports };
  };
  stub('../../models/Review', Review);
  stub('../../models/Favorite', Favorite);
  stub('../../models/Attraction', Attraction);
}

module.exports = {
  install,
  store,
  Attraction,
  reset: () => { store.reviews.length = 0; store.favorites.length = 0; store.attractions.length = 0; },
};
