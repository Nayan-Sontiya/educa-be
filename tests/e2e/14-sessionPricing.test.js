// User Story 14: Session pricing — experts and counsellors must set a price before students can book;
// students see the price on the profile and when booking; new bookings keep that price with payment
// "Pending" (online payment comes later), so the video link stays hidden and the session can't be marked done.
// Older free bookings keep working.
const { test, before, after, describe } = require("node:test");
const assert = require("node:assert/strict");
const h = require("../helpers/harness");

const ALL_DAY = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"].map((day) => ({ day, windows: [{ start: "06:00", end: "23:00" }] }));
let seq = 0;

async function professional(kind = "expert") {
  const role = kind === "expert" ? "industry_expert" : "counsellor";
  const u = await h.createUser(role, { name: kind === "expert" ? "Anil Rao" : "Dr. Neha Kapoor" });
  const base = { userId: u.user._id, fullName: u.user.name, email: `price${Date.now()}${seq++}@test.local`, phone: "9999999999", city: "Pune", state: "Maharashtra", bio: "Helping students.", verificationStatus: "Verified" };
  const doc =
    kind === "expert"
      ? await h.model("IndustryExpert").create({ ...base, jobTitle: "Engineer", company: "X", industry: "Software", professionId: "software_development", primaryExpertise: "Code", yearsOfExperience: 5 })
      : await h.model("Counsellor").create({ ...base, counsellorTypes: ["Career Counsellor"], specialisations: ["Career Guidance"], qualification: "M.A.", yearsOfExperience: 5, languages: ["Hindi"] });
  await h.verifyPayout(u.user);
  return { ...u, doc, kind };
}
const save = (p, body) => h.put("/api/availability", body, { token: p.token });
const slots = async (s, p) => (await h.get(`/api/bookings/slots/${p.kind}/${p.doc._id}`, { token: s.token })).data.data;
const book = (s, p, startAt) =>
  h.post("/api/bookings", { kind: p.kind, professionalId: p.doc._id, startAt, topic: "Choosing a stream", message: "I am confused between PCM and PCB." }, { token: s.token });

describe("Session pricing", () => {
  before(() => h.start({ seeds: [] }));
  after(h.stop);

  test("Price checks in session settings", async () => {
    const p = await professional("counsellor");
    const empty = (await h.get("/api/availability", { token: p.token })).data.data;
    assert.equal(empty.config.sessionPriceInr, null);
    assert.equal(empty.hasPrice, false);
    assert.deepEqual(empty.options.price, { min: 50, max: 20000 });

    for (const bad of [0, 49, 20001, 99.5, "abc", "", null]) {
      const r = await save(p, { sessionPriceInr: bad });
      assert.equal(r.status, 400, `price ${bad}`);
      assert.match(r.data.message, /whole rupees, from ₹50 to ₹20,000/);
    }
    const ok = await save(p, { sessionPriceInr: "₹1,499" });
    assert.equal(ok.status, 200, JSON.stringify(ok.data));
    assert.equal(ok.data.data.config.sessionPriceInr, 1499);
    assert.equal(ok.data.data.hasPrice, true);
    // Saving other settings keeps the price.
    assert.equal((await save(p, { bufferTimeMin: 10 })).data.data.config.sessionPriceInr, 1499);
    const ov = (await h.get("/api/counsellors/dashboard/overview", { token: p.token })).data.data.overview;
    assert.deepEqual([ov.hasPrice, ov.hasSchedule], [true, false]);
  });

  test("No price, no booking; the price shows on the profile and with the free times", async () => {
    const s = await h.createUser("student");
    const p = await professional("expert");
    await save(p, { weeklySchedule: ALL_DAY, sessionDurationMin: 45 });

    let d = await slots(s, p);
    assert.equal(d.total, 0);
    assert.equal(d.priceInr, null);
    assert.match(d.message, /Anil Rao isn't taking bookings yet/);
    const tomorrow = new Date(Date.now() + 26 * 3600000);
    tomorrow.setUTCMinutes(0, 0, 0);
    const refused = await book(s, p, tomorrow.toISOString());
    assert.equal(refused.status, 409);
    assert.match(refused.data.message, /isn't taking bookings yet/);
    let profile = (await h.get(`/api/explore-experts/${p.doc._id}`, { token: s.token })).data.data;
    assert.deepEqual(profile.session, { priceInr: null, platformFeeInr: null, studentPaysInr: null, durationMin: 45 });

    await save(p, { sessionPriceInr: 750 });
    d = await slots(s, p);
    assert.ok(d.total > 0);
    assert.equal(d.priceInr, 750);
    assert.equal(d.message, "");
    profile = (await h.get(`/api/explore-experts/${p.doc._id}`, { token: s.token })).data.data;
    // ₹750 + half of the 15% commission (₹56.25, rounded to ₹56).
    assert.deepEqual(profile.session, { priceInr: 750, platformFeeInr: 56, studentPaysInr: 806, durationMin: 45 });

    const c = await professional("counsellor");
    await save(c, { weeklySchedule: ALL_DAY, sessionPriceInr: 300 });
    assert.equal((await h.get(`/api/explore-counsellors/${c.doc._id}`, { token: s.token })).data.data.session.priceInr, 300);
  });

  test("A booking keeps its price and stays payment pending: no link, can't be marked done", async () => {
    const s = await h.createUser("student");
    const p = await professional("expert");
    await save(p, { weeklySchedule: ALL_DAY, sessionPriceInr: 600 });
    const start = (await slots(s, p)).days.flatMap((x) => x.slots)[0].startAt;
    const created = await book(s, p, start);
    assert.equal(created.status, 201, JSON.stringify(created.data));
    // Student pays ₹600 + ₹45; the professional gets ₹600 − ₹45.
    assert.deepEqual(created.data.data.payment, { amountInr: 645, sessionPriceInr: 600, platformFeeInr: 45, status: "Pending" });

    // A later price change does not change this booking.
    await save(p, { sessionPriceInr: 900 });
    const req = (await h.get("/api/bookings/professional?scope=requests", { token: p.token })).data.data[0];
    assert.deepEqual(req.payment, { amountInr: 555, sessionPriceInr: 600, platformFeeInr: 45, status: "Pending" });

    const link = (await h.put(`/api/bookings/${req.bookingId}/respond`, { decision: "accept" }, { token: p.token })).data.data.meetingLink;
    assert.match(link, /^https:\/\/meet\.google\.com\//);
    const mine = (await h.get("/api/bookings/mine", { token: s.token })).data.data[0];
    assert.equal(mine.status, "Accepted");
    assert.equal(mine.meetingLink, "");
    assert.deepEqual(mine.payment, { amountInr: 645, sessionPriceInr: 600, platformFeeInr: 45, status: "Pending" });
    // The professional still sees their own link.
    assert.equal((await h.get("/api/bookings/professional?scope=upcoming", { token: p.token })).data.data[0].meetingLink, link);

    await h.model("GuidanceSessionBooking").updateOne({ _id: req.bookingId }, { startAt: new Date(Date.now() - 40 * 60000) });
    assert.match((await h.put(`/api/bookings/${req.bookingId}/complete`, {}, { token: p.token })).data.message, /hasn't paid/);
  });

  test("Older free bookings keep their link and can be completed", async () => {
    const s = await h.createUser("student");
    const p = await professional("counsellor");
    const old = await h.model("GuidanceSessionBooking").create({
      studentId: s.user._id, professionalType: "counsellor", professionalId: p.doc._id, professionalUserId: p.user._id,
      startAt: new Date(Date.now() - 3600000), durationMin: 30, topic: "Exam stress", message: "I get nervous before exams.",
      status: "Accepted", meetingLink: "https://zoom.us/j/123",
    });
    const all = [...(await h.get("/api/bookings/mine", { token: s.token })).data.data, ...(await h.get("/api/bookings/mine?scope=past", { token: s.token })).data.data];
    const mine = all.find((b) => String(b.bookingId) === String(old._id));
    assert.equal(mine.payment, null);
    assert.equal(mine.meetingLink, "https://zoom.us/j/123");
    assert.equal((await h.put(`/api/bookings/${old._id}/complete`, {}, { token: p.token })).status, 200);
  });
});
