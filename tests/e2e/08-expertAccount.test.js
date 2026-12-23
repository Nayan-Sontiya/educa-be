// User Story 8: Industry expert account basics — register (state from the list), approval, login with
// onboarding on first login, own profile (real data, validation, photo checks), posts with category /
// edit / like counts, and own ratings & reviews.
const { test, before, after, describe } = require("node:test");
const assert = require("node:assert/strict");
const h = require("../helpers/harness");

const D = "/api/experts/dashboard";
const PASSWORD = "Strong@123";

async function register(overrides = {}) {
  const profession = await h.model("Profession").findOne({ isActive: true }).lean();
  const email = `expert.${Date.now()}.${Math.random().toString(36).slice(2, 6)}@test.local`;
  const body = {
    fullName: "Kavya Iyer", email, phone: "9876543210", password: PASSWORD, confirmPassword: PASSWORD,
    city: "Chennai", state: "tamil nadu", jobTitle: "Data Engineer", company: "Acme Analytics",
    professionId: profession.professionId, primaryExpertise: "Data pipelines", yearsOfExperience: 6,
    bio: "I build data platforms.", acceptTerms: true, ...overrides,
  };
  const r = await h.post("/api/experts/register", body);
  return { r, email, profession };
}

const login = (email) => h.post("/api/auth/login", { email, password: PASSWORD });

/** Registered, approved, logged-in expert. */
async function approvedExpert() {
  const { email } = await register();
  const expert = await h.model("IndustryExpert").findOne({ email }).lean();
  const admin = await h.createUser("admin");
  assert.equal((await h.put(`/api/experts/admin/${expert._id}/status`, { status: "Verified" }, { token: admin.token })).status, 200);
  const res = await login(email);
  assert.equal(res.status, 200, JSON.stringify(res.data));
  return { email, expert, token: res.data.token, user: res.data.user };
}

describe("Industry expert account", () => {
  before(() => h.start({ seeds: ["seedCareerCatalog.js", "seedDemoExpertNews.js"] }));
  after(h.stop);

  test("State must come from the list; the stored name is the list's spelling", async () => {
    const bad = await register({ state: "MP" });
    assert.equal(bad.r.status, 400);
    assert.match(bad.r.data.message, /state from the list/);
    const ok = await register();
    assert.equal(ok.r.status, 201, JSON.stringify(ok.r.data));
    const e = await h.model("IndustryExpert").findOne({ email: ok.email }).lean();
    assert.equal(e.state, "Tamil Nadu");
    assert.equal(e.verificationStatus, "Pending");
  });

  test("Pending experts cannot log in; after approval the first login asks for onboarding, then not again", async () => {
    const { email } = await register();
    const pending = await login(email);
    assert.equal(pending.status, 403);
    assert.match(pending.data.message, /under review/);

    const expert = await h.model("IndustryExpert").findOne({ email }).lean();
    const admin = await h.createUser("admin");
    await h.put(`/api/experts/admin/${expert._id}/status`, { status: "Verified" }, { token: admin.token });
    const first = await login(email);
    assert.equal(first.status, 200);
    assert.equal(first.data.user.role, "industry_expert");
    assert.equal(first.data.user.isOnboarded, false);

    const token = first.data.token;
    const me = await h.get("/api/experts/me", { token });
    assert.equal(me.status, 200, JSON.stringify(me.data));
    assert.equal(me.data.data.bio, "I build data platforms.");

    const missing = await h.put("/api/experts/me/onboarding", { headline: "Data engineer", bio: "Hi", languages: [] }, { token });
    assert.equal(missing.status, 400);
    assert.match(missing.data.message, /language/);
    const done = await h.put(
      "/api/experts/me/onboarding",
      { headline: "Data engineer who mentors students", bio: "I build data platforms and love teaching.", languages: ["Tamil", "English", "Klingon"], skills: "SQL, Spark, sql" },
      { token }
    );
    assert.equal(done.status, 200, JSON.stringify(done.data));
    assert.deepEqual(done.data.data.languages, ["Tamil", "English"]);
    assert.deepEqual(done.data.data.skills, ["SQL", "Spark"]);
    assert.equal((await h.model("User").findOne({ email }).lean()).isOnboarded, true);
    assert.equal((await login(email)).data.user.isOnboarded, true);
  });

  test("Older experts onboarded on their profile only are treated as onboarded at login", async () => {
    const { email, expert } = await approvedExpert();
    await h.model("IndustryExpert").updateOne({ _id: expert._id }, { isOnboarded: true });
    await h.model("User").updateOne({ email }, { isOnboarded: false });
    assert.equal((await login(email)).data.user.isOnboarded, true);
    assert.equal((await h.model("User").findOne({ email }).lean()).isOnboarded, true);
  });

  test("The fake expert and counsellor forgot-password endpoints are gone", async () => {
    assert.equal((await h.post("/api/experts/forgot-password", { email: "a@b.c" })).status, 404);
    assert.equal((await h.post("/api/counsellors/forgot-password", { email: "a@b.c" })).status, 404);
  });

  test("Overview has real numbers and a profile checklist; profile edits are validated", async () => {
    const { token, email } = await approvedExpert();
    const ov = (await h.get(`${D}/overview`, { token })).data.data.overview;
    assert.equal(ov.profileViewsCount, 0);
    assert.equal(ov.totalCommunityPosts, 0);
    assert.equal(ov.ratingCount, 0);
    assert.deepEqual(ov.missingProfileItems.map((m) => m.key), ["photo", "skills", "languages", "links"]);
    assert.equal(ov.profileCompletionPercent, 33);

    const bad = async (body, re) => {
      const r = await h.put(`${D}/profile`, body, { token });
      assert.equal(r.status, 400, JSON.stringify(body));
      assert.match(r.data.message, re);
    };
    await bad({ state: "Atlantis" }, /state from the list/);
    await bad({ bio: "  " }, /Bio cannot be empty/);
    await bad({ yearsOfExperience: 0 }, /1 to 60/);
    await bad({ languages: ["Klingon"] }, /at least one language/);
    await bad({ linkedInUrl: "https://example.com/me" }, /linkedin\.com/);
    await bad({ websiteUrl: "not a url" }, /not a valid web address/);

    const ok = await h.put(
      `${D}/profile`,
      { fullName: "Kavya R. Iyer", state: "karnataka", city: "Bengaluru", skills: ["SQL"], languages: ["English"], linkedInUrl: "linkedin.com/in/kavya", industry: "Hacked", professionId: "x" },
      { token }
    );
    assert.equal(ok.status, 200, JSON.stringify(ok.data));
    const e = ok.data.data;
    assert.equal(e.state, "Karnataka");
    assert.equal(e.linkedInUrl, "https://linkedin.com/in/kavya");
    assert.notEqual(e.industry, "Hacked"); // profession is set by the super admin only
    assert.notEqual(e.professionId, "x");
    assert.equal((await h.model("User").findOne({ email }).lean()).name, "Kavya R. Iyer");
    const after = (await h.get(`${D}/overview`, { token })).data.data.overview;
    assert.deepEqual(after.missingProfileItems.map((m) => m.key), ["photo"]);
    assert.equal(after.profileCompletionPercent, 83);
  });

  test("Photo upload rejects empty, non-image and oversized files before uploading", async () => {
    const { token } = await approvedExpert();
    const up = (imageBase64) => h.post(`${D}/photo`, { imageBase64 }, { token });
    assert.match((await up("")).data.message, /Choose a photo/);
    assert.match((await up("data:application/pdf;base64,AAAA")).data.message, /JPG, PNG or WebP/);
    const big = Buffer.alloc(5 * 1024 * 1024 + 10).toString("base64");
    const r = await up(`data:image/png;base64,${big}`);
    assert.equal(r.status, 400);
    assert.match(r.data.message, /smaller than 5 MB/);
  });

  test("Posts need a category; editing keeps likes; students' likes show to the expert; delete removes reactions", async () => {
    const { token, expert } = await approvedExpert();
    const noCat = await h.post(`${D}/posts`, { title: "T", description: "D" }, { token });
    assert.equal(noCat.status, 400);
    assert.match(noCat.data.message, /category/);

    const created = await h.post(`${D}/posts`, { title: "Learn SQL first", description: "It is used everywhere.", category: "Skill Development" }, { token });
    assert.equal(created.status, 201, JSON.stringify(created.data));
    const postId = created.data.data._id;

    const s1 = await h.createUser("student");
    const s2 = await h.createUser("student");
    await h.put(`/api/explore-experts/posts/${postId}/reaction`, { reaction: "like" }, { token: s1.token });
    await h.put(`/api/explore-experts/posts/${postId}/reaction`, { reaction: "like" }, { token: s2.token });

    const edited = await h.put(`${D}/posts/${postId}`, { title: "Learn SQL first!", description: "It is used everywhere.", category: "Career Guidance" }, { token });
    assert.equal(edited.status, 200, JSON.stringify(edited.data));
    const list = (await h.get(`${D}/posts`, { token })).data;
    assert.ok(list.categories.includes("Skill Development"));
    assert.deepEqual(
      list.data.map((p) => [p.title, p.category, p.likesCount, p.dislikesCount]),
      [["Learn SQL first!", "Career Guidance", 2, undefined]]
    );
    const ov = (await h.get(`${D}/overview`, { token })).data.data.overview;
    assert.deepEqual([ov.totalCommunityPosts, ov.totalLikes, ov.totalDislikes], [1, 2, undefined]);

    // Another expert cannot edit or delete it.
    const other = await approvedExpert();
    assert.equal((await h.put(`${D}/posts/${postId}`, { title: "x", description: "y", category: "Events" }, { token: other.token })).status, 404);
    assert.equal((await h.del(`${D}/posts/${postId}`, { token: other.token })).status, 404);

    assert.equal((await h.del(`${D}/posts/${postId}`, { token })).status, 200);
    assert.equal(await h.model("PostReaction").countDocuments({ postId }), 0);
    assert.equal(await h.model("ExpertPost").countDocuments({ expertId: expert._id }), 0);
  });

  test("The expert sees their rating and visible reviews, but not hidden ones", async () => {
    const { token, expert } = await approvedExpert();
    const empty = (await h.get(`${D}/reviews`, { token })).data.data;
    assert.equal(empty.summary.count, 0);

    const s1 = await h.createUser("student", { name: "Riya Sharma" });
    const s2 = await h.createUser("student", { name: "Aman Gupta" });
    await h.put(`/api/explore-experts/${expert._id}/review`, { rating: 5, text: "Very helpful" }, { token: s1.token });
    await h.put(`/api/explore-experts/${expert._id}/review`, { rating: 2, text: "Too short" }, { token: s2.token });
    const hidden = await h.model("ProfileReview").findOne({ targetId: expert._id, rating: 2 }).lean();
    const admin = await h.createUser("admin");
    await h.put(`/api/admin/profile-reviews/${hidden._id}/status`, { status: "hidden" }, { token: admin.token });

    const d = (await h.get(`${D}/reviews`, { token })).data.data;
    assert.equal(d.summary.count, 1);
    assert.equal(d.summary.average, 5);
    assert.deepEqual(d.reviews.map((r) => [r.reviewerName, r.rating, r.text]), [["Riya S.", 5, "Very helpful"]]);
    assert.equal((await h.get(`${D}/overview`, { token })).data.data.overview.ratingAverage, 5);
  });
});
