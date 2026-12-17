// utils/indianStates.js — the one list of Indian states and union territories.
// Profiles store the exact name, so the students' state filter groups people correctly.
// The app keeps the same list in src/constants/indianStates.ts.

const INDIAN_STATES = [
  "Andaman and Nicobar Islands",
  "Andhra Pradesh",
  "Arunachal Pradesh",
  "Assam",
  "Bihar",
  "Chandigarh",
  "Chhattisgarh",
  "Dadra and Nagar Haveli and Daman and Diu",
  "Delhi",
  "Goa",
  "Gujarat",
  "Haryana",
  "Himachal Pradesh",
  "Jammu and Kashmir",
  "Jharkhand",
  "Karnataka",
  "Kerala",
  "Ladakh",
  "Lakshadweep",
  "Madhya Pradesh",
  "Maharashtra",
  "Manipur",
  "Meghalaya",
  "Mizoram",
  "Nagaland",
  "Odisha",
  "Puducherry",
  "Punjab",
  "Rajasthan",
  "Sikkim",
  "Tamil Nadu",
  "Telangana",
  "Tripura",
  "Uttar Pradesh",
  "Uttarakhand",
  "West Bengal",
];

/** Exact list name for a typed value (any case), or "" when it is not a state. */
function matchState(value) {
  const v = String(value || "").trim().toLowerCase();
  return INDIAN_STATES.find((s) => s.toLowerCase() === v) || "";
}

module.exports = { INDIAN_STATES, matchState };
