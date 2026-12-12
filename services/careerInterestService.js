// services/careerInterestService.js
// Interests come from the CareerInterest collection (managed by super admin).
const CareerInterest = require("../models/CareerInterest");

const toOption = (d) => ({ id: d.interestId, label: d.label, icon: d.icon, description: d.description });

/** Interests a student can choose now (active, in admin order). */
async function activeInterestOptions() {
  const docs = await CareerInterest.find({ isActive: true }).sort({ order: 1, label: 1 }).lean();
  return docs.map(toOption);
}

/** Every interest by id (inactive ones included, so existing students still see their labels) + the active id set. */
async function interestLookup() {
  const docs = await CareerInterest.find().lean();
  return {
    byId: Object.fromEntries(docs.map((d) => [d.interestId, toOption(d)])),
    activeIds: new Set(docs.filter((d) => d.isActive).map((d) => d.interestId)),
  };
}

/** Deduplicated ids (original order) that are in `allowed` (a Set or an object keyed by id). */
function cleanInterestIds(list, allowed) {
  if (!Array.isArray(list)) return [];
  const has = allowed instanceof Set ? (v) => allowed.has(v) : (v) => Object.prototype.hasOwnProperty.call(allowed, v);
  return [...new Set(list.map((v) => String(v).trim()).filter(has))];
}

module.exports = { activeInterestOptions, interestLookup, cleanInterestIds };
