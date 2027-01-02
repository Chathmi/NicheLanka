const test = require('node:test');
const assert = require('node:assert/strict');
const Module = require('node:module');
const path = require('node:path');
const fs = require('node:fs');

const userId = 'aaaaaaaaaaaaaaaaaaaaaaaa';
const seedDocs = [
  {
    _id: '000000000000000000000001',
    user: userId,
    type: 'attraction',
    status: 'draft',
    payload: { name: 'Rough Note Trail', town: 'Kottawa', category: 'Nature' },
    moderatorNote: '',
    createdAt: new Date('2026-12-20T10:00:00Z'),
    updatedAt: new Date('2026-12-25T10:00:00Z'),
  },
  {
    _id: '000000000000000000000002',
    user: userId,
    type: 'attraction',
    status: 'submitted',
    payload: { name: 'Neluwa Hidden Falls', town: 'Neluwa', category: 'Nature' },
    moderatorNote: '',
    createdAt: new Date('2026-12-21T10:00:00Z'),
    updatedAt: new Date('2026-12-26T10:00:00Z'),
  },
  {
    _id: '000000000000000000000003',
    user: userId,
    type: 'service',
    status: 'under_review',
    payload: { name: 'Koggala Boat Tour', town: 'Koggala', category: 'Community Experience' },
    moderatorNote: 'Checking phone number',
    createdAt: new Date('2026-12-22T10:00:00Z'),
    updatedAt: new Date('2026-12-27T10:00:00Z'),
  },
  {
    _id: '000000000000000000000004',
    user: userId,
    type: 'attraction',
    status: 'approved',
    payload: { name: 'Baddegama Ridge View', town: 'Baddegama', category: 'Nature' },
    moderatorNote: 'Verified by local team',
    createdAt: new Date('2026-12-23T10:00:00Z'),
    updatedAt: new Date('2026-12-28T10:00:00Z'),
  },
  {
    _id: '000000000000000000000005',
    user: userId,
    type: 'service',
    status: 'rejected',
    payload: { name: 'Unverified Kayak Rental', town: 'Unawatuna', category: 'Local Service' },
    moderatorNote: 'Please add safety and contact info',
    createdAt: new Date('2026-12-24T10:00:00Z'),
    updatedAt: new Date('2026-12-29T10:00:00Z'),
  },
];

function getField(doc, key) {
  return key.split('.').reduce((acc, part) => (acc ? acc[part] : undefined), doc);
}

function matchesQuery(doc, query) {
  return Object.entries(query).every(([key, value]) => {
    if (key === '$or') {
      return value.some((sub) => matchesQuery(doc, sub));
    }
    const fieldVal = getField(doc, key);
    if (value && typeof value === 'object' && !(value instanceof RegExp) && Array.isArray(value.$in)) {
      return value.$in.includes(fieldVal);
    }
    if (value instanceof RegExp) {
      return value.test(String(fieldVal || ''));
    }
    return fieldVal === value;
  });
}

function sortDocs(docs, sortSpec = {}) {
  const entries = Object.entries(sortSpec);
  return [...docs].sort((a, b) => {
    for (const [field, dir] of entries) {
      const av = getField(a, field);
      const bv = getField(b, field);
      const diff =
        av instanceof Date || bv instanceof Date
          ? new Date(av || 0) - new Date(bv || 0)
          : String(av || '').localeCompare(String(bv || ''));
      if (diff !== 0) return diff * dir;
    }
    return 0;
  });
}

function loadController() {
  const controllerPath = path.join(__dirname, '../controllers/contributionController.js');
  delete require.cache[controllerPath];
  const origLoad = Module._load;
  Module._load = function (request, parent, isMain) {
    if (request === 'mongoose') {
      return { isValidObjectId: (id) => typeof id === 'string' && /^[0-9a-f]{24}$/i.test(id) };
    }
    if (request === '../models/Attraction') {
      return { findOne: () => ({ select: () => ({ lean: async () => null }) }) };
    }
    if (request === '../models/Contribution') {
      return {
        find: (query) => ({
          sort: async (spec) => sortDocs(seedDocs.filter((d) => matchesQuery(d, query)), spec),
        }),
      };
    }
    return origLoad.apply(this, arguments);
  };
  try {
    return require(controllerPath);
  } finally {
    Module._load = origLoad;
  }
}

async function invoke(fn, req) {
  let status = 200;
  let body = null;
  let error = null;
  const res = {
    status(code) {
      status = code;
      return res;
    },
    json(payload) {
      body = payload;
      return res;
    },
  };
  await fn(req, res, (err) => {
    error = err;
  });
  if (error) throw error;
  return { status, body };
}

test('getMyContributionSummary aggregates pending, approved, rejected counts and recent updates', async () => {
  const ctrl = loadController();
  const { status, body } = await invoke(ctrl.getMyContributionSummary, { user: { id: userId } });

  assert.equal(status, 200);
  assert.deepEqual(body.data.summary, {
    total: 5,
    draft: 1,
    submitted: 1,
    under_review: 1,
    pending: 2,
    approved: 1,
    rejected: 1,
    approvalRate: 50,
  });
  assert.equal(body.data.recentUpdates.length, 4); // excludes draft
  assert.equal(body.data.recentUpdates[0].status, 'rejected');
});

test('listMyContributions supports status=pending alias grouping submitted and under_review', async () => {
  const ctrl = loadController();
  const { status, body } = await invoke(ctrl.listMyContributions, {
    user: { id: userId },
    query: { status: 'pending' },
  });

  assert.equal(status, 200);
  assert.equal(body.data.contributions.length, 2);
  assert.deepEqual(
    body.data.contributions.map((c) => c.status).sort(),
    ['submitted', 'under_review']
  );
  assert.equal(body.data.summary.pending, 2);
  assert.equal(body.data.summary.approved, 1);
  assert.equal(body.data.summary.rejected, 1);
});

test('listMyContributions searches name, town, category, and moderatorNote safely', async () => {
  const ctrl = loadController();
  const { body: noteSearch } = await invoke(ctrl.listMyContributions, {
    user: { id: userId },
    query: { q: 'safety' },
  });
  assert.equal(noteSearch.data.contributions.length, 1);
  assert.equal(noteSearch.data.contributions[0].status, 'rejected');

  const { body: sorted } = await invoke(ctrl.listMyContributions, {
    user: { id: userId },
    query: { sort: 'name_asc' },
  });
  assert.equal(sorted.data.contributions[0].payload.name, 'Baddegama Ridge View');
});

test('listMyContributions rejects invalid status filter', async () => {
  const ctrl = loadController();
  const { status, body } = await invoke(ctrl.listMyContributions, {
    user: { id: userId },
    query: { status: 'deleted' },
  });
  assert.equal(status, 400);
  assert.equal(body.error.code, 'VALIDATION_ERROR');
});

test('contribution routes register /my/summary before /:id', () => {
  const routeSrc = fs.readFileSync(path.join(__dirname, '../routes/contributions.js'), 'utf8');
  const summaryIdx = routeSrc.indexOf("'/my/summary'");
  const idIdx = routeSrc.indexOf("'/:id'");
  assert.ok(summaryIdx !== -1 && idIdx !== -1 && summaryIdx < idIdx);
});
