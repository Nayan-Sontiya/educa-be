// User Story 11: College account basics — register (state and mobile checked), approval, the college
// admin's own college (never another college's), validated profile with courses from the fixed list,
// photos, no made-up defaults, and college details no longer leaking to other users.
const { test, before, after, describe } = require("node:test");
const assert = require("node:assert/strict");
const h = require("../helpers/harness");

const PASSWORD = "Strong@123";

async function register(overrides = {}) {
  const officialEmail = `college.${Date.now()}.${Math.random().toString(36).slice(2, 6)}@test.local`;
  const body = {
    collegeName: "Narmada Institute of Technology", representativeName: "Anil Verma", designation: "Registrar",
    officialEmail, mobile: "+91 98765 43210", password: PASSWORD, confirmPassword: PASSWORD,
    city: "Jabalpur", state: "madhya pradesh", acceptTerms: true, ...overrides,
  };
  const r = await h.post("/api/colleges/register", body);
  return { r, email: officialEmail };
}

const login = (email) => h.post("/api/auth/login", { email, password: PASSWORD });

async function approvedCollege(overrides) {
  const { r, email } = await register(overrides);
  assert.equal(r.status, 201, JSON.stringify(r.data));
  const admin = await h.createUser("admin");
  assert.equal((await h.patch(`/api/colleges/${r.data.data.collegeId}/status`, { status: "Verified" }, { token: admin.token })).status, 200);
  const res = await login(email);
  assert.equal(res.status, 200, JSON.stringify(res.data));
  return { email, collegeId: r.data.data.collegeId, token: res.data.token };
}

describe("College account", () => {
  before(() => h.start({ seeds: ["seedCareerCatalog.js", "seedDemoColleges.js"] }));
  after(h.stop);

  test("Registration checks state and mobile; a new college has no made-up facts", async () => {
    const bad = async (overrides, re) => {
      const { r } = await register(overrides);
      assert.equal(r.status, 400, JSON.stringify(overrides));
      assert.match(r.data.message, re);
    };
    await bad({ state: "MP" }, /state from the list/);
    await bad({ mobile: "12345" }, /10-digit mobile/);

    const { r, email } = await register();
    assert.equal(r.status, 201, JSON.stringify(r.data));
    const c = await h.model("College").findOne({ officialEmail: email }).lean();
    assert.equal(c.state, "Madhya Pradesh");
    assert.equal(c.phone, "9876543210");
    assert.equal(c.accreditation, "");
    assert.equal(c.profileCompletionPercent, 0);
    assert.equal(c.verificationStatus, "Pending");
    assert.equal((await login(email)).status, 403);
  });

  test("A college admin only ever sees and edits their own college", async () => {
    const a = await approvedCollege({ collegeName: "Alpha College" });
    const b = await approvedCollege({ collegeName: "Beta College" });
    const meA = (await h.get("/api/colleges/me", { token: a.token })).data.data;
    const meB = (await h.get("/api/colleges/me", { token: b.token })).data.data;
    assert.equal(meA.college.name, "Alpha College");
    assert.equal(meB.college.name, "Beta College");
    assert.equal(meA.college.reviewNote, undefined);

    const saved = await h.put("/api/colleges/me/profile", { about: "Alpha about" }, { token: a.token });
    assert.equal(saved.status, 200, JSON.stringify(saved.data));
    assert.equal((await h.model("College").findById(b.collegeId).lean()).about, undefined);
    assert.equal((await h.model("College").findById(a.collegeId).lean()).about, "Alpha about");

    const student = await h.createUser("student");
    assert.equal((await h.get("/api/colleges/me", { token: student.token })).status, 403);
  });

  test("Profile edits are validated; courses come from the fixed list; completion is a real checklist", async () => {
    const { token, collegeId } = await approvedCollege({ collegeName: "Zephyr Valley Institute" });
    const first = (await h.get("/api/colleges/me", { token })).data.data;
    assert.equal(first.overview.profileCompletionPercent, 0);
    assert.ok(first.options.courses.some((c) => c.id === "btech_cse"));
    assert.ok(first.options.collegeTypes.includes("Private"));

    const bad = async (body, re) => {
      const r = await h.put("/api/colleges/me/profile", body, { token });
      assert.equal(r.status, 400, JSON.stringify(body));
      assert.match(r.data.message, re);
    };
    await bad({ courses: [{ courseId: "underwater_basket" }] }, /choose a course from the list/);
    await bad({ courses: [{ courseId: "bca" }, { courseId: "bca" }] }, /added twice/);
    await bad({ courses: [{ courseId: "bca", intakeCapacity: -4 }] }, /seats must be/);
    await bad({ placements: { placementRatePercent: 140 } }, /0 to 100/);
    await bad({ yearEstablished: "20xx" }, /year like/);
    await bad({ website: "not a url" }, /not a valid web address/);
    await bad({ collegeType: "Space Academy" }, /type of college/);
    await bad({ phone: "123" }, /10-digit/);
    await bad({ about: "x".repeat(2001) }, /under 2000/);

    const ok = await h.put(
      "/api/colleges/me/profile",
      {
        about: "A private engineering college on the banks of the Narmada.",
        website: "nit-jabalpur.example.in",
        yearEstablished: "1998",
        collegeType: "Private",
        courses: [{ courseId: "btech_cse", name: "Hacked name", intakeCapacity: "120", feePerYear: "₹1,20,000", duration: "4 years" }, { courseId: "bca" }],
        placements: { placementRatePercent: "", topRecruiters: "TCS, Infosys, TCS", avgPackage: "₹4.5 LPA" },
        verificationStatus: "Verified",
        name: "Renamed College",
        representative: { name: "Anil K. Verma", designation: "Registrar" },
      },
      { token }
    );
    assert.equal(ok.status, 200, JSON.stringify(ok.data));
    const c = ok.data.data.college;
    assert.equal(c.name, "Zephyr Valley Institute"); // name is fixed after approval
    assert.deepEqual(c.courses.map((x) => [x.courseId, x.name, x.intakeCapacity, x.feePerYear]), [
      ["btech_cse", "B.Tech Computer Science", 120, "₹1,20,000"],
      ["bca", "BCA", null, ""],
    ]);
    assert.equal(c.placements.placementRatePercent, null);
    assert.deepEqual(c.placements.topRecruiters, ["TCS", "Infosys"]);
    assert.equal(c.website, "https://nit-jabalpur.example.in/");
    assert.deepEqual(ok.data.data.overview.missingProfileItems.map((m) => m.key), ["logo", "cover", "gallery"]);
    assert.equal(ok.data.data.overview.profileCompletionPercent, 63);

    // Students find it by its new course.
    const s = await h.createUser("student");
    const found = (await h.get(`/api/explore-colleges/search?q=zephyr`, { token: s.token })).data.data;
    assert.equal(found.colleges[0]._id, collegeId);
  });

  test("Photos: kind is required, files are checked before upload, and removing an unknown gallery photo is a 404", async () => {
    const { token } = await approvedCollege();
    const up = (body) => h.post("/api/colleges/me/photo", body, { token });
    assert.match((await up({ kind: "banner", imageBase64: "AAAA" })).data.message, /logo, cover or gallery/);
    assert.match((await up({ kind: "logo", imageBase64: "" })).data.message, /Choose a photo/);
    assert.match((await up({ kind: "cover", imageBase64: "data:application/pdf;base64,AAAA" })).data.message, /JPG, PNG or WebP/);
    const big = Buffer.alloc(5 * 1024 * 1024 + 10).toString("base64");
    assert.match((await up({ kind: "gallery", imageBase64: `data:image/png;base64,${big}` })).data.message, /smaller than 5 MB/);
    const rm = await h.post("/api/colleges/me/photo/remove", { kind: "gallery", url: "https://example.com/x.jpg" }, { token });
    assert.equal(rm.status, 404);
  });

  test("College details are only for the super admin; the public detail endpoint is gone", async () => {
    const { collegeId, token } = await approvedCollege();
    const s = await h.createUser("student");
    assert.equal((await h.get(`/api/colleges/${collegeId}`, { token: s.token })).status, 403);
    assert.equal((await h.get(`/api/colleges/${collegeId}`, { token })).status, 403);
    const admin = await h.createUser("admin");
    assert.equal((await h.get(`/api/colleges/${collegeId}`, { token: admin.token })).status, 200);
    assert.notEqual((await h.get(`/api/colleges/public/${collegeId}`)).status, 200);
    assert.equal((await h.get(`/api/colleges/admin?search=${encodeURIComponent("((")}`, { token: admin.token })).status, 200);
  });

  test("College posts: owners are found correctly, the feed hides unapproved colleges and contact details, likes work", async () => {
    const a = await approvedCollege({ collegeName: "Gamma College" });
    const b = await approvedCollege({ collegeName: "Delta College" });
    const post = await h.post("/api/college-posts", { title: "Admissions open", description: "Apply by June.", category: "Admission Update" }, { token: a.token });
    assert.ok([200, 201].includes(post.status), JSON.stringify(post.data));
    const postId = post.data.data._id;
    assert.equal((await h.get("/api/college-posts/admin", { token: b.token })).data.data.length, 0);
    assert.equal((await h.del(`/api/college-posts/${postId}`, { token: b.token })).status, 404);

    const feed = (await h.get("/api/college-posts/feed")).data.data;
    const mine = feed.find((p) => p._id === postId);
    assert.ok(mine);
    assert.equal(mine.collegeId.officialEmail, undefined);
    assert.equal(mine.likedUserIds, undefined);

    const s = await h.createUser("student");
    const like = await h.post(`/api/college-posts/${postId}/interact`, { action: "like" }, { token: s.token });
    assert.equal(like.data.data.isLiked, true);
    assert.equal(like.data.data.likesCount, 1);
    const unlike = await h.post(`/api/college-posts/${postId}/interact`, { action: "like" }, { token: s.token });
    assert.equal(unlike.data.data.isLiked, false);

    await h.model("College").updateOne({ _id: a.collegeId }, { verificationStatus: "Suspended" });
    assert.ok(!(await h.get("/api/college-posts/feed")).data.data.some((p) => p._id === postId));
  });
});
