// User Story 9: Guidance session booking — professionals set weekly session times; students see real free
// times (IST) and request one; the professional accepts (with a call link) or declines; either side can cancel;
// unanswered requests expire; slots can't be double-booked. Prices and payment: see 14-sessionPricing.
const { test, before, after, describe } = require("node:test");
const assert = require("node:assert/strict");
const h = require("../helpers/harness");
const T = require("../../utils/bookingTime");

const ALL_DAY = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"].map((day) => ({ day, windows: [{ start: "06:00", end: "23:00" }] }));

let seq = 0;
async function professional(kind = "expert", { verified = true, schedule = ALL_DAY, extra = {} } = {}) {
  const role = kind === "expert" ? "industry_expert" : "counsellor";
  const u = await h.createUser(role, { name: kind === "expert" ? "Anil Rao" : "Dr. Neha Kapoor" });
  const base = { userId: u.user._id, fullName: u.user.name, email: `pro${Date.now()}${seq++}@test.local`, phone: "9999999999", city: "Pune", state: "Maharashtra", bio: "Helping students.", verificationStatus: verified ? "Verified" : "Pending" };
  const doc =
    kind === "expert"
      ? await h.model("IndustryExpert").create({ ...base, jobTitle: "Engineer", company: "X", industry: "Software", professionId: "software_development", primaryExpertise: "Code", yearsOfExperience: 5 })
      : await h.model("Counsellor").create({ ...base, counsellorTypes: ["Career Counsellor"], specialisations: ["Career Guidance"], qualification: "M.A.", yearsOfExperience: 5, languages: ["Hindi"] });
  await h.verifyPayout(u.user);
  if (schedule) {
    const r = await h.put("/api/availability", { weeklySchedule: schedule, sessionDurationMin: 30, bufferTimeMin: 0, maxSessionsPerDay: 12, sessionPriceInr: 500, ...extra }, { token: u.token });
    assert.equal(r.status, 200, JSON.stringify(r.data));
  }
  return { ...u, doc, kind };
}

async function student(name = "Riya Sharma") {
  return h.createUser("student", { name });
}

const slots = async (s, p) => {
  const r = await h.get(`/api/bookings/slots/${p.kind}/${p.doc._id}`, { token: s.token });
  assert.equal(r.status, 200, JSON.stringify(r.data));
  return r.data.data;
};
const allStarts = (d) => d.days.flatMap((day) => day.slots.map((x) => x.startAt));
const book = (s, p, startAt, extra = {}) =>
  h.post("/api/bookings", { kind: p.kind, professionalId: p.doc._id, startAt, topic: "Choosing a stream", message: "I am confused between PCM and PCB.", ...extra }, { token: s.token });
const requests = async (p, scope = "requests") => (await h.get(`/api/bookings/professional?scope=${scope}`, { token: p.token })).data;

describe("Guidance session booking", () => {
  before(() => h.start({ seeds: [] }));
  after(h.stop);

  test("IST slot maths: windows, gaps, notice, taken slots and the daily limit", () => {
    const now = T.istToDate("2026-12-21", 9 * 60); // Monday 09:00 IST
    const config = {
      sessionDurationMin: 30,
      bufferTimeMin: 15,
      maxSessionsPerDay: 2,
      weeklySchedule: [{ day: "Monday", periods: [{ startTime: "10:00", endTime: "12:00" }] }, { day: "Tuesday", periods: [{ startTime: "05:00 PM", endTime: "06:00 PM" }] }],
      blockedDates: ["2026-12-29"],
    };
    const days = T.generateSlots(config, [], now);
    assert.equal(days.length, 14);
    assert.equal(days[0].weekday, "Monday");
    // 10:00, 10:45 are inside the 2-hour notice; 11:30 ends at 12:00.
    assert.deepEqual(days[0].slots.map((s) => T.timeLabel(s.minutes)), ["11:30 AM"]);
    assert.deepEqual(days[1].slots.map((s) => T.timeLabel(s.minutes)), ["5:00 PM"]); // legacy "05:00 PM" format still read
    assert.equal(days[1].slots[0].startAt.toISOString(), "2026-12-22T11:30:00.000Z"); // 17:00 IST
    assert.equal(days.find((d) => d.date === "2026-12-28").slots.length, 3); // next Monday: 10:00, 10:45, 11:30
    assert.equal(days.find((d) => d.date === "2026-12-29").slots.length, 0); // day off
    // A booking at 10:45 on the 28th blocks only that slot; two bookings reach the daily limit.
    const one = [{ startAt: T.istToDate("2026-12-28", 10 * 60 + 45), durationMin: 30 }];
    assert.deepEqual(T.generateSlots(config, one, now).find((d) => d.date === "2026-12-28").slots.map((s) => s.minutes), [600, 690]);
    const two = [...one, { startAt: T.istToDate("2026-12-28", 600), durationMin: 30 }];
    assert.equal(T.generateSlots(config, two, now).find((d) => d.date === "2026-12-28").slots.length, 0);
    assert.equal(T.generateSlots({ ...config, acceptingBookings: false }, [], now).every((d) => !d.slots.length), true);
    assert.equal(T.sessionLabel(T.istToDate("2026-12-28", 17 * 60 + 30)), "Mon, 28 Dec · 5:30 PM");
  });

  test("Saving session times is validated; new professionals start with no times", async () => {
    const p = await professional("expert", { schedule: null });
    const empty = (await h.get("/api/availability", { token: p.token })).data.data;
    assert.equal(empty.hasSchedule, false);
    assert.equal(empty.preview.every((d) => d.count === 0), true);
    const bad = async (body, re) => {
      const r = await h.put("/api/availability", body, { token: p.token });
      assert.equal(r.status, 400, JSON.stringify(body));
      assert.match(r.data.message, re);
    };
    await bad({ weeklySchedule: [{ day: "Monday", windows: [{ start: "10:00", end: "09:00" }] }] }, /end time must be after/);
    await bad({ weeklySchedule: [{ day: "Monday", windows: [{ start: "05:00", end: "07:00" }] }] }, /between 6:00 AM and 11:00 PM/);
    await bad({ weeklySchedule: [{ day: "Monday", windows: [{ start: "10:00", end: "12:00" }, { start: "11:00", end: "13:00" }] }] }, /overlap/);
    await bad({ sessionDurationMin: 90 }, /30, 45, 60/);
    await bad({ maxSessionsPerDay: 0 }, /1 to 12/);
    await bad({ blockedDates: ["2026-02-30"] }, /not a valid date/);
    const ok = await h.put("/api/availability", { weeklySchedule: ALL_DAY, sessionDurationMin: 45, bufferTimeMin: 15 }, { token: p.token });
    assert.equal(ok.status, 200);
    assert.equal(ok.data.data.hasSchedule, true);
    assert.equal(ok.data.data.config.weeklySchedule[0].windows[0].start, "06:00");
    assert.ok(ok.data.data.preview.slice(1).every((d) => d.count > 0));
  });

  test("Students see free times only for verified professionals, with a clear message when there are none", async () => {
    const s = await student();
    const p = await professional("expert");
    const d = await slots(s, p);
    assert.equal(d.professional.name, "Anil Rao");
    assert.equal(d.durationMin, 30);
    assert.ok(d.total > 20);
    assert.equal(d.message, "");
    const pending = await professional("expert", { verified: false });
    assert.equal((await h.get(`/api/bookings/slots/expert/${pending.doc._id}`, { token: s.token })).status, 404);
    const none = await professional("counsellor", { schedule: null });
    assert.match((await slots(s, none)).message, /isn't taking bookings yet/); // no price, no times
    const paused = await professional("expert", { extra: { acceptingBookings: false } });
    assert.match((await slots(s, paused)).message, /isn't taking new sessions/);
    // Professionals can't use student endpoints.
    assert.equal((await h.get(`/api/bookings/slots/expert/${p.doc._id}`, { token: p.token })).status, 403);
  });

  test("Request → accept with a call link; the slot is held, double booking is refused", async () => {
    const s = await student("Riya Sharma");
    const s2 = await student("Aman Gupta");
    const p = await professional("expert");
    const [first, second] = allStarts(await slots(s, p));

    assert.match((await book(s, p, first, { topic: "" })).data.message, /what you'd like to talk about/);
    assert.match((await book(s, p, first, { message: "help" })).data.message, /at least 10 characters/);
    const notASlot = new Date(new Date(first).getTime() + 7 * 60000).toISOString();
    assert.equal((await book(s, p, notASlot)).status, 409);

    const r = await book(s, p, first);
    assert.equal(r.status, 201, JSON.stringify(r.data));
    assert.equal(r.data.data.status, "Pending");
    assert.equal(r.data.data.professional.name, "Anil Rao");
    assert.equal(r.data.data.meetingLink, "");
    assert.ok(!allStarts(await slots(s2, p)).includes(first), "held slot is not offered");
    assert.equal((await book(s2, p, first)).status, 409);
    const again = await book(s, p, second);
    assert.equal(again.status, 409);
    assert.match(again.data.message, /already have a session request with Anil Rao/);

    const reqs = await requests(p);
    assert.equal(reqs.counts.pendingRequests, 1);
    const req = reqs.data[0];
    assert.equal(req.student.name, "Riya S."); // first name and initial only
    assert.equal(req.topic, "Choosing a stream");
    assert.equal(req.canRespond, true);

    const other = await professional("expert");
    assert.equal((await h.put(`/api/bookings/${req.bookingId}/respond`, { decision: "accept" }, { token: other.token })).status, 404);
    // Accepting creates the Google Meet link (faked in tests); a link sent by the app is ignored.
    const acc = await h.put(`/api/bookings/${req.bookingId}/respond`, { decision: "accept", meetingLink: "https://zoom.us/j/1", note: "See you!" }, { token: p.token });
    assert.equal(acc.status, 200, JSON.stringify(acc.data));
    const link = acc.data.data.meetingLink;
    assert.match(link, /^https:\/\/meet\.google\.com\/[a-z]{3}-[a-z]{4}-[a-z]{3}$/);
    assert.ok((await h.model("GuidanceSessionBooking").findById(req.bookingId).lean()).meetEventId, "calendar event kept for cancelling");
    assert.equal((await h.put(`/api/bookings/${req.bookingId}/respond`, { decision: "decline" }, { token: p.token })).status, 400);

    const mine = (await h.get("/api/bookings/mine", { token: s.token })).data.data;
    assert.equal(mine.length, 1);
    assert.equal(mine[0].status, "Accepted");
    // The link is shared once the session is paid for (online payment comes later).
    assert.equal(mine[0].meetingLink, "");
    // The student pays the price plus half of the 15% commission (₹38 on ₹500).
    assert.deepEqual(mine[0].payment, { amountInr: 538, sessionPriceInr: 500, platformFeeInr: 38, status: "Pending" });
    await h.model("GuidanceSessionBooking").updateOne({ _id: req.bookingId }, { paymentStatus: "Paid" });
    assert.equal((await h.get("/api/bookings/mine", { token: s.token })).data.data[0].meetingLink, link);
    assert.equal(mine[0].responseNote, "See you!");
    assert.equal(mine[0].canCancel, true);
    assert.equal((await requests(p, "upcoming")).data.length, 1);
    const ov = (await h.get("/api/experts/dashboard/overview", { token: p.token })).data.data.overview;
    assert.deepEqual([ov.pendingRequests, ov.upcomingSessions, ov.hasSchedule], [0, 1, true]);
  });

  test("Declining or cancelling frees the slot; the professional must give a reason to cancel", async () => {
    const s = await student();
    const p = await professional("counsellor");
    const [first] = allStarts(await slots(s, p));
    const id = (await book(s, p, first)).data.data.bookingId;
    await h.put(`/api/bookings/${id}/respond`, { decision: "decline", note: "Not my area, sorry." }, { token: p.token });
    assert.ok(allStarts(await slots(s, p)).includes(first));
    const past = (await h.get("/api/bookings/mine?scope=past", { token: s.token })).data.data;
    assert.deepEqual([past[0].status, past[0].responseNote], ["Rejected", "Not my area, sorry."]);

    const id2 = (await book(s, p, first)).data.data.bookingId;
    await h.put(`/api/bookings/${id2}/respond`, { decision: "accept" }, { token: p.token });
    assert.match((await h.put(`/api/bookings/${id2}/cancel-session`, {}, { token: p.token })).data.message, /why you are cancelling/);
    const c = await h.put(`/api/bookings/${id2}/cancel-session`, { reason: "I am unwell." }, { token: p.token });
    assert.equal(c.status, 200);
    const seen = (await h.get("/api/bookings/mine?scope=past", { token: s.token })).data.data.find((b) => String(b.bookingId) === String(id2));
    assert.deepEqual([seen.status, seen.cancelledBy, seen.cancelReason, seen.meetingLink], ["Cancelled", "professional", "I am unwell.", ""]);

    // Student cancels their own request; nobody else can.
    const id3 = (await book(s, p, first)).data.data.bookingId;
    const s2 = await student();
    assert.equal((await h.put(`/api/bookings/${id3}/cancel`, {}, { token: s2.token })).status, 404);
    assert.equal((await h.put(`/api/bookings/${id3}/cancel`, { reason: "Exam clash" }, { token: s.token })).status, 200);
    assert.ok(allStarts(await slots(s, p)).includes(first));
  });

  test("Unanswered requests expire; sessions can be marked done only after they start", async () => {
    const s = await student();
    const p = await professional("expert");
    const [first, second] = allStarts(await slots(s, p));
    const b1 = (await book(s, p, first)).data.data;
    const expiry = new Date(b1.expiresAt).getTime();
    assert.ok(expiry <= new Date(first).getTime() - 3600000 + 1000, "expires at least an hour before the session");
    await h.model("GuidanceSessionBooking").updateOne({ _id: b1.bookingId }, { expiresAt: new Date(Date.now() - 1000) });
    const past = (await h.get("/api/bookings/mine?scope=past", { token: s.token })).data.data;
    assert.equal(past.find((b) => String(b.bookingId) === String(b1.bookingId)).status, "Expired");
    assert.ok(allStarts(await slots(s, p)).includes(first));
    assert.match((await h.put(`/api/bookings/${b1.bookingId}/respond`, { decision: "accept" }, { token: p.token })).data.message, /expired/);

    const b2 = (await book(s, p, second)).data.data;
    await h.put(`/api/bookings/${b2.bookingId}/respond`, { decision: "accept" }, { token: p.token });
    assert.match((await h.put(`/api/bookings/${b2.bookingId}/complete`, {}, { token: p.token })).data.message, /once it has started/);
    await h.model("GuidanceSessionBooking").updateOne({ _id: b2.bookingId }, { startAt: new Date(Date.now() - 40 * 60000) });
    assert.equal((await requests(p, "upcoming")).data[0].canComplete, false); // not paid yet
    assert.match((await h.put(`/api/bookings/${b2.bookingId}/complete`, {}, { token: p.token })).data.message, /hasn't paid/);
    await h.model("GuidanceSessionBooking").updateOne({ _id: b2.bookingId }, { paymentStatus: "Paid" });
    const up = (await requests(p, "upcoming")).data[0];
    assert.deepEqual([up.canComplete, up.canCancel], [true, false]);
    assert.equal((await h.put(`/api/bookings/${b2.bookingId}/cancel`, {}, { token: s.token })).status, 400);
    assert.equal((await h.put(`/api/bookings/${b2.bookingId}/complete`, {}, { token: p.token })).status, 200);
    assert.equal((await requests(p, "past")).data.find((b) => String(b.bookingId) === String(b2.bookingId)).status, "Completed");
  });

  test("A student can hold at most 3 upcoming sessions; the daily limit hides further slots", async () => {
    const s = await student();
    const pros = await Promise.all([1, 2, 3, 4].map(() => professional("expert")));
    for (const p of pros.slice(0, 3)) assert.equal((await book(s, p, allStarts(await slots(s, p))[0])).status, 201);
    const fourth = await book(s, pros[3], allStarts(await slots(s, pros[3]))[0]);
    assert.equal(fourth.status, 409);
    assert.match(fourth.data.message, /up to 3/);

    const limited = await professional("expert", { extra: { maxSessionsPerDay: 1 } });
    const d = await slots(s, limited);
    const day = d.days.find((x) => x.slots.length > 1);
    const other = await student();
    assert.equal((await book(other, limited, day.slots[0].startAt)).status, 201);
    assert.equal((await slots(s, limited)).days.find((x) => x.date === day.date).slots.length, 0);
  });

  test("Old booking, payment and dashboard session endpoints are gone", async () => {
    const s = await student();
    const p = await professional("expert");
    assert.equal((await h.post("/api/payments/verify", {}, { token: s.token })).status, 404);
    assert.equal((await h.post("/api/guidance-bookings/request", {}, { token: s.token })).status, 404);
    assert.equal((await h.get("/api/experts/dashboard/sessions", { token: p.token })).status, 404);
    assert.equal((await h.get("/api/experts/dashboard/earnings", { token: p.token })).status, 404);
  });
});
