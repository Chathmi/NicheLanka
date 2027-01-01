const test = require('node:test');
const assert = require('node:assert/strict');
const {
  validateAndBuildPayload,
  normalizeImages,
  normalizeLocation,
  normalizeStringArray,
  buildDuplicateNameTownFilter,
} = require('../utils/contributionValidation');

test('allows saving an incomplete draft with valid defaults', () => {
  const result = validateAndBuildPayload({ name: '  Hidden Cove ' }, 'attraction', true);
  assert.equal(result.error, undefined);
  assert.equal(result.payload.name, 'Hidden Cove');
  assert.equal(result.payload.district, 'Galle');
  assert.deepEqual(result.payload.images, []);
});

test('still rejects malformed format fields on drafts', () => {
  const result = validateAndBuildPayload(
    {
      name: 'Draft Spot',
      category: 'InvalidCategory',
      contactEmail: 'not-an-email',
      contactPhone: 'abc',
      images: [{ url: 'javascript:alert(1)' }],
      location: { latitude: 6.05 },
    },
    'attraction',
    true
  );
  assert.ok(result.error);
  assert.ok(result.fields.category);
  assert.ok(result.fields.contactEmail);
  assert.ok(result.fields.contactPhone);
  assert.ok(result.fields.images);
  assert.ok(result.fields.location);
});

test('returns field-level errors when submitting incomplete attraction', () => {
  const result = validateAndBuildPayload({}, 'attraction', false);
  assert.ok(result.error);
  assert.ok(result.fields.name);
  assert.ok(result.fields.description);
  assert.ok(result.fields.town);
  assert.ok(result.fields.category);
});

test('requires phone or email when submitting a local service', () => {
  const result = validateAndBuildPayload(
    {
      name: 'Koggala Canoe Guide',
      description: 'Guided early-morning canoe tour around Koggala lagoon.',
      town: 'Koggala',
      category: 'Community Experience',
    },
    'service',
    false
  );
  assert.ok(result.fields.contactPhone);
});

test('validates and preserves full attraction payload including contactInfo fallback', () => {
  const result = validateAndBuildPayload(
    {
      name: 'Neluwa Rainforest Falls\u0000',
      description: 'A serene waterfall surrounded by shaded forest trails and birds.',
      district: 'Galle',
      town: 'Neluwa',
      category: 'Nature',
      activities: ['Hiking', 'hiking', 'Photography', ''],
      facilities: ['Parking', 'Local Guide'],
      images: [
        { url: 'https://example.com/falls.jpg', caption: 'Main pool' },
        { url: 'https://EXAMPLE.com/falls.jpg', caption: 'Duplicate URL' },
      ],
      location: { latitude: '6.37', longitude: '80.34' },
      contactInfo: { name: 'Sunil', phone: '+94 77 123 4567', email: 'sunil@example.com' },
    },
    'attraction',
    false
  );

  assert.equal(result.error, undefined);
  assert.equal(result.payload.name, 'Neluwa Rainforest Falls');
  assert.deepEqual(result.payload.activities, ['Hiking', 'Photography']);
  assert.equal(result.payload.images.length, 1);
  assert.deepEqual(result.payload.location, { latitude: 6.37, longitude: 80.34 });
  assert.equal(result.payload.contactInfo.phone, '+94 77 123 4567');
});

test('normalizes arrays and image limits safely', () => {
  const deduped = normalizeStringArray(['Tea', 'tea', '  Hiking  ', ''], 15);
  assert.deepEqual(deduped, ['Tea', 'Hiking']);

  const tooMany = normalizeImages(Array.from({ length: 9 }, (_, i) => ({ url: `https://example.com/${i}.jpg` })));
  assert.match(tooMany.error, /up to 8/i);
});

test('validates latitude and longitude ranges', () => {
  assert.match(normalizeLocation({ latitude: 95, longitude: 80 }).error, /Latitude/i);
  assert.match(normalizeLocation({ latitude: 6, longitude: 200 }).error, /Longitude/i);
  assert.deepEqual(normalizeLocation({ latitude: '', longitude: '' }), { location: null });
});

test('escapes regex characters in duplicate submission filters', () => {
  const { nameRx, townRx } = buildDuplicateNameTownFilter('Hill (View)+Point?', 'Galle [Fort]');
  assert.equal(nameRx.test('hill (view)+point?'), true);
  assert.equal(nameRx.test('hill view point'), false);
  assert.equal(townRx.test('galle [fort]'), true);
});
