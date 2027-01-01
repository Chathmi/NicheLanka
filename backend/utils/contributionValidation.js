const { isUploadedUrl } = require('./uploadPaths');
const CONTRIBUTION_TYPES = ['attraction', 'service'];
const ALL_STATUSES = ['draft', 'submitted', 'under_review', 'approved', 'rejected'];
const CONTRIBUTOR_STATUSES = ['draft', 'submitted'];
const EDITABLE_STATUSES = ['draft', 'submitted'];

const ALLOWED_CATEGORIES = [
  'Nature',
  'Cultural',
  'Historical',
  'Coastal & Beach',
  'Community Experience',
  'Food & Crafts',
  'Wellness & Eco',
  'Local Service',
];

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_PATTERN = /^\+?[\d\s\-()]{7,20}$/;

function isPlainObject(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function stripControlChars(str) {
  // Remove non-printable ASCII control chars except tab, newline, and carriage return
  return str.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '');
}

function cleanString(value, maxLength = 200) {
  if (typeof value !== 'string') return '';
  return stripControlChars(value).trim().slice(0, maxLength);
}

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function isSafeHttpUrl(raw) {
  try {
    const parsed = new URL(raw);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

function normalizeStringArray(input, maxItems = 15, maxLen = 60) {
  if (!Array.isArray(input)) return [];
  const seen = new Set();
  const result = [];
  for (const entry of input) {
    const cleaned = cleanString(entry, maxLen);
    if (!cleaned) continue;
    const key = cleaned.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    result.push(cleaned);
    if (result.length >= maxItems) break;
  }
  return result;
}

function normalizeImages(input) {
  if (input === undefined || input === null) return { images: [] };
  if (!Array.isArray(input)) {
    return { error: 'Images must be an array.' };
  }
  if (input.length > 8) {
    return { error: 'You can attach up to 8 images per suggestion.' };
  }

  const seenUrls = new Set();
  const images = [];
  for (const item of input) {
    if (!isPlainObject(item)) {
      return { error: 'Each image entry must be an object with url and optional caption.' };
    }
    const url = cleanString(item.url, 500);
    if (!url) continue;
    if (!isUploadedUrl(url) && !isSafeHttpUrl(url)) {
      return { error: 'Image URLs must start with http:// or https://.' };
    }
    const key = url.toLowerCase();
    if (seenUrls.has(key)) continue;
    seenUrls.add(key);
    images.push({
      url,
      caption: cleanString(item.caption, 160),
    });
  }
  return { images };
}

function normalizeLocation(input) {
  if (input === undefined || input === null) return { location: null };
  if (!isPlainObject(input)) {
    return { error: 'Location must be an object with latitude and longitude.' };
  }
  const hasLat = input.latitude !== '' && input.latitude !== undefined && input.latitude !== null;
  const hasLng = input.longitude !== '' && input.longitude !== undefined && input.longitude !== null;
  if (!hasLat && !hasLng) return { location: null };
  if (hasLat !== hasLng) {
    return { error: 'Provide both latitude and longitude, or leave both blank.' };
  }
  const latitude = Number(input.latitude);
  const longitude = Number(input.longitude);
  if (!Number.isFinite(latitude) || latitude < -90 || latitude > 90) {
    return { error: 'Latitude must be a number between -90 and 90.' };
  }
  if (!Number.isFinite(longitude) || longitude < -180 || longitude > 180) {
    return { error: 'Longitude must be a number between -180 and 180.' };
  }
  return { location: { latitude, longitude } };
}

function validateAndBuildPayload(rawPayload, type, isDraft = false) {
  if (!isPlainObject(rawPayload)) {
    return {
      error: 'Payload must be an object containing destination details.',
      fields: { payload: 'Payload must be an object containing destination details.' },
    };
  }

  const fields = {};
  const existingContact = isPlainObject(rawPayload.contactInfo) ? rawPayload.contactInfo : {};

  const name = cleanString(rawPayload.name, 120);
  const description = cleanString(rawPayload.description, 2000);
  const district = cleanString(rawPayload.district, 60) || 'Galle';
  const town = cleanString(rawPayload.town, 80);
  const category = cleanString(rawPayload.category, 60);
  const directions = cleanString(rawPayload.directions, 600);
  const bestTimeToVisit = cleanString(rawPayload.bestTimeToVisit, 120);
  const entryFee = cleanString(rawPayload.entryFee, 100);
  const openingHours = cleanString(rawPayload.openingHours, 160);
  const contactName = cleanString(rawPayload.contactName ?? existingContact.name, 100);
  const contactPhone = cleanString(rawPayload.contactPhone ?? existingContact.phone, 40);
  const contactEmail = cleanString(rawPayload.contactEmail ?? existingContact.email, 120);

  if (!isDraft) {
    if (name.length < 3) {
      fields.name = 'Destination name must be at least 3 characters.';
    }
    if (description.length < 20) {
      fields.description = 'Description must be at least 20 characters.';
    }
    if (!town) {
      fields.town = 'Town or village is required.';
    }
    if (!category) {
      fields.category = 'Category is required.';
    }
    if (type === 'service' && !contactPhone && !contactEmail) {
      fields.contactPhone = 'Provide at least a phone number or email for a local service.';
    }
  }

  if (category && !ALLOWED_CATEGORIES.includes(category)) {
    fields.category = `Category must be one of: ${ALLOWED_CATEGORIES.join(', ')}.`;
  }

  if (contactEmail && !EMAIL_PATTERN.test(contactEmail)) {
    fields.contactEmail = 'Contact email is invalid.';
  }

  if (contactPhone && !PHONE_PATTERN.test(contactPhone)) {
    fields.contactPhone = 'Contact phone must contain 7 to 20 digits (spaces, +, -, or parentheses allowed).';
  }

  const imageResult = normalizeImages(rawPayload.images);
  if (imageResult.error) {
    fields.images = imageResult.error;
  }

  const locationResult = normalizeLocation(rawPayload.location);
  if (locationResult.error) {
    fields.location = locationResult.error;
  }

  const firstError = Object.values(fields)[0];
  if (firstError) {
    return { error: firstError, fields };
  }

  const payload = {
    name,
    description,
    district,
    town,
    category,
    activities: normalizeStringArray(rawPayload.activities),
    facilities: normalizeStringArray(rawPayload.facilities),
    bestTimeToVisit,
    entryFee,
    openingHours,
    directions,
    images: imageResult.images,
  };

  if (locationResult.location) {
    payload.location = locationResult.location;
  }

  if (type === 'service' || contactName || contactPhone || contactEmail) {
    payload.contactInfo = {
      name: contactName,
      phone: contactPhone,
      email: contactEmail,
    };
  }

  return { payload };
}

function sendValidationError(res, message, fields = null) {
  const error = { code: 'VALIDATION_ERROR', message };
  if (fields && Object.keys(fields).length > 0) {
    error.fields = fields;
  }
  res.status(400).json({ success: false, error });
}

function buildDuplicateNameTownFilter(name, town) {
  return {
    nameRx: new RegExp(`^${escapeRegex(name)}$`, 'i'),
    townRx: new RegExp(`^${escapeRegex(town)}$`, 'i'),
  };
}

module.exports = {
  CONTRIBUTION_TYPES,
  ALL_STATUSES,
  CONTRIBUTOR_STATUSES,
  EDITABLE_STATUSES,
  ALLOWED_CATEGORIES,
  isPlainObject,
  cleanString,
  escapeRegex,
  isSafeHttpUrl,
  normalizeStringArray,
  normalizeImages,
  normalizeLocation,
  validateAndBuildPayload,
  sendValidationError,
  buildDuplicateNameTownFilter,
};
