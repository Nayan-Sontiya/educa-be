// utils/bookingTime.js — times for guidance sessions. Everything is in India Standard Time (UTC+5:30),
// whatever the server's own timezone is. Weekly windows are stored as "HH:mm" (24-hour).

const IST_OFFSET_MIN = 330;
const DAY_MS = 24 * 60 * 60 * 1000;
const WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const SCHEDULE_DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];

/** How far ahead students can book, and the minimum notice before a session starts. */
const BOOKING_WINDOW_DAYS = 14;
const MIN_NOTICE_MIN = 120;
/** Unanswered requests expire after this long (or 1 hour before the session, if sooner). */
const RESPONSE_HOURS = 48;
/** Windows must fall inside this part of the day. */
const EARLIEST_MIN = 6 * 60;
const LATEST_MIN = 23 * 60;

const pad = (n) => String(n).padStart(2, "0");

/** IST calendar parts of an instant. */
function istParts(date) {
  const t = new Date(new Date(date).getTime() + IST_OFFSET_MIN * 60000);
  return { y: t.getUTCFullYear(), m: t.getUTCMonth() + 1, d: t.getUTCDate(), weekday: WEEKDAYS[t.getUTCDay()], minutes: t.getUTCHours() * 60 + t.getUTCMinutes() };
}

/** "YYYY-MM-DD" of the IST day containing `date`. */
function dayKey(date) {
  const p = istParts(date);
  return `${p.y}-${pad(p.m)}-${pad(p.d)}`;
}

/** The instant of `minutes` past IST midnight on day "YYYY-MM-DD". */
function istToDate(key, minutes) {
  const [y, m, d] = key.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d, 0, minutes) - IST_OFFSET_MIN * 60000);
}

function isDayKey(v) {
  if (typeof v !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(v)) return false;
  return dayKey(istToDate(v, 12 * 60)) === v;
}

/** "17:30" or legacy "05:30 PM" → minutes past midnight; null when not a time. */
function parseTime(value) {
  const s = String(value || "").trim().toUpperCase();
  let m = s.match(/^(\d{1,2}):(\d{2})$/);
  if (m) {
    const h = Number(m[1]);
    const min = Number(m[2]);
    return h < 24 && min < 60 ? h * 60 + min : null;
  }
  m = s.match(/^(\d{1,2}):(\d{2})\s*(AM|PM)$/);
  if (!m) return null;
  let h = Number(m[1]) % 12;
  const min = Number(m[2]);
  if (Number(m[1]) > 12 || min >= 60) return null;
  if (m[3] === "PM") h += 12;
  return h * 60 + min;
}

const toHHMM = (minutes) => `${pad(Math.floor(minutes / 60))}:${pad(minutes % 60)}`;

/** "5:30 PM" */
function timeLabel(minutes) {
  const h = Math.floor(minutes / 60);
  const h12 = h % 12 || 12;
  return `${h12}:${pad(minutes % 60)} ${h < 12 ? "AM" : "PM"}`;
}

/** Weekly schedule → { Monday: [[start, end], ...], ... } in minutes, sorted; invalid windows dropped. */
function windowsByDay(weeklySchedule) {
  const out = Object.fromEntries(SCHEDULE_DAYS.map((d) => [d, []]));
  for (const day of weeklySchedule || []) {
    if (!out[day.day] || day.isAvailable === false) continue;
    for (const p of day.periods || []) {
      const start = parseTime(p.startTime);
      const end = parseTime(p.endTime);
      if (start !== null && end !== null && end > start) out[day.day].push([start, end]);
    }
    out[day.day].sort((a, b) => a[0] - b[0]);
  }
  return out;
}

/**
 * Bookable slot start times.
 * config: availability document; bookings: the professional's active bookings ({ startAt, durationMin });
 * returns [{ date: "YYYY-MM-DD", weekday, slots: [{ startAt: Date, minutes }] }] for every day in the window.
 */
function generateSlots(config, bookings, now = new Date(), { days = BOOKING_WINDOW_DAYS } = {}) {
  const result = [];
  if (!config) return result;
  const duration = config.sessionDurationMin || 30;
  const gap = config.bufferTimeMin || 0;
  const maxPerDay = config.maxSessionsPerDay || 6;
  const blocked = new Set(config.blockedDates || []);
  const windows = windowsByDay(config.weeklySchedule);
  const earliest = now.getTime() + MIN_NOTICE_MIN * 60000;
  const taken = (bookings || []).map((b) => [new Date(b.startAt).getTime(), new Date(b.startAt).getTime() + (b.durationMin || duration) * 60000]);

  for (let i = 0; i < days; i++) {
    const key = dayKey(new Date(now.getTime() + i * DAY_MS));
    const weekday = istParts(istToDate(key, 12 * 60)).weekday;
    const day = { date: key, weekday, slots: [] };
    result.push(day);
    if (config.acceptingBookings === false || blocked.has(key)) continue;
    const dayStart = istToDate(key, 0).getTime();
    const bookedToday = taken.filter(([s]) => s >= dayStart && s < dayStart + DAY_MS).length;
    if (bookedToday >= maxPerDay) continue;
    for (const [start, end] of windows[weekday]) {
      for (let m = start; m + duration <= end; m += duration + gap) {
        const s = istToDate(key, m).getTime();
        const e = s + duration * 60000;
        if (s < earliest) continue;
        if (taken.some(([ts, te]) => s < te && ts < e)) continue;
        day.slots.push({ startAt: new Date(s), minutes: m });
      }
    }
  }
  return result;
}

/** Whether `startAt` is one of the generated slots right now. */
function isBookable(config, bookings, startAt, now = new Date()) {
  const t = new Date(startAt).getTime();
  if (Number.isNaN(t)) return false;
  return generateSlots(config, bookings, now).some((d) => d.slots.some((s) => s.startAt.getTime() === t));
}

function hasWeeklyWindows(config) {
  return Object.values(windowsByDay(config?.weeklySchedule)).some((w) => w.length > 0);
}

/** "Sat, 20 Dec · 5:30 PM" */
function sessionLabel(startAt) {
  const p = istParts(startAt);
  const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  return `${p.weekday.slice(0, 3)}, ${p.d} ${months[p.m - 1]} · ${timeLabel(p.minutes)}`;
}

module.exports = {
  IST_OFFSET_MIN,
  SCHEDULE_DAYS,
  BOOKING_WINDOW_DAYS,
  MIN_NOTICE_MIN,
  RESPONSE_HOURS,
  EARLIEST_MIN,
  LATEST_MIN,
  istParts,
  dayKey,
  istToDate,
  isDayKey,
  parseTime,
  toHHMM,
  timeLabel,
  windowsByDay,
  generateSlots,
  isBookable,
  hasWeeklyWindows,
  sessionLabel,
};
