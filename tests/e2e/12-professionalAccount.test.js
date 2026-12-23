// User Story 12: Account settings for industry experts and counsellors — account details, changing the
// login email / mobile only after OTP (login and public profile stay in step), password change, and
// deleting the account (open sessions cancelled with a reason, everything else removed).
const { test, before, after, describe } = require("node:test");
const assert = require("node:assert/strict");
const h = require("../helpers/harness");

const PASSWORD = "Strong@123";
const A = "/api/account";
const unique = (p) => `${p}.${Date.now()}.${Math.random().toString(36).slice(2, 6)}@test.local`;
const login = (email, password = PASSWORD) => h.post("/api/auth/login", { email, password });

async function approve(path, id) {
  const admin = await h.createUser("admin");
  const r = await h.put(`${path}/admin/${id}/status`, { status: "Verified" }, { token: admin.token });
  assert.equal(r.status, 200, JSON.stringify(r.data));
}

async function expert() {
  const profession = await h.model("Profession").findOne({ isActive: true }).lean();
  const email = unique("expert");
  const r = await h.post("/api/experts/register", {
    fullName: "Kavya Iyer", email, phone: "9876543210", password: PASSWORD, confirmPassword: PASSWORD,
    city: "Chennai", state: "tamil nadu", jobTitle: "Data Engineer", company: "Acme Analytics",
    professionId: profession.professionId, primaryExpertise: "Data pipelines", yearsOfExperience: 6,
    bio: "I build data platforms.", acceptTerms: true,
  });
  assert.equal(r.status, 201, JSON.stringify(r.data));
  const doc = await h.model("IndustryExpert").findOne({ email }).lean();
  await approve("/api/experts", doc._id);
  const l = await login(email);
  return { email, doc, token: l.data.token, userId: l.data.user._id || l.data.user.id };
}

async function counsellor() {
  const email = unique("counsellor");
  const r = await h.post("/api/counsellors/register", {
    fullName: "Neha Kapoor", email, phone: "9876543211", password: PASSWORD, confirmPassword: PASSWORD,
    city: "Jaipur", state: "rajasthan", counsellorTypes: ["career counsellor"], yearsOfExperience: 7,
    specialisations: ["Career Guidance"], bio: "I help students choose streams.", qualification: "M.A. Psychology",
    languages: ["Hindi"], acceptTerms: true,
  });
  assert.equal(r.status, 201, JSON.stringify(r.data));
  const doc = await h.model("Counsellor").findOne({ email }).lean();
  await approve("/api/counsellors", doc._id);
  const l = await login(email);
  return { email, doc, token: l.data.token, userId: l.data.user._id || l.data.user.id };
}

describe("Professional account settings", () => {
  before(() => h.start({ seeds: ["seedCareerCatalog.js"] }));
  after(h.stop);

  test("Account details for experts and counsellors only", async () => {
    const e = await expert();
    const r = await h.get(A, { token: e.token });
    assert.equal(r.status, 200, JSON.stringify(r.data));
    const a = r.data.data.account;
    assert.equal(a.name, "Kavya Iyer");
    assert.equal(a.roleLabel, "Industry expert");
    assert.equal(a.email, e.email);
    assert.equal(a.phone, "9876543210");
    assert.equal(a.verificationStatus, "Verified");
    assert.ok(a.memberSince);
    assert.deepEqual(r.data.data.deleteImpact, { openSessions: 0, posts: 0, reviews: 0 });

    const c = await counsellor();
    assert.equal((await h.get(A, { token: c.token })).data.data.account.roleLabel, "Counsellor");

    for (const role of ["student", "teacher", "college_admin"]) {
      const u = await h.createUser(role);
      assert.equal((await h.get(A, { token: u.token })).status, 403, role);
    }
    assert.equal((await h.get(A)).status, 401);
  });

  test("Email changes only after the OTP, and the public profile follows", async () => {
    const e = await expert();
    const next = unique("kavya.new");
    assert.match((await h.put(`${A}/contact`, { email: next }, { token: e.token })).data.message, /Verify the new email/);
    assert.match((await h.put(`${A}/contact`, { email: "not-an-email" }, { token: e.token })).data.message, /valid email/);

    const otp = await h.post("/api/users/me/contact-change/request-otp", { email: next }, { token: e.token });
    assert.equal(otp.status, 200, JSON.stringify(otp.data));
    assert.ok(otp.data.emailOtp, "dev mode returns the code when mail is not sent");
    assert.equal((await h.post("/api/users/me/contact-change/verify-otp", { emailOtp: "000000" }, { token: e.token })).status, 400);
    assert.equal((await h.post("/api/users/me/contact-change/verify-otp", { emailOtp: otp.data.emailOtp }, { token: e.token })).status, 200);
    // The verified code is for that address only.
    assert.match((await h.put(`${A}/contact`, { email: unique("other") }, { token: e.token })).data.message, /Verify the new email/);

    const ok = await h.put(`${A}/contact`, { email: next.toUpperCase() }, { token: e.token });
    assert.equal(ok.status, 200, JSON.stringify(ok.data));
    assert.equal(ok.data.data.account.email, next);
    assert.equal((await h.model("IndustryExpert").findById(e.doc._id).lean()).email, next);
    assert.notEqual((await login(e.email)).status, 200);
    assert.equal((await login(next)).status, 200);
    assert.equal((await h.model("User").findById(e.userId).lean()).pendingContactChange, undefined);

    // Someone else's email is refused even when asked for.
    const other = await counsellor();
    assert.equal((await h.post("/api/users/me/contact-change/request-otp", { email: other.email }, { token: e.token })).status, 409);
  });

  test("Mobile changes only after the SMS check", async () => {
    const c = await counsellor();
    assert.match((await h.put(`${A}/contact`, { phone: "12345" }, { token: c.token })).data.message, /10-digit/);
    assert.match((await h.put(`${A}/contact`, { phone: "9812345678" }, { token: c.token })).data.message, /SMS code/);
    assert.match((await h.put(`${A}/contact`, { phone: "+91 98765 43211" }, { token: c.token })).data.message, /already your/);

    // Firebase checks the SMS in the app; here we mark the pending number as verified like verify-otp does.
    await h.post("/api/users/me/contact-change/request-otp", { phone: "9812345678" }, { token: c.token });
    await h.model("User").updateOne({ _id: c.userId }, { $set: { "pendingContactChange.phone.verified": true } });
    const ok = await h.put(`${A}/contact`, { phone: "+91 98123 45678" }, { token: c.token });
    assert.equal(ok.status, 200, JSON.stringify(ok.data));
    assert.equal(ok.data.data.account.phone, "9812345678");
    assert.equal((await h.model("Counsellor").findById(c.doc._id).lean()).phone, "9812345678");
    assert.equal((await h.model("User").findById(c.userId).lean()).phone, "9812345678");
  });

  test("Password change works for experts", async () => {
    const e = await expert();
    const body = { currentPassword: PASSWORD, newPassword: "Newer@456", confirmPassword: "Newer@456" };
    assert.match((await h.post("/api/auth/change-password", { ...body, currentPassword: "Wrong@111" }, { token: e.token })).data.message, /incorrect/);
    assert.equal((await h.post("/api/auth/change-password", body, { token: e.token })).status, 200);
    assert.notEqual((await login(e.email)).status, 200);
    assert.equal((await login(e.email, "Newer@456")).status, 200);
  });

  test("Deleting the account cancels open sessions and removes everything else", async () => {
    const e = await expert();
    const keep = await expert();
    const student = await h.createUser("student");
    const Booking = h.model("GuidanceSessionBooking");
    const day = 24 * 3600 * 1000;
    const base = { studentId: student.user._id, professionalType: "industry_expert", professionalId: e.doc._id, professionalUserId: e.userId, durationMin: 30, topic: "Data careers", message: "What should I study?" };
    const [pending, upcoming, past] = await Booking.create([
      { ...base, status: "Pending", startAt: new Date(Date.now() + 2 * day), slotLock: `${e.doc._id}|a` },
      { ...base, status: "Accepted", startAt: new Date(Date.now() + 3 * day), meetingLink: "https://meet.google.com/abc", slotLock: `${e.doc._id}|b` },
      { ...base, status: "Completed", startAt: new Date(Date.now() - 3 * day) },
    ]);
    const post = await h.post("/api/experts/dashboard/posts", { title: "Learn SQL first", description: "SQL is used in every data job, so start there.", category: "Skill Development" }, { token: e.token });
    assert.equal(post.status, 201, JSON.stringify(post.data));
    const postId = (await h.model("ExpertPost").findOne({ expertId: e.doc._id }).lean())._id;
    await h.model("PostReaction").create({ postType: "expert", postId, userId: student.user._id, value: 1 });
    await h.model("ProfileReview").create({ targetType: "expert", targetId: e.doc._id, userId: student.user._id, reviewerName: "Riya S.", rating: 5, text: "Very helpful." });
    await h.model("ProfessionalAvailability").create({ userId: e.userId, userRole: "industry_expert", weeklySchedule: [] });

    const impact = (await h.get(A, { token: e.token })).data.data.deleteImpact;
    assert.deepEqual(impact, { openSessions: 2, posts: 1, reviews: 1 });

    assert.match((await h.post(`${A}/delete`, { password: PASSWORD, confirmText: "yes" }, { token: e.token })).data.message, /Type DELETE/);
    assert.match((await h.post(`${A}/delete`, { password: "Wrong@111", confirmText: "DELETE" }, { token: e.token })).data.message, /incorrect/);
    assert.equal((await h.model("User").findById(e.userId).lean())?.role, "industry_expert", "nothing removed on a failed attempt");

    const del = await h.post(`${A}/delete`, { password: PASSWORD, confirmText: "delete" }, { token: e.token });
    assert.equal(del.status, 200, JSON.stringify(del.data));
    assert.equal(del.data.data.cancelledSessions, 2);

    assert.equal(await h.model("User").countDocuments({ _id: e.userId }), 0);
    assert.equal(await h.model("IndustryExpert").countDocuments({ _id: e.doc._id }), 0);
    assert.equal(await h.model("ExpertPost").countDocuments({ expertId: e.doc._id }), 0);
    assert.equal(await h.model("PostReaction").countDocuments({ postId }), 0);
    assert.equal(await h.model("ProfileReview").countDocuments({ targetId: e.doc._id }), 0);
    assert.equal(await h.model("ProfessionalAvailability").countDocuments({ userId: e.userId }), 0);
    for (const id of [pending._id, upcoming._id]) {
      const b = await Booking.findById(id).lean();
      assert.equal(b.status, "Cancelled");
      assert.equal(b.cancelledBy, "professional");
      assert.match(b.cancelReason, /Kavya Iyer closed their UtthanAI account/);
      assert.equal(b.slotLock, undefined);
    }
    assert.equal((await Booking.findById(past._id).lean()).status, "Completed");

    // The student still sees their history, the old token stops working, and the email can sign up again.
    const mine = (await h.get("/api/bookings/mine?scope=past", { token: student.token })).data.data;
    assert.ok(mine.some((b) => b.professional.name === "Removed profile" && b.professional.removed === true));
    assert.equal((await h.get(A, { token: e.token })).status, 401);
    assert.notEqual((await login(e.email)).status, 200);
    assert.equal((await h.get(A, { token: keep.token })).status, 200, "other experts untouched");
  });

  test("Admin deleting an expert or counsellor removes the profile too", async () => {
    const c = await counsellor();
    const admin = await h.createUser("admin");
    assert.equal((await h.del(`/api/users/${c.userId}`, { token: admin.token })).status, 200);
    assert.equal(await h.model("Counsellor").countDocuments({ _id: c.doc._id }), 0);
    assert.equal(await h.model("User").countDocuments({ _id: c.userId }), 0);
  });
});
