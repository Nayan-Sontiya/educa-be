// scripts/seedSampleAvailability.js — weekly session times for the sample industry experts and counsellors,
// so students can try booking. Run after seedDemoExpertNews.js and seedSampleCounsellors.js.
//   node scripts/seedSampleAvailability.js              add times for sample people who have none (and a price where missing)
//   node scripts/seedSampleAvailability.js --overwrite  reset their times to the patterns below
//   node scripts/seedSampleAvailability.js --remove     delete their times and every booking with them
// Real experts and counsellors are never touched (matched by the sample email domains).
const path = require("path");
require("dotenv").config({ path: path.join(__dirname, "..", ".env"), override: true });
const connectDB = require("../config/db");
const User = require("../models/User");
const ProfessionalAvailability = require("../models/ProfessionalAvailability");
const GuidanceSessionBooking = require("../models/GuidanceSessionBooking");

const SAMPLE_EMAILS = [/@demo\.utthanai\.com$/i, /@counsellors\.utthanai\.test$/i];

const w = (start, end) => ({ startTime: start, endTime: end });
const days = (map) =>
  ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"].map((day) => ({
    day,
    isAvailable: Boolean(map[day]),
    periods: map[day] || [],
  }));

/** A few realistic patterns: working people take evenings and weekends; counsellors also take daytime. */
const PATTERNS = [
  { sessionPriceInr: 499, sessionDurationMin: 30, bufferTimeMin: 15, maxSessionsPerDay: 4, weeklySchedule: days({ Tuesday: [w("18:00", "20:00")], Thursday: [w("18:00", "20:00")], Saturday: [w("10:00", "13:00")] }) },
  { sessionPriceInr: 699, sessionDurationMin: 45, bufferTimeMin: 15, maxSessionsPerDay: 3, weeklySchedule: days({ Monday: [w("19:00", "21:00")], Wednesday: [w("19:00", "21:00")], Sunday: [w("11:00", "14:00")] }) },
  { sessionPriceInr: 399, sessionDurationMin: 30, bufferTimeMin: 10, maxSessionsPerDay: 5, weeklySchedule: days({ Saturday: [w("09:00", "12:00"), w("16:00", "18:00")], Sunday: [w("10:00", "12:00")] }) },
  { sessionPriceInr: 999, sessionDurationMin: 60, bufferTimeMin: 15, maxSessionsPerDay: 2, weeklySchedule: days({ Friday: [w("18:30", "21:00")], Saturday: [w("15:00", "18:00")] }) },
  { sessionPriceInr: 299, sessionDurationMin: 30, bufferTimeMin: 0, maxSessionsPerDay: 6, weeklySchedule: days({ Monday: [w("16:00", "19:00")], Wednesday: [w("16:00", "19:00")], Friday: [w("16:00", "19:00")] }) },
];
const COUNSELLOR_PATTERNS = [
  { sessionPriceInr: 799, sessionDurationMin: 45, bufferTimeMin: 15, maxSessionsPerDay: 5, weeklySchedule: days({ Monday: [w("10:00", "13:00"), w("15:00", "18:00")], Wednesday: [w("15:00", "18:00")], Saturday: [w("10:00", "13:00")] }) },
  { sessionPriceInr: 599, sessionDurationMin: 30, bufferTimeMin: 10, maxSessionsPerDay: 6, weeklySchedule: days({ Tuesday: [w("14:00", "18:00")], Thursday: [w("14:00", "18:00")], Saturday: [w("10:00", "12:00")] }) },
  { sessionPriceInr: 1199, sessionDurationMin: 60, bufferTimeMin: 15, maxSessionsPerDay: 3, weeklySchedule: days({ Monday: [w("17:00", "20:00")], Friday: [w("17:00", "20:00")], Sunday: [w("10:00", "13:00")] }) },
];

async function sampleUsers() {
  return User.find({ $or: SAMPLE_EMAILS.map((re) => ({ email: re })), role: { $in: ["industry_expert", "counsellor"] } })
    .select("_id email role")
    .sort({ email: 1 })
    .lean();
}

async function seed() {
  const overwrite = process.argv.includes("--overwrite");
  const users = await sampleUsers();
  let added = 0;
  let reset = 0;
  let priced = 0;
  const counters = { industry_expert: 0, counsellor: 0 };
  for (const u of users) {
    const list = u.role === "counsellor" ? COUNSELLOR_PATTERNS : PATTERNS;
    const pattern = list[counters[u.role]++ % list.length];
    const existing = await ProfessionalAvailability.findOne({ userId: u._id }).select("sessionPriceInr").lean();
    const exists = !!existing;
    if (exists && !overwrite) {
      // Sessions are not free: give older sample schedules a price, leaving their times alone.
      if (!existing.sessionPriceInr) {
        await ProfessionalAvailability.updateOne({ _id: existing._id }, { $set: { sessionPriceInr: pattern.sessionPriceInr } });
        priced++;
      }
      continue;
    }
    await ProfessionalAvailability.findOneAndUpdate(
      { userId: u._id },
      { $set: { ...pattern, acceptingBookings: true, blockedDates: [] }, $setOnInsert: { userId: u._id, userRole: u.role } },
      { upsert: true, runValidators: true }
    );
    if (exists) reset++;
    else added++;
  }
  console.log(`Done. ${users.length} sample experts / counsellors: ${added} schedules added, ${reset} reset, ${priced} given a price.`);
}

async function remove() {
  const ids = (await sampleUsers()).map((u) => u._id);
  const a = await ProfessionalAvailability.deleteMany({ userId: { $in: ids } });
  const b = await GuidanceSessionBooking.deleteMany({ professionalUserId: { $in: ids } });
  console.log(`Removed ${a.deletedCount} sample schedules and ${b.deletedCount} bookings with sample people.`);
}

(async () => {
  await connectDB();
  if (process.argv.includes("--remove")) await remove();
  else await seed();
  process.exit(0);
})().catch((err) => {
  console.error("Seeding error:", err);
  process.exit(1);
});
