const Attraction = require('../models/Attraction');

const FIELDS = [
  'name', 'description', 'district', 'town', 'category', 'activities', 'facilities',
  'images', 'location', 'directions', 'bestTimeToVisit', 'entryFee', 'openingHours',
];

// Keeps the public attraction in step with its contribution's status.
// Only 'attraction' contributions are published; contact details are not copied.
async function syncContributionAttraction(contribution, status) {
  if (contribution.type !== 'attraction') return null;
  let attraction = await Attraction.findOne({ sourceContribution: contribution._id });

  if (status === 'approved') {
    if (!attraction) {
      const payload = contribution.payload || {};
      const data = {};
      for (const key of FIELDS) {
        if (payload[key] !== undefined) data[key] = payload[key];
      }
      attraction = new Attraction({ ...data, createdBy: contribution.user, sourceContribution: contribution._id });
    }
    // an existing attraction keeps any edits an admin made after publishing
    attraction.status = 'approved';
  } else if (attraction) {
    attraction.status = status === 'rejected' ? 'rejected' : 'pending';
  } else {
    return null;
  }
  return attraction.save();
}

// Copies only what the contributor changed, so other edits made by an admin are kept.
async function applyRevisionToAttraction(contribution, nextPayload) {
  if (contribution.type !== 'attraction') return null;
  const attraction = await Attraction.findOne({ sourceContribution: contribution._id });
  if (!attraction) return null;
  const before = contribution.payload || {};
  for (const key of FIELDS) {
    if (JSON.stringify(before[key]) !== JSON.stringify(nextPayload[key])) attraction[key] = nextPayload[key];
  }
  return attraction.save();
}

module.exports = { syncContributionAttraction, applyRevisionToAttraction };
