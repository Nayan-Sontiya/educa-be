// utils/bookingService.js — guidance sessions between students and industry experts / counsellors.
// A student requests an open time slot → the professional accepts (sharing a video call link) or declines.
// Either side can cancel before the start; the professional marks the session done afterwards.
// Unanswered requests expire. Every session has the price the professional set; online payment comes later,
// so new bookings stay "payment pending" and the student gets the video link only once paid.
const mongoose = require("mongoose");
const GuidanceSessionBooking = require("../models/GuidanceSessionBooking");
const ProfessionalAvailability = require("../models/ProfessionalAvailability");
const IndustryExpert = require("../models/IndustryExpert");
const Counsellor = require("../models/Counsellor");
const User = require("../models/User");
const StudentAcademicProfile = require("../models/StudentAcademicProfile");
const { shortName, CLASS_TEXT } = require("./profileReviews");
const { createMeeting, removeMeeting, MeetError } = require("./meetService");
const T = require("./bookingTime");
const ProfessionalPayout = require("../models/ProfessionalPayout");
const { getCommissionPercent } = require("./professionalPayout");
const { split } = require("./sessionFees");

/** Students can book only once Razorpay has verified where to pay the professional (payout details). */
const payoutReady = (userId) => ProfessionalPayout.exists({ userId, status: "verified" }).then(Boolean);

const { ACTIVE_STATUSES } = GuidanceSessionBooking;
/** URL kind ↔ stored professionalType */
const KINDS = { expert: "industry_expert", counsellor: "counsellor" };
const KIND_OF = { industry_expert: "expert", counsellor: "counsellor" };
const MODELS = { industry_expert: IndustryExpert, counsellor: Counsellor };
const ROLE_TYPES = { industry_expert: "industry_expert", counsellor: "counsellor" };

/** A student may hold this many active requests / sessions at once (all professionals together). */
const MAX_ACTIVE_PER_STUDENT = 3;
const TOPIC_MAX = 100;
const MESSAGE_MIN = 10;
const MESSAGE_MAX = 1000;
const NOTE_MAX = 500;

class BookingError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

const oid = (v) => new mongoose.Types.ObjectId(String(v));
const lockFor = (professionalId, startAt) => `${professionalId}|${new Date(startAt).toISOString()}`;
const endOf = (b) => new Date(new Date(b.startAt).getTime() + b.durationMin * 60000);

/** Pending requests nobody answered in time become Expired and free their slot. */
async function expireStale(now = new Date()) {
  await GuidanceSessionBooking.updateMany(
    { status: "Pending", expiresAt: { $lte: now } },
    { $set: { status: "Expired" }, $unset: { slotLock: 1 } }
  );
}

/** The verified professional a student wants to book, or a 404. */
async function findBookable(kind, id) {
  const type = KINDS[kind];
  if (!type || !mongoose.isValidObjectId(id)) throw new BookingError(404, "Not found.");
  const prof = await MODELS[type].findOne({ _id: id, verificationStatus: "Verified" }).lean();
  if (!prof) throw new BookingError(404, "Not found.");
  return { type, prof };
}

/** The logged-in expert's / counsellor's own profile. */
async function ownProfile(user) {
  const type = ROLE_TYPES[user.role];
  const userId = user._id || user.id;
  const prof = type ? await MODELS[type].findOne({ userId }).lean() : null;
  if (!prof) throw new BookingError(404, "Profile not found.");
  return { type, prof, userId };
}

const activeBookingsOf = (professionalId) =>
  GuidanceSessionBooking.find({ professionalId, status: { $in: ACTIVE_STATUSES } }).select("startAt durationMin").lean();

/** GET slots: the professional's open times for the next two weeks. */
async function slotsFor(kind, id, now = new Date()) {
  await expireStale(now);
  const { type, prof } = await findBookable(kind, id);
  const [config, paid] = await Promise.all([ProfessionalAvailability.findOne({ userId: prof.userId }).lean(), payoutReady(prof.userId)]);
  // No price set (there are no free sessions) or nowhere to pay them yet = not bookable.
  const days = (config?.sessionPriceInr && paid ? T.generateSlots(config, await activeBookingsOf(prof._id), now) : []).map((d) => ({
    date: d.date,
    weekday: d.weekday,
    slots: d.slots.map((s) => ({ startAt: s.startAt, label: T.timeLabel(s.minutes) })),
  }));
  const total = days.reduce((n, d) => n + d.slots.length, 0);
  const priceInr = config?.sessionPriceInr || null;
  const fees = priceInr ? split(priceInr, await getCommissionPercent()) : null;
  let message = "";
  if (!priceInr || !paid) message = `${prof.fullName} isn't taking bookings yet.`;
  else if (!config || !T.hasWeeklyWindows(config)) message = `${prof.fullName} hasn't set their session times yet.`;
  else if (config.acceptingBookings === false) message = `${prof.fullName} isn't taking new sessions right now.`;
  else if (!total) message = `No open times in the next ${T.BOOKING_WINDOW_DAYS} days. Please check again later.`;
  return {
    professional: { kind: KIND_OF[type], id: prof._id, name: prof.fullName, photo: prof.profilePhoto || "" },
    durationMin: config?.sessionDurationMin || 30,
    priceInr,
    // What the student pays: the professional's price plus half of UtthanAI's commission.
    platformFeeInr: fees?.platformFeeInr ?? null,
    studentPaysInr: fees?.studentPaysInr ?? null,
    days,
    total,
    message,
    rules: { minNoticeHours: T.MIN_NOTICE_MIN / 60, responseHours: T.RESPONSE_HOURS, maxActive: MAX_ACTIVE_PER_STUDENT },
  };
}

/** POST: a student requests a slot. body { kind, professionalId, startAt, topic, message } */
async function createBooking(studentUserId, body = {}, now = new Date()) {
  await expireStale(now);
  const { type, prof } = await findBookable(body.kind, body.professionalId);
  const topic = String(body.topic || "").trim();
  const message = String(body.message || "").trim();
  if (!topic) throw new BookingError(400, "Add what you'd like to talk about.");
  if (topic.length > TOPIC_MAX) throw new BookingError(400, `Keep the topic under ${TOPIC_MAX} characters.`);
  if (message.length < MESSAGE_MIN) throw new BookingError(400, "Tell them a little more about what you need (at least 10 characters).");
  if (message.length > MESSAGE_MAX) throw new BookingError(400, `Keep the message under ${MESSAGE_MAX} characters.`);
  const startAt = new Date(body.startAt);
  if (Number.isNaN(startAt.getTime())) throw new BookingError(400, "Choose a time.");

  const studentId = oid(studentUserId);
  const mine = await GuidanceSessionBooking.find({ studentId, status: { $in: ACTIVE_STATUSES }, startAt: { $gt: now } }).select("professionalId").lean();
  if (mine.some((b) => String(b.professionalId) === String(prof._id))) {
    throw new BookingError(409, `You already have a session request with ${prof.fullName}. Cancel it first to pick another time.`);
  }
  if (mine.length >= MAX_ACTIVE_PER_STUDENT) {
    throw new BookingError(409, `You can have up to ${MAX_ACTIVE_PER_STUDENT} upcoming sessions or requests at a time.`);
  }

  const config = await ProfessionalAvailability.findOne({ userId: prof.userId }).lean();
  if (!config?.sessionPriceInr || !(await payoutReady(prof.userId))) throw new BookingError(409, `${prof.fullName} isn't taking bookings yet.`);
  if (!T.isBookable(config, await activeBookingsOf(prof._id), startAt, now)) {
    throw new BookingError(409, "That time is no longer free. Please choose another time.");
  }

  const expiresAt = new Date(Math.min(now.getTime() + T.RESPONSE_HOURS * 3600000, startAt.getTime() - 3600000));
  try {
    const booking = await GuidanceSessionBooking.create({
      studentId,
      professionalType: type,
      professionalId: prof._id,
      professionalUserId: prof.userId,
      startAt,
      durationMin: config.sessionDurationMin || 30,
      priceInr: config.sessionPriceInr,
      paymentStatus: "Pending",
      topic,
      message,
      status: "Pending",
      expiresAt,
      slotLock: lockFor(prof._id, startAt),
    });
    return booking;
  } catch (err) {
    if (err?.code === 11000) throw new BookingError(409, "That time was just taken. Please choose another time.");
    throw err;
  }
}

async function loadBooking(id) {
  if (!mongoose.isValidObjectId(id)) throw new BookingError(404, "Session not found.");
  const b = await GuidanceSessionBooking.findById(id);
  if (!b) throw new BookingError(404, "Session not found.");
  return b;
}

/** PUT cancel by the student: a pending request or an accepted session that hasn't started. */
async function cancelByStudent(studentUserId, id, body = {}, now = new Date()) {
  await expireStale(now);
  const b = await loadBooking(id);
  if (String(b.studentId) !== String(studentUserId)) throw new BookingError(404, "Session not found.");
  if (!ACTIVE_STATUSES.includes(b.status) || b.startAt <= now) throw new BookingError(400, "This session can no longer be cancelled.");
  const reason = String(body.reason || "").trim().slice(0, NOTE_MAX);
  Object.assign(b, { status: "Cancelled", cancelledBy: "student", cancelReason: reason, cancelledAt: now, slotLock: undefined });
  await b.save();
  removeMeeting(b.meetEventId);
  return b;
}

/** Bookings that belong to the logged-in professional. */
async function loadOwn(user, id) {
  const { userId } = await ownProfile(user);
  const b = await loadBooking(id);
  if (String(b.professionalUserId) !== String(userId)) throw new BookingError(404, "Session not found.");
  return b;
}

/**
 * PUT respond: { decision: "accept" | "decline", note }.
 * Accepting creates the Google Meet link automatically (professionals no longer type one); if Google
 * can't make it, the request stays waiting so they can try again.
 */
async function respond(user, id, body = {}, now = new Date()) {
  await expireStale(now);
  const b = await loadOwn(user, id);
  if (b.status !== "Pending") throw new BookingError(400, b.status === "Expired" ? "This request has expired." : "This request was already answered.");
  const note = String(body.note || "").trim();
  if (note.length > NOTE_MAX) throw new BookingError(400, `Keep the note under ${NOTE_MAX} characters.`);
  if (body.decision === "accept") {
    let meeting;
    try {
      // The professional is a guest on the calendar event (no email is sent); the student is added once paid.
      const pro = await User.findById(b.professionalUserId).select("email").lean();
      meeting = await createMeeting({ requestId: b._id, startAt: b.startAt, durationMin: b.durationMin, guestEmails: [pro?.email] });
    } catch (err) {
      if (err instanceof MeetError) throw new BookingError(err.status, err.message);
      throw err;
    }
    // Only if nobody answered it meanwhile (e.g. a double tap), so one request never gets two links.
    const set = { status: "Accepted", meetingLink: meeting.meetingUri, meetEventId: meeting.eventId, responseNote: note, respondedAt: now };
    const done = await GuidanceSessionBooking.updateOne({ _id: b._id, status: "Pending" }, { $set: set });
    if (!done.modifiedCount) {
      removeMeeting(meeting.eventId);
      throw new BookingError(400, "This request was already answered.");
    }
    return GuidanceSessionBooking.findById(b._id);
  } else if (body.decision === "decline") {
    Object.assign(b, { status: "Rejected", responseNote: note, respondedAt: now, slotLock: undefined });
  } else {
    throw new BookingError(400, "Choose accept or decline.");
  }
  await b.save();
  return b;
}

/** PUT cancel by the professional: an accepted session before it starts; a reason is required. */
async function cancelByProfessional(user, id, body = {}, now = new Date()) {
  const b = await loadOwn(user, id);
  if (b.status !== "Accepted" || b.startAt <= now) throw new BookingError(400, "Only upcoming accepted sessions can be cancelled.");
  const reason = String(body.reason || "").trim();
  if (!reason) throw new BookingError(400, "Tell the student why you are cancelling.");
  if (reason.length > NOTE_MAX) throw new BookingError(400, `Keep the reason under ${NOTE_MAX} characters.`);
  Object.assign(b, { status: "Cancelled", cancelledBy: "professional", cancelReason: reason, cancelledAt: now, slotLock: undefined });
  await b.save();
  removeMeeting(b.meetEventId);
  return b;
}

/** PUT complete: an accepted session whose start time has passed. */
async function complete(user, id, now = new Date()) {
  const b = await loadOwn(user, id);
  if (b.status !== "Accepted") throw new BookingError(400, "Only accepted sessions can be marked as done.");
  if (b.startAt > now) throw new BookingError(400, "You can mark the session as done once it has started.");
  if (!isSettled(b)) throw new BookingError(400, "The student hasn't paid for this session yet.");
  Object.assign(b, { status: "Completed", completedAt: now, slotLock: undefined });
  await b.save();
  return b;
}

// ----- What each side sees -----

/**
 * Price shown on a booking. Until it is paid (Story 19) the fee uses today's commission.
 * side "student": what they pay; side "professional": what they get.
 */
function paymentOf(b, pct, side) {
  if (!b.priceInr) return null; // older free bookings
  const f = split(b.priceInr, pct);
  return {
    amountInr: side === "student" ? f.studentPaysInr : f.professionalGetsInr,
    sessionPriceInr: f.sessionPriceInr,
    platformFeeInr: f.platformFeeInr,
    status: b.paymentStatus || "Pending",
  };
}

function baseShape(b, now, pct, side) {
  return {
    bookingId: b._id,
    startAt: b.startAt,
    endAt: endOf(b),
    label: T.sessionLabel(b.startAt),
    durationMin: b.durationMin,
    topic: b.topic,
    message: b.message,
    status: b.status,
    responseNote: b.responseNote || "",
    cancelledBy: b.cancelledBy || null,
    cancelReason: b.cancelReason || "",
    expiresAt: b.status === "Pending" ? b.expiresAt : null,
    createdAt: b.createdAt,
    hasEnded: endOf(b) <= now,
    payment: paymentOf(b, pct, side),
  };
}

/** Free (older) or paid: the session can go ahead. */
const isSettled = (b) => !b.priceInr || b.paymentStatus === "Paid";

async function shapeForStudent(bookings, now = new Date()) {
  const pct = await getCommissionPercent();
  const byType = { industry_expert: [], counsellor: [] };
  for (const b of bookings) byType[b.professionalType].push(b.professionalId);
  const people = {};
  for (const [type, ids] of Object.entries(byType)) {
    if (!ids.length) continue;
    const docs = await MODELS[type].find({ _id: { $in: ids } }).select("fullName profilePhoto headline").lean();
    for (const d of docs) people[String(d._id)] = d;
  }
  return bookings.map((b) => {
    const p = people[String(b.professionalId)] || {};
    return {
      ...baseShape(b, now, pct, "student"),
      professional: { kind: KIND_OF[b.professionalType], id: b.professionalId, name: p.fullName || "Removed profile", removed: !p.fullName, photo: p.profilePhoto || "", headline: p.headline || "" },
      // The video link is shared once the session is paid for.
      meetingLink: b.status === "Accepted" && isSettled(b) ? b.meetingLink : "",
      canCancel: ACTIVE_STATUSES.includes(b.status) && b.startAt > now,
    };
  });
}

async function shapeForProfessional(bookings, now = new Date()) {
  const pct = await getCommissionPercent();
  const ids = [...new Set(bookings.map((b) => String(b.studentId)))];
  const [users, academics] = await Promise.all([
    User.find({ _id: { $in: ids } }).select("name").lean(),
    StudentAcademicProfile.find({ userId: { $in: ids } }).select("userId classLevel").lean(),
  ]);
  const names = Object.fromEntries(users.map((u) => [String(u._id), u.name]));
  const classes = Object.fromEntries(academics.map((a) => [String(a.userId), CLASS_TEXT[a.classLevel] || ""]));
  return bookings.map((b) => ({
    ...baseShape(b, now, pct, "professional"),
    // Students are minors: first name and initial only; no contact details.
    student: { name: shortName(names[String(b.studentId)]), classText: classes[String(b.studentId)] || "" },
    meetingLink: b.meetingLink || "",
    canRespond: b.status === "Pending",
    canCancel: b.status === "Accepted" && b.startAt > now,
    canComplete: b.status === "Accepted" && b.startAt <= now && isSettled(b),
  }));
}

const LIST_LIMIT = 50;

/** Student: upcoming (active, not ended) or past (everything else). */
async function listForStudent(studentUserId, scope, now = new Date()) {
  await expireStale(now);
  const studentId = oid(studentUserId);
  const upcoming = scope !== "past";
  // A session that has started stays under Upcoming for 90 minutes (it may still be running).
  const cutoff = new Date(now.getTime() - 90 * 60000);
  const query = upcoming
    ? { studentId, status: { $in: ACTIVE_STATUSES }, startAt: { $gt: cutoff } }
    : { studentId, $or: [{ status: { $nin: ACTIVE_STATUSES } }, { startAt: { $lte: cutoff } }] };
  const docs = await GuidanceSessionBooking.find(query).sort({ startAt: upcoming ? 1 : -1 }).limit(LIST_LIMIT).lean();
  return shapeForStudent(docs, now);
}

/** Professional: requests (pending), upcoming (accepted, not marked done), past (answered / finished). */
async function listForProfessional(user, scope, now = new Date()) {
  await expireStale(now);
  const { userId } = await ownProfile(user);
  const professionalUserId = oid(userId);
  let query;
  let sort;
  if (scope === "requests") {
    query = { professionalUserId, status: "Pending" };
    sort = { startAt: 1 };
  } else if (scope === "past") {
    query = { professionalUserId, status: { $in: ["Rejected", "Cancelled", "Expired", "Completed"] } };
    sort = { startAt: -1 };
  } else {
    query = { professionalUserId, status: "Accepted" };
    sort = { startAt: 1 };
  }
  const docs = await GuidanceSessionBooking.find(query).sort(sort).limit(LIST_LIMIT).lean();
  return shapeForProfessional(docs, now);
}

/** Counts for the professional's dashboard. */
async function professionalCounts(professionalUserId, now = new Date()) {
  await expireStale(now);
  const id = oid(professionalUserId);
  const [pending, upcoming, completed, config, payout] = await Promise.all([
    GuidanceSessionBooking.countDocuments({ professionalUserId: id, status: "Pending" }),
    GuidanceSessionBooking.countDocuments({ professionalUserId: id, status: "Accepted" }),
    GuidanceSessionBooking.countDocuments({ professionalUserId: id, status: "Completed" }),
    ProfessionalAvailability.findOne({ userId: id }).lean(),
    ProfessionalPayout.findOne({ userId: id }).select("status").lean(),
  ]);
  return { pendingRequests: pending, upcomingSessions: upcoming, completedSessions: completed, hasSchedule: T.hasWeeklyWindows(config), hasPrice: !!config?.sessionPriceInr, payoutStatus: payout?.status || "not_added", acceptingBookings: config ? config.acceptingBookings !== false : true };
}

module.exports = {
  BookingError,
  KINDS,
  MAX_ACTIVE_PER_STUDENT,
  payoutReady,
  expireStale,
  slotsFor,
  createBooking,
  cancelByStudent,
  respond,
  cancelByProfessional,
  complete,
  shapeForStudent,
  shapeForProfessional,
  listForStudent,
  listForProfessional,
  professionalCounts,
};
