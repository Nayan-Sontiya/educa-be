// utils/sessionFees.js — UtthanAI's platform fee on a paid guidance session.
// The super admin sets one commission (default 15%). Half is added to what the student pays and half is
// taken from the professional's price, e.g. ₹1,000 at 15%: student pays ₹1,075, professional gets ₹925,
// UtthanAI keeps ₹150. Fees are whole rupees, and both halves are always the same amount.

/** @returns {{ sessionPriceInr, platformFeeInr, studentPaysInr, professionalGetsInr, utthanInr, commissionPercent }} */
function split(priceInr, commissionPercent) {
  const price = Math.max(0, Math.round(Number(priceInr) || 0));
  const pct = Math.max(0, Number(commissionPercent) || 0);
  const fee = Math.round((price * pct) / 200);
  return {
    sessionPriceInr: price,
    platformFeeInr: fee,
    studentPaysInr: price + fee,
    professionalGetsInr: price - fee,
    utthanInr: fee * 2,
    commissionPercent: pct,
  };
}

/** Each side's share of the commission, e.g. 15 → 7.5. */
const halfPercent = (commissionPercent) => Math.round((Number(commissionPercent) || 0) * 50) / 100;

module.exports = { split, halfPercent };
