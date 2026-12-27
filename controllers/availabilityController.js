// controllers/availabilityController.js — an industry expert's / counsellor's session times.
const ProfessionalAvailability = require("../models/ProfessionalAvailability");
const GuidanceSessionBooking = require("../models/GuidanceSessionBooking");
const T = require("../utils/bookingTime");
const ProfessionalPayout = require("../models/ProfessionalPayout");
const { getCommissionPercent } = require("../utils/professionalPayout");
const { split, halfPercent } = require("../utils/sessionFees");

const uid = (req) => req.user._id || req.user.id; // JWT payload carries `id`
const DURATIONS = ProfessionalAvailability.schema.path("sessionDurationMin").options.enum;
const GAPS = ProfessionalAvailability.schema.path("bufferTimeMin").options.enum;
const PRICE = ProfessionalAvailability.schema.path("sessionPriceInr").options; // { min, max }
const MAX_WINDOWS_PER_DAY = 3;
const MAX_BLOCKED_DATES = 60;
const BLOCK_AHEAD_DAYS = 90;

class InputError extends Error {}

/** Students can book only once payout details are verified; the Schedule tab says so. */
const payoutStatusOf = async (userId) => (await ProfessionalPayout.findOne({ userId }).select("status").lean())?.status || "not_added";

/** Platform fee on the current price: what the student pays and what the professional gets. */
async function feesFor(config) {
  const pct = await getCommissionPercent();
  return { platformFeePercent: halfPercent(pct), ...(config?.sessionPriceInr ? split(config.sessionPriceInr, pct) : {}) };
}

/** Schedule in the app's shape: every day, windows as "HH:mm". */
function shapeConfig(config) {
  const windows = T.windowsByDay(config?.weeklySchedule);
  return {
    weeklySchedule: T.SCHEDULE_DAYS.map((day) => ({
      day,
      windows: windows[day].map(([s, e]) => ({ start: T.toHHMM(s), end: T.toHHMM(e) })),
    })),
    sessionDurationMin: config?.sessionDurationMin || 30,
    bufferTimeMin: config?.bufferTimeMin ?? 15,
    maxSessionsPerDay: config?.maxSessionsPerDay || 4,
    sessionPriceInr: config?.sessionPriceInr ?? null,
    acceptingBookings: config ? config.acceptingBookings !== false : true,
    blockedDates: [...(config?.blockedDates || [])].filter((d) => d >= T.dayKey(new Date())).sort(),
  };
}

async function preview(config, userId, now = new Date()) {
  const bookings = await GuidanceSessionBooking.find({ professionalUserId: userId, status: { $in: GuidanceSessionBooking.ACTIVE_STATUSES } })
    .select("startAt durationMin")
    .lean();
  return T.generateSlots(config, bookings, now, { days: 7 }).map((d) => ({
    date: d.date,
    weekday: d.weekday,
    count: d.slots.length,
    first: d.slots[0] ? T.timeLabel(d.slots[0].minutes) : null,
  }));
}

function options() {
  return { durations: DURATIONS, gaps: GAPS, earliest: T.toHHMM(T.EARLIEST_MIN), latest: T.toHHMM(T.LATEST_MIN), maxWindowsPerDay: MAX_WINDOWS_PER_DAY, blockAheadDays: BLOCK_AHEAD_DAYS, price: { min: PRICE.min, max: PRICE.max } };
}

/** GET /api/availability */
exports.getAvailability = async (req, res) => {
  try {
    const userId = uid(req);
    const config = await ProfessionalAvailability.findOne({ userId }).lean();
    res.json({
      success: true,
      data: { config: shapeConfig(config), hasSchedule: T.hasWeeklyWindows(config), hasPrice: !!config?.sessionPriceInr, payoutStatus: await payoutStatusOf(userId), fees: await feesFor(config), preview: await preview(config, userId), options: options() },
    });
  } catch (err) {
    console.error("getAvailability error:", err);
    res.status(500).json({ success: false, message: "Could not load your session times." });
  }
};

function parseSchedule(input) {
  if (!Array.isArray(input)) throw new InputError("Send the weekly schedule.");
  const byDay = new Map(input.map((d) => [d?.day, d]));
  return T.SCHEDULE_DAYS.map((day) => {
    const raw = Array.isArray(byDay.get(day)?.windows) ? byDay.get(day).windows : [];
    if (raw.length > MAX_WINDOWS_PER_DAY) throw new InputError(`${day}: up to ${MAX_WINDOWS_PER_DAY} time windows.`);
    const windows = raw
      .map((w) => {
        const s = T.parseTime(w?.start);
        const e = T.parseTime(w?.end);
        if (s === null || e === null) throw new InputError(`${day}: choose a start and end time.`);
        if (e <= s) throw new InputError(`${day}: the end time must be after the start time.`);
        if (s < T.EARLIEST_MIN || e > T.LATEST_MIN) throw new InputError(`${day}: times must be between ${T.timeLabel(T.EARLIEST_MIN)} and ${T.timeLabel(T.LATEST_MIN)}.`);
        return [s, e];
      })
      .sort((a, b) => a[0] - b[0]);
    for (let i = 1; i < windows.length; i++) {
      if (windows[i][0] < windows[i - 1][1]) throw new InputError(`${day}: time windows overlap.`);
    }
    return { day, isAvailable: windows.length > 0, periods: windows.map(([s, e]) => ({ startTime: T.toHHMM(s), endTime: T.toHHMM(e) })) };
  });
}

/** PUT /api/availability { weeklySchedule, sessionDurationMin, bufferTimeMin, maxSessionsPerDay, sessionPriceInr, acceptingBookings, blockedDates } */
exports.saveAvailability = async (req, res) => {
  try {
    const body = req.body || {};
    const set = {};
    if (body.weeklySchedule !== undefined) set.weeklySchedule = parseSchedule(body.weeklySchedule);
    if (body.sessionDurationMin !== undefined) {
      if (!DURATIONS.includes(Number(body.sessionDurationMin))) throw new InputError(`Session length must be ${DURATIONS.join(", ")} minutes.`);
      set.sessionDurationMin = Number(body.sessionDurationMin);
    }
    if (body.bufferTimeMin !== undefined) {
      if (!GAPS.includes(Number(body.bufferTimeMin))) throw new InputError(`Break between sessions must be ${GAPS.join(", ")} minutes.`);
      set.bufferTimeMin = Number(body.bufferTimeMin);
    }
    if (body.maxSessionsPerDay !== undefined) {
      const n = Number(body.maxSessionsPerDay);
      if (!Number.isInteger(n) || n < 1 || n > 12) throw new InputError("Sessions per day must be from 1 to 12.");
      set.maxSessionsPerDay = n;
    }
    if (body.sessionPriceInr !== undefined) {
      const raw = String(body.sessionPriceInr ?? "").replace(/[₹,\s]/g, "");
      const price = Number(raw);
      if (!raw || !Number.isInteger(price) || price < PRICE.min || price > PRICE.max) {
        throw new InputError(`Set a session price in whole rupees, from ₹${PRICE.min} to ₹${PRICE.max.toLocaleString("en-IN")}.`);
      }
      set.sessionPriceInr = price;
    }
    if (body.acceptingBookings !== undefined) set.acceptingBookings = Boolean(body.acceptingBookings);
    if (body.blockedDates !== undefined) {
      if (!Array.isArray(body.blockedDates)) throw new InputError("Send days off as a list.");
      const today = T.dayKey(new Date());
      const last = T.dayKey(new Date(Date.now() + BLOCK_AHEAD_DAYS * 86400000));
      if (body.blockedDates.some((d) => !T.isDayKey(d))) throw new InputError("A day off is not a valid date.");
      const dates = [...new Set(body.blockedDates)].filter((d) => d >= today).sort(); // past days are dropped
      if (dates.some((d) => d > last)) throw new InputError(`Days off can be set up to ${BLOCK_AHEAD_DAYS} days ahead.`);
      if (dates.length > MAX_BLOCKED_DATES) throw new InputError(`Up to ${MAX_BLOCKED_DATES} days off at a time.`);
      set.blockedDates = dates;
    }

    const userId = uid(req);
    const config = await ProfessionalAvailability.findOneAndUpdate(
      { userId },
      { $set: set, $setOnInsert: { userId, userRole: req.user.role } },
      { upsert: true, new: true, runValidators: true }
    ).lean();
    res.json({
      success: true,
      data: { config: shapeConfig(config), hasSchedule: T.hasWeeklyWindows(config), hasPrice: !!config?.sessionPriceInr, payoutStatus: await payoutStatusOf(userId), fees: await feesFor(config), preview: await preview(config, userId), options: options() },
      message: "Session times saved. Sessions already booked are not changed.",
    });
  } catch (err) {
    if (err instanceof InputError) return res.status(400).json({ success: false, message: err.message });
    console.error("saveAvailability error:", err);
    res.status(500).json({ success: false, message: "Could not save your session times." });
  }
};
