// utils/expertProfileFields.js — shared rules for the fields an expert edits on their own profile.
// The app keeps the same language list in src/constants/profileOptions.ts.

const LANGUAGES = [
  "English",
  "Hindi",
  "Bengali",
  "Gujarati",
  "Kannada",
  "Malayalam",
  "Marathi",
  "Odia",
  "Punjabi",
  "Tamil",
  "Telugu",
  "Urdu",
];

/** Trimmed, de-duplicated strings from an array or a comma-separated string, capped in count and length. */
function cleanList(value, maxItems, maxLength) {
  const raw = Array.isArray(value) ? value : typeof value === "string" ? value.split(",") : [];
  const seen = new Set();
  const out = [];
  for (const item of raw) {
    const v = String(item || "").trim().slice(0, maxLength);
    const key = v.toLowerCase();
    if (!v || seen.has(key)) continue;
    seen.add(key);
    out.push(v);
    if (out.length >= maxItems) break;
  }
  return out;
}

/** "" stays empty; otherwise a valid http(s) link (https:// is added when missing), or null when invalid. */
function cleanUrl(value) {
  const v = String(value || "").trim();
  if (!v) return "";
  const withScheme = /^https?:\/\//i.test(v) ? v : `https://${v}`;
  try {
    const u = new URL(withScheme);
    return u.hostname.includes(".") ? u.toString() : null;
  } catch {
    return null;
  }
}

module.exports = { LANGUAGES, cleanList, cleanUrl };
