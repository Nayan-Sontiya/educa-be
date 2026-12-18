// User Story 10: Counsellor account basics — register (state, types, specialisations and languages from
// fixed lists), approval, onboarding on first login, own profile (validation, photo checks), posts with
// category / edit / like counts, and own ratings & reviews. Same workspace as industry experts.
const { test, before, after, describe } = require("node:test");
const assert = require("node:assert/strict");
const h = require("../helpers/harness");

const D = "/api/counsellors/dashboard";
const C = "/api/explore-counsellors";
const PASSWORD = "Strong@123";

async function register(overrides = {}) {
  const email = `counsellor.${Date.now()}.${Math.random().toString(36).slice(2, 6)}@test.local`;
  const body = {
    fullName: "Neha Kapoor", email, phone: "9876543210", password: PASSWORD, confirmPassword: PASSWORD,
    city: "Jaipur", state: "rajasthan", counsellorTypes: ["career counsellor"], yearsOfExperience: 7,
    specialisations: ["Career Guidance", "College Admissions"], bio: "I help students choose streams.",
    qualification: "M.A. Psychology", languages: ["Hindi", "English"], acceptTerms: true, ...overrides,
  };
  const r = await h.post("/api/counsellors/register", body);
  return { r, email };
}

const login = (email) => h.post("/api/auth/login", { email, password: PASSWORD });

/** Registered, approved, logged-in counsellor. */
async function approvedCounsellor() {
  const { email, r } = await register();
  assert.equal(r.status, 201, JSON.stringify(r.data));
  const counsellor = await h.model("Counsellor").findOne({ email }).lean();
  const admin = await h.createUser("admin");
  assert.equal((await h.put(`/api/counsellors/admin/${counsellor._id}/status`, { status: "Verified" }, { token: admin.token })).status, 200);
  const res = await login(email);
  assert.equal(res.status, 200, JSON.stringify(res.data));
  return { email, counsellor, token: res.data.token, user: res.data.user };
}

describe("Counsellor account", () => {
  before(() => h.start({ seeds: ["seedCareerCatalog.js", "seedSampleCounsellors.js"] }));
  after(h.stop);

  test("Registration checks the lists and stores the lists' spelling; no made-up defaults", async () => {
    const bad = async (overrides, re) => {
      const { r } = await register(overrides);
      assert.equal(r.status, 400, JSON.stringify(overrides));
      assert.match(r.data.message, re);
    };
    await bad({ state: "MP" }, /state from the list/);
    await bad({ counsellorTypes: ["Astrologer"] }, /not in the counsellor type list/);
    await bad({ specialisations: ["Stream selection"] }, /not in the specialisation list/);
    await bad({ languages: ["Klingon"] }, /at least one language/);
    await bad({ yearsOfExperience: 2.5 }, /whole number/);
    await bad({ linkedInUrl: "example.com/me" }, /linkedin\.com/);

    const ok = await register({ linkedInUrl: "linkedin.com/in/neha" });
    assert.equal(ok.r.status, 201, JSON.stringify(ok.r.data));
    const c = await h.model("Counsellor").findOne({ email: ok.email }).lean();
    assert.equal(c.state, "Rajasthan");
    assert.deepEqual(c.counsellorTypes, ["Career Counsellor"]);
    assert.deepEqual(c.languages, ["Hindi", "English"]);
    assert.equal(c.linkedInUrl, "https://linkedin.com/in/neha");
    assert.equal(c.headline, "");
    assert.equal(c.profileCompletionPercent, 0);
    assert.equal(c.sessionPrice30Min, undefined);
    assert.equal(c.verificationStatus, "Pending");
    assert.equal((await h.model("User").findOne({ email: ok.email }).lean()).state, "Rajasthan");
  });

  test("Pending counsellors cannot log in; after approval onboarding needs headline, bio and a language", async () => {
    const { email } = await register();
    const pending = await login(email);
    assert.equal(pending.status, 403);

    const c = await h.model("Counsellor").findOne({ email }).lean();
    const admin = await h.createUser("admin");
    await h.put(`/api/counsellors/admin/${c._id}/status`, { status: "Verified" }, { token: admin.token });
    const first = await login(email);
    assert.equal(first.status, 200);
    assert.equal(first.data.user.role, "counsellor");
    assert.equal(first.data.user.isOnboarded, false);
    const token = first.data.token;

    const noHeadline = await h.put("/api/counsellors/me/onboarding", { bio: "Hi", languages: ["Hindi"] }, { token });
    assert.equal(noHeadline.status, 400);
    assert.match(noHeadline.data.message, /headline/);
    const done = await h.put(
      "/api/counsellors/me/onboarding",
      { headline: "Career counsellor for Class 9–12", bio: "Ten years of helping students.", languages: ["Hindi", "Klingon"], sessionPrice30Min: 999 },
      { token }
    );
    assert.equal(done.status, 200, JSON.stringify(done.data));
    assert.deepEqual(done.data.data.languages, ["Hindi"]);
    assert.equal(done.data.data.sessionPrice30Min, undefined);
    assert.equal((await login(email)).data.user.isOnboarded, true);
  });

  test("Overview has real numbers and a checklist; profile edits are validated and reach students", async () => {
    const { token, email, counsellor } = await approvedCounsellor();
    const first = (await h.get(`${D}/overview`, { token })).data.data;
    assert.ok(first.options.specialisations.includes("Exam Stress & Anxiety"));
    assert.deepEqual(first.overview.missingProfileItems.map((m) => m.key), ["photo", "headline", "links"]);
    assert.equal(first.overview.profileCompletionPercent, 50);
    assert.equal(first.overview.profileViewsCount, 0);
    assert.equal(first.overview.pendingRequests, 0);

    const bad = async (body, re) => {
      const r = await h.put(`${D}/profile`, body, { token });
      assert.equal(r.status, 400, JSON.stringify(body));
      assert.match(r.data.message, re);
    };
    await bad({ state: "Atlantis" }, /state from the list/);
    await bad({ headline: " " }, /Headline cannot be empty/);
    await bad({ specialisations: [] }, /at least one specialisation/);
    await bad({ specialisations: ["Stream selection"] }, /not in the specialisation list/);
    await bad({ counsellorTypes: ["Career Counsellor", "Psychologist", "Academic Counsellor", "Educational Consultant"] }, /up to 3/);
    await bad({ websiteUrl: "not a url" }, /not a valid web address/);
    await bad({ qualification: "" }, /Qualification cannot be empty/);

    const ok = await h.put(
      `${D}/profile`,
      {
        fullName: "Neha S. Kapoor",
        headline: "Helping students pick the right stream",
        specialisations: ["stream & subject choice", "Exam Stress & Anxiety"],
        counsellorTypes: ["Academic Counsellor"],
        state: "delhi",
        websiteUrl: "neha.example.in",
        verificationStatus: "Verified",
        ratingAverage: 5,
      },
      { token }
    );
    assert.equal(ok.status, 200, JSON.stringify(ok.data));
    const saved = ok.data.data;
    assert.deepEqual(saved.specialisations, ["Stream & Subject Choice", "Exam Stress & Anxiety"]);
    assert.equal(saved.state, "Delhi");
    assert.equal(saved.websiteUrl, "https://neha.example.in/");
    assert.equal(saved.ratingAverage, 0); // not editable
    assert.equal((await h.model("User").findOne({ email }).lean()).name, "Neha S. Kapoor");
    const after = (await h.get(`${D}/overview`, { token })).data.data.overview;
    assert.deepEqual(after.missingProfileItems.map((m) => m.key), ["photo"]);
    assert.equal(after.profileCompletionPercent, 83);

    // Students see the new headline and filter by the new specialisation.
    const s = await h.createUser("student");
    const profile = (await h.get(`${C}/${counsellor._id}`, { token: s.token })).data.data;
    assert.equal(profile.counsellor.headline, "Helping students pick the right stream");
    const found = (await h.get(`${C}/search?specialisation=${encodeURIComponent("Stream & Subject Choice")}&q=neha`, { token: s.token })).data.data;
    assert.deepEqual(found.counsellors.map((c) => c.fullName), ["Neha S. Kapoor"]);
  });

  test("Photo upload rejects empty, non-image and oversized files before uploading", async () => {
    const { token } = await approvedCounsellor();
    const up = (imageBase64) => h.post(`${D}/photo`, { imageBase64 }, { token });
    assert.match((await up("")).data.message, /Choose a photo/);
    assert.match((await up("data:application/pdf;base64,AAAA")).data.message, /JPG, PNG or WebP/);
    const big = Buffer.alloc(5 * 1024 * 1024 + 10).toString("base64");
    const r = await up(`data:image/png;base64,${big}`);
    assert.equal(r.status, 400);
    assert.match(r.data.message, /smaller than 5 MB/);
  });

  test("Posts need a category; editing keeps likes; only the owner edits or deletes; delete removes reactions", async () => {
    const { token, counsellor } = await approvedCounsellor();
    const noCat = await h.post(`${D}/posts`, { title: "T", description: "D" }, { token });
    assert.equal(noCat.status, 400);
    assert.match(noCat.data.message, /category/);

    const created = await h.post(`${D}/posts`, { title: "Plan revision early", description: "Start with weak chapters.", category: "Exam Preparation" }, { token });
    assert.equal(created.status, 201, JSON.stringify(created.data));
    const postId = created.data.data._id;

    const s1 = await h.createUser("student");
    await h.put(`${C}/posts/${postId}/reaction`, { reaction: "like" }, { token: s1.token });

    const edited = await h.put(`${D}/posts/${postId}`, { title: "Plan revision early!", description: "Start with weak chapters.", category: "Study Strategies" }, { token });
    assert.equal(edited.status, 200, JSON.stringify(edited.data));
    const list = (await h.get(`${D}/posts`, { token })).data;
    assert.ok(list.categories.includes("Mental Wellbeing"));
    assert.deepEqual(list.data.map((p) => [p.title, p.category, p.likesCount]), [["Plan revision early!", "Study Strategies", 1]]);

    const other = await approvedCounsellor();
    assert.equal((await h.put(`${D}/posts/${postId}`, { title: "x", description: "y", category: "Motivation" }, { token: other.token })).status, 404);
    assert.equal((await h.del(`${D}/posts/${postId}`, { token: other.token })).status, 404);

    assert.equal((await h.del(`${D}/posts/${postId}`, { token })).status, 200);
    assert.equal(await h.model("PostReaction").countDocuments({ postId }), 0);
    assert.equal(await h.model("CounsellorPost").countDocuments({ counsellorId: counsellor._id }), 0);
  });

  test("The counsellor sees their rating and visible reviews, but not hidden ones; experts cannot use this API", async () => {
    const { token, counsellor } = await approvedCounsellor();
    const s1 = await h.createUser("student", { name: "Riya Sharma" });
    const s2 = await h.createUser("student", { name: "Aman Gupta" });
    await h.put(`${C}/${counsellor._id}/review`, { rating: 4, text: "Clear advice" }, { token: s1.token });
    await h.put(`${C}/${counsellor._id}/review`, { rating: 1, text: "Rude words" }, { token: s2.token });
    const hidden = await h.model("ProfileReview").findOne({ targetId: counsellor._id, rating: 1 }).lean();
    const admin = await h.createUser("admin");
    await h.put(`/api/admin/profile-reviews/${hidden._id}/status`, { status: "hidden" }, { token: admin.token });

    const d = (await h.get(`${D}/reviews`, { token })).data.data;
    assert.equal(d.summary.count, 1);
    assert.deepEqual(d.reviews.map((r) => [r.reviewerName, r.rating, r.text]), [["Riya S.", 4, "Clear advice"]]);

    const expert = await h.createUser("industry_expert");
    assert.equal((await h.get(`${D}/reviews`, { token: expert.token })).status, 403);
  });

  test("Admin search with special characters does not crash", async () => {
    const admin = await h.createUser("admin");
    const r = await h.get(`/api/counsellors/admin?search=${encodeURIComponent("((")}`, { token: admin.token });
    assert.equal(r.status, 200);
  });
});
