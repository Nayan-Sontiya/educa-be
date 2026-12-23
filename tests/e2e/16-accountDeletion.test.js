// User Story 16: Delete account for students, parents and teachers. Students delete at once (career data,
// reviews, likes go; open sessions are cancelled with a reason). Parents and teachers send a request:
// the account is locked, their school admin (or the super admin) completes it — login and personal
// details wiped, school records kept — or declines it with a reason.
const { test, before, after, describe } = require("node:test");
const assert = require("node:assert/strict");
const bcrypt = require("bcryptjs");
const mongoose = require("mongoose");
const h = require("../helpers/harness");

const PASSWORD = "Strong@123";
const ME = "/api/users/me/delete";
const R = "/api/account-deletion-requests";
const oid = () => new mongoose.Types.ObjectId();
let hash;

const user = async (role, overrides = {}) => h.createUser(role, { password: hash, ...overrides });
const confirm = (token, extra = {}) => h.post(ME, { password: PASSWORD, confirmText: "DELETE", ...extra }, { token });

async function school(name) {
  const n = Math.random().toString(36).slice(2, 8);
  return h.model("School").create({
    name, udiseCode: `U${n}`, affiliationBoard: "CBSE", addressLine1: "1 Main Road", city: "Bhopal", pincode: "462001",
    email: `school.${n}@test.local`, verificationStatus: "Verified",
  });
}

async function parentWithChild(sch) {
  const p = await user("parent", { username: `parent_${Math.random().toString(36).slice(2, 8)}`, phone: "9876500001" });
  const child = await h.model("Student").create({ name: "Ira Verma", schoolId: sch._id, classSectionId: oid(), classId: oid(), parentUserId: p.user._id });
  return { ...p, child };
}

describe("Account deletion: students, parents, teachers", () => {
  before(async () => {
    hash = await bcrypt.hash(PASSWORD, 10);
    await h.start();
  });
  after(() => h.stop());

  test("A student deletes their account: career data, reviews and likes go, open sessions are cancelled", async () => {
    const s = await user("student", { name: "Riya Sharma" });
    const id = s.user._id;
    await h.model("StudentAcademicProfile").create({ userId: id, classLevel: "class_11" });
    await h.model("DiscoveryProgress").collection.insertOne({ userId: id, activityId: "x" });
    await h.model("ProfileReview").create({ targetType: "college", targetId: oid(), userId: id, reviewerName: "Riya S.", rating: 5 });
    const startAt = new Date(Date.now() + 3 * 86400000);
    const booking = await h.model("GuidanceSessionBooking").collection.insertOne({
      studentId: id, professionalId: oid(), professionalUserId: oid(), kind: "expert", status: "Pending", startAt, endAt: new Date(+startAt + 1800000),
    });

    const info = (await h.get(ME, { token: s.token })).data.data;
    assert.equal(info.mode, "delete");
    assert.equal(info.impact.openSessions, 1);
    assert.equal(info.impact.reviews, 1);

    assert.equal((await h.post(ME, { password: PASSWORD, confirmText: "yes" }, { token: s.token })).status, 400);
    assert.equal((await h.post(ME, { password: "Wrong@123", confirmText: "DELETE" }, { token: s.token })).status, 400);
    const r = await confirm(s.token);
    assert.equal(r.status, 200, JSON.stringify(r.data));
    assert.equal(r.data.data.mode, "deleted");

    assert.equal(await h.model("User").countDocuments({ _id: id }), 0);
    assert.equal(await h.model("DiscoveryProgress").countDocuments({ userId: id }), 0);
    assert.equal(await h.model("StudentAcademicProfile").countDocuments({ userId: id }), 0);
    assert.equal(await h.model("ProfileReview").countDocuments({ userId: id }), 0);
    const b = await h.model("GuidanceSessionBooking").findById(booking.insertedId).lean();
    assert.equal(b.status, "Cancelled");
    assert.equal(b.cancelledBy, "student");
    assert.equal((await h.get(ME, { token: s.token })).status, 401);
  });

  test("A parent asks: the account is locked; their school admin sees it, another school doesn't; completing keeps the child's record", async () => {
    const sch = await school("Narmada Public School");
    const other = await school("Tapti Public School");
    const p = await parentWithChild(sch);
    const adminA = await user("school_admin", { schoolId: sch._id });
    const adminB = await user("school_admin", { schoolId: other._id });

    const info = (await h.get(ME, { token: p.token })).data.data;
    assert.deepEqual(info, { mode: "request", schoolName: "Narmada Public School" });

    const r = await confirm(p.token, { reason: "We moved city." });
    assert.equal(r.status, 200, JSON.stringify(r.data));
    assert.equal(r.data.data.mode, "requested");
    // Locked: API and login both refuse, with a message naming the school
    const locked = await h.get("/api/users/me", { token: p.token });
    assert.equal(locked.status, 403);
    assert.equal(locked.data.code, "ACCOUNT_DELETION_PENDING");
    assert.match(locked.data.message, /Narmada Public School/);
    const login = await h.post("/api/auth/login", { email: p.user.username, password: PASSWORD });
    assert.equal(login.status, 403);
    assert.equal(login.data.code, "ACCOUNT_DELETION_PENDING");

    const listA = (await h.get(R, { token: adminA.token })).data.data;
    assert.equal(listA.pendingCount, 1);
    const req = listA.requests[0];
    assert.equal(req.name, p.user.name);
    assert.equal(req.reason, "We moved city.");
    assert.equal(req.school.name, "Narmada Public School");
    assert.equal((await h.get(R, { token: adminB.token })).data.data.requests.length, 0);
    assert.equal((await h.post(`${R}/${req._id}/complete`, {}, { token: adminB.token })).status, 404);
    const teacher = await user("teacher");
    assert.equal((await h.get(R, { token: teacher.token })).status, 403);

    const done = await h.post(`${R}/${req._id}/complete`, {}, { token: adminA.token });
    assert.equal(done.status, 200, JSON.stringify(done.data));
    assert.equal((await h.post(`${R}/${req._id}/complete`, {}, { token: adminA.token })).status, 409);

    const u = await h.model("User").findById(p.user._id).lean();
    assert.equal(u.name, "Deleted parent");
    assert.equal(u.isBlocked, true);
    assert.equal(u.phone, undefined);
    assert.equal(u.username, `deleted_${p.user._id}`);
    assert.ok(await h.model("Student").exists({ _id: p.child._id, parentUserId: p.user._id }), "the school keeps the child's record");
    assert.notEqual((await h.post("/api/auth/login", { email: p.user.username, password: PASSWORD })).status, 200);
    const completed = (await h.get(`${R}?status=completed`, { token: adminA.token })).data.data.requests;
    assert.equal(completed.length, 1);
    assert.equal(completed[0].contact, "", "contact details are not kept after deletion");
  });

  test("A teacher asks; the school declines with a reason and the account works again", async () => {
    const sch = await school("Satpura High School");
    const t = await user("teacher", { schoolId: sch._id, email: `teacher.${Date.now()}@test.local` });
    await h.model("Teacher").create({ userId: t.user._id, schoolId: sch._id, status: "active", phone: "9876500002" });
    const admin = await user("school_admin", { schoolId: sch._id });

    assert.equal((await confirm(t.token)).status, 200);
    assert.equal((await h.get("/api/users/me", { token: t.token })).status, 403);
    // Asking twice doesn't make two requests (the locked account can't call again anyway)
    const list = (await h.get(R, { token: admin.token })).data.data.requests;
    assert.equal(list.length, 1);
    assert.equal(list[0].role, "teacher");

    assert.equal((await h.post(`${R}/${list[0]._id}/decline`, {}, { token: admin.token })).status, 400);
    const no = await h.post(`${R}/${list[0]._id}/decline`, { reason: "Exams are on; please talk to the principal." }, { token: admin.token });
    assert.equal(no.status, 200, JSON.stringify(no.data));
    assert.equal((await h.get("/api/users/me", { token: t.token })).status, 200);
    assert.equal((await h.model("Teacher").findOne({ userId: t.user._id }).lean()).phone, "9876500002");
  });

  test("Super admin sees requests from every school and from accounts with no school", async () => {
    const p = await user("parent", { username: `parent_${Date.now()}` }); // no school linked
    assert.equal((await h.get(ME, { token: p.token })).data.data.schoolName, null);
    assert.equal((await confirm(p.token)).status, 200);
    const admin = await user("admin");
    const all = (await h.get(R, { token: admin.token })).data.data.requests;
    const mine = all.find((r) => r.name === p.user.name);
    assert.ok(mine);
    assert.equal(mine.school, null);
    assert.equal((await h.post(`${R}/${mine._id}/complete`, {}, { token: admin.token })).status, 200);
  });

  test("Other roles can't use it; super admin deleting a student also removes career data", async () => {
    const college = await user("college_admin");
    assert.equal((await h.get(ME, { token: college.token })).status, 400);
    assert.equal((await confirm(college.token)).status, 400);

    const s = await user("student");
    await h.model("DiscoveryProgress").collection.insertOne({ userId: s.user._id, activityId: "y" });
    const admin = await user("admin");
    assert.equal((await h.del(`/api/users/${s.user._id}`, { token: admin.token })).status, 200);
    assert.equal(await h.model("DiscoveryProgress").countDocuments({ userId: s.user._id }), 0);
  });
});
