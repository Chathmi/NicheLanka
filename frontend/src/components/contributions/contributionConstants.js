export const SUBMISSION_TYPES = [
  {
    value: 'attraction',
    label: 'Hidden destination',
    description: 'Suggest a lesser-known waterfall, trail, viewpoint, heritage site, or beach.',
  },
  {
    value: 'service',
    label: 'Local community service',
    description: 'Recommend a family-run boat ride, craft workshop, guide, or local experience.',
  },
]

export const DISTRICTS = ['Galle', 'Matara', 'Hambantota']

export const GALLE_TOWNS = [
  'Ahangama',
  'Ambalangoda',
  'Baddegama',
  'Balapitiya',
  'Bentota',
  'Elpitiya',
  'Galle Fort',
  'Habaraduwa',
  'Hikkaduwa',
  'Hiyare',
  'Imaduwa',
  'Karandeniya',
  'Koggala',
  'Kottawa',
  'Neluwa',
  'Thalpe',
  'Unawatuna',
]

export const CATEGORIES = [
  'Nature',
  'Cultural',
  'Historical',
  'Coastal & Beach',
  'Community Experience',
  'Food & Crafts',
  'Wellness & Eco',
  'Local Service',
]

export const SUGGESTED_ACTIVITIES = [
  'Bird Watching',
  'Boat Ride',
  'Cinnamon Tasting',
  'Cycling',
  'Hiking',
  'Local Crafts',
  'Photography',
  'Sightseeing',
  'Snorkeling',
  'Tea Tasting',
  'Wildlife',
  'Workshop',
]

export const SUGGESTED_FACILITIES = [
  'Parking',
  'Restrooms',
  'Drinking Water',
  'Local Guide',
  'Shaded Seating',
  'Public Transport Access',
  'Wheelchair Accessible',
  'Small Shop / Café',
]

export const STATUS_META = {
  draft: {
    label: 'Draft',
    description: 'Saved privately. Finish details anytime before submitting for review.',
    badgeClass: 'bg-slate-200/80 text-slate-700 dark:bg-slate-700 dark:text-slate-200',
    canEdit: true,
    canDelete: true,
  },
  submitted: {
    label: 'Pending review',
    description: 'Sent to NicheLanka moderators. You can still update details while pending.',
    badgeClass: 'bg-amber-100 text-amber-800 dark:bg-amber-500/20 dark:text-amber-300',
    canEdit: true,
    canDelete: false,
  },
  under_review: {
    label: 'Under review',
    description: 'A moderator is verifying this destination right now.',
    badgeClass: 'bg-sky-100 text-sky-800 dark:bg-sky-500/20 dark:text-sky-300',
    canEdit: false,
    canDelete: false,
  },
  approved: {
    label: 'Approved',
    description: 'Verified and approved for publication on NicheLanka.',
    badgeClass: 'bg-emerald-100 text-emerald-800 dark:bg-emerald/20 dark:text-emerald-300',
    canEdit: false,
    canDelete: false,
  },
  rejected: {
    label: 'Needs changes',
    description: 'Not approved yet. Review the moderator note for details.',
    badgeClass: 'bg-rose-100 text-rose-800 dark:bg-rose-500/20 dark:text-rose-300',
    canEdit: false,
    canDelete: false,
  },
}

export const INITIAL_FORM_VALUES = {
  type: 'attraction',
  name: '',
  district: 'Galle',
  town: '',
  category: '',
  description: '',
  activities: [],
  facilities: [],
  bestTimeToVisit: '',
  entryFee: '',
  openingHours: '',
  directions: '',
  latitude: '',
  longitude: '',
  images: [],
  contactName: '',
  contactPhone: '',
  contactEmail: '',
}

export function isValidHttpUrl(value) {
  try {
    const parsed = new URL(value)
    return parsed.protocol === 'http:' || parsed.protocol === 'https:'
  } catch {
    return false
  }
}

export function contributionToFormValues(contribution) {
  const payload = contribution?.payload || {}
  const contact = payload.contactInfo || {}
  const location = payload.location || {}

  return {
    type: contribution?.type || 'attraction',
    name: payload.name || '',
    district: payload.district || 'Galle',
    town: payload.town || '',
    category: payload.category || '',
    description: payload.description || '',
    activities: Array.isArray(payload.activities) ? payload.activities : [],
    facilities: Array.isArray(payload.facilities) ? payload.facilities : [],
    bestTimeToVisit: payload.bestTimeToVisit || '',
    entryFee: payload.entryFee || '',
    openingHours: payload.openingHours || '',
    directions: payload.directions || '',
    latitude: location.latitude !== undefined ? String(location.latitude) : '',
    longitude: location.longitude !== undefined ? String(location.longitude) : '',
    images: Array.isArray(payload.images)
      ? payload.images.map((img) => ({ url: img.url || '', caption: img.caption || '' }))
      : [],
    contactName: contact.name || '',
    contactPhone: contact.phone || '',
    contactEmail: contact.email || '',
  }
}

export function buildContributionPayload(values) {
  const payload = {
    name: values.name.trim(),
    district: values.district.trim() || 'Galle',
    town: values.town.trim(),
    category: values.category.trim(),
    description: values.description.trim(),
    activities: values.activities,
    facilities: values.facilities,
    bestTimeToVisit: values.bestTimeToVisit.trim(),
    entryFee: values.entryFee.trim(),
    openingHours: values.openingHours.trim(),
    directions: values.directions.trim(),
    images: values.images
      .map((img) => ({ url: img.url.trim(), caption: (img.caption || '').trim() }))
      .filter((img) => img.url.length > 0),
  }

  if (values.latitude.trim() !== '' && values.longitude.trim() !== '') {
    payload.location = {
      latitude: Number(values.latitude),
      longitude: Number(values.longitude),
    }
  }

  if (
    values.type === 'service' ||
    values.contactName.trim() ||
    values.contactPhone.trim() ||
    values.contactEmail.trim()
  ) {
    payload.contactName = values.contactName.trim()
    payload.contactPhone = values.contactPhone.trim()
    payload.contactEmail = values.contactEmail.trim()
  }

  return payload
}

export function validateContributionForm(values, { isDraft = false } = {}) {
  const errors = {}
  const name = values.name.trim()
  const description = values.description.trim()
  const town = values.town.trim()
  const category = values.category.trim()
  const latRaw = values.latitude.trim()
  const lngRaw = values.longitude.trim()
  const contactEmail = values.contactEmail.trim()
  const contactPhone = values.contactPhone.trim()

  if (!isDraft) {
    if (name.length < 3) {
      errors.name = 'Enter a destination name (at least 3 characters).'
    }
    if (!town) {
      errors.town = 'Enter the nearest town or village.'
    }
    if (!category) {
      errors.category = 'Choose a category for this suggestion.'
    }
    if (description.length < 20) {
      errors.description = 'Write at least 20 characters explaining what makes this place special.'
    }
    if (values.type === 'service' && !contactPhone && !contactEmail) {
      errors.contactPhone = 'Provide a phone number or email for local service inquiries.'
    }
  }

  if (category && !CATEGORIES.includes(category)) {
    errors.category = 'Select one of the supported categories.'
  }

  if (contactEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contactEmail)) {
    errors.contactEmail = 'Enter a valid email address.'
  }

  if ((latRaw && !lngRaw) || (!latRaw && lngRaw)) {
    errors.location = 'Provide both latitude and longitude, or leave both blank.'
  } else if (latRaw && lngRaw) {
    const lat = Number(latRaw)
    const lng = Number(lngRaw)
    if (!Number.isFinite(lat) || lat < -90 || lat > 90) {
      errors.location = 'Latitude must be between -90 and 90.'
    } else if (!Number.isFinite(lng) || lng < -180 || lng > 180) {
      errors.location = 'Longitude must be between -180 and 180.'
    }
  }

  const badImage = values.images.find((img) => img.url.trim() && !img.url.startsWith('/uploads/') && !isValidHttpUrl(img.url.trim()))
  if (badImage) {
    errors.images = 'One of the photos is not valid. Remove it and upload it again.'
  } else if (values.images.length > 8) {
    errors.images = 'You can attach up to 8 photos.'
  }

  return errors
}
