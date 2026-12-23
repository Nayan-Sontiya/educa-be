// User Story 7: Counsellors — every verified counsellor (no career suggestions) with search and filters,
// the counsellor profile with ratings & reviews, and their posts with likes.
const { test, before, after, describe } = require("node:test");
const assert = require("node:assert/strict");
const h = require("../helpers/harness");

const C = "/api/explore-counsellors";

async function student(name = "Riya Sharma") {
  const s = await h.createUser("student", { name });
  await h.post("/api/student-dashboard/onboarding", { interests: ["technology"] }, { token: s.token });
  return s;
}
const get = async (s, p) => {
  const r = await h.get(`${C}${p}`, { token: s.token });
  assert.equal(r.status, 200, JSON.stringify(r.data));
  return r.data.data;
};
const byName = (name) => h.model("Counsellor").findOne({ fullName: name }).lean();

describe("Counsellors", () => {
  before(() => h.start({ seeds: ["seedCareerCatalog.js", "seedSampleCounsellors.js", "seedDemoExpertNews.js"] }));
  after(h.stop);

  test("Sample counsellors have full profiles, posts and sample reviews, with no demo wording", async () => {
    const list = await h.model("Counsellor").find({ verificationStatus: "Verified" }).lean();
    assert.equal(list.length, 10);
    for (const c of list) {
      for (const f of ["fullName", "city", "organisation", "headline", "bio", "qualification"]) {
        assert.doesNotMatch(String(c[f]), /demo|sample/i, `${c.fullName}.${f}`);
      }
      assert.ok(c.counsellorTypes.length && c.specialisations.length && c.languages.length, c.fullName);
      assert.ok(c.ratingCount >= 2, c.fullName);
      assert.ok((await h.model("CounsellorPost").countDocuments({ counsellorId: c._id })) >= 2, c.fullName);
    }
  });

  test("A new counsellor can register, is hidden until approved, then shows to students and can post", async () => {
    const s = await student();
    const email = `new.counsellor.${Date.now()}@test.local`;
    const reg = await h.post("/api/counsellors/register", {
      fullName: "Farah Siddiqui", email, phone: "9876543210", password: "Strong@123", confirmPassword: "Strong@123",
      city: "Bhopal", state: "Madhya Pradesh", counsellorTypes: ["Career Counsellor"], yearsOfExperience: 4,
      specialisations: ["Career Guidance"], bio: "I guide students.", qualification: "M.A. Psychology", languages: ["Hindi"], acceptTerms: true,
    });
    assert.equal(reg.status, 201, JSON.stringify(reg.data));
    const user = await h.model("User").findOne({ email }).lean();
    assert.equal(user.role, "counsellor");
    const farah = await byName("Farah Siddiqui");
    assert.equal(farah.verificationStatus, "Pending");
    assert.equal((await h.get(`${C}/${farah._id}`, { token: s.token })).status, 404);
    assert.equal((await get(s, "/search?q=farah")).total, 0);

    const admin = await h.createUser("admin");
    assert.equal((await h.put(`/api/counsellors/admin/${farah._id}/status`, { status: "Verified" }, { token: admin.token })).status, 200);
    assert.deepEqual((await get(s, "/search?q=farah")).counsellors.map((c) => c.fullName), ["Farah Siddiqui"]);

    // Her own post reaches students on her profile.
    const jwt = require("jsonwebtoken");
    const token = jwt.sign({ id: user._id, role: "counsellor" }, "test_jwt_secret", { expiresIn: "1h" });
    const post = await h.post("/api/counsellors/dashboard/posts", { title: "Plan your revision", description: "Start with the hardest chapter.", category: "Exam Preparation" }, { token });
    assert.equal(post.status, 201, JSON.stringify(post.data));
    const feed = await get(s, `/${farah._id}/posts`);
    assert.deepEqual(feed.posts.map((p) => p.title), ["Plan your revision"]);
    await h.model("Counsellor").updateOne({ _id: farah._id }, { verificationStatus: "Suspended" });
  });

  test("All counsellors are listed best rated first; search and filters work", async () => {
    const s = await student();
    const all = await get(s, "/search");
    assert.equal(all.total, 10);
    const ratings = all.counsellors.map((c) => c.rating.average);
    assert.deepEqual(ratings, [...ratings].sort((a, b) => b - a));
    const card = all.counsellors.find((c) => c.fullName === "Anjali Mehra");
    assert.deepEqual(card.counsellorTypes, ["Career Counsellor", "Academic Counsellor"]);
    assert.equal(card.organisation, "PathFinder Career Studio");
    assert.equal(card.postsCount, 3);
    assert.equal(card.email, undefined);
    assert.equal(card.phone, undefined);

    const names = async (p) => (await get(s, `/search?${p}`)).counsellors.map((c) => c.fullName).sort();
    assert.deepEqual(await names("q=calm minds"), ["Dr. Sunita Rao"]);
    assert.deepEqual(await names("q=study abroad"), ["Imran Khan"]);
    assert.deepEqual(await names(`type=${encodeURIComponent("Psychologist")}`), ["Dr. Sunita Rao"]);
    assert.ok((await names(`specialisation=${encodeURIComponent("Exam Stress & Anxiety")}`)).includes("Meenakshi Pillai"));
    assert.deepEqual(await names("language=malayalam"), ["Rahul Nair"]);
    assert.deepEqual(await names("state=Maharashtra&city=pune"), ["Kavita Joshi"]);
    assert.deepEqual(await names("q=(("), []);

    const f = await get(s, "/filters");
    assert.ok(f.types.find((t) => t.name === "Career Counsellor").count >= 4);
    assert.ok(f.specialisations.some((x) => x.name === "College Admissions"));
    assert.ok(f.states.find((x) => x.state === "Maharashtra").cities.includes("Mumbai"));
    assert.equal(f.languages[0].name, "English");

    const expert = await h.createUser("industry_expert");
    assert.equal((await h.get(`${C}/search`, { token: expert.token })).status, 403);
  });

  test("Counsellor profile, reviews (one per student) and admin hide", async () => {
    const s = await student("Kabir Shah");
    const sunita = await byName("Dr. Sunita Rao");
    const d = await get(s, `/${sunita._id}`);
    assert.equal(d.counsellor.fullName, "Dr. Sunita Rao");
    assert.equal(d.counsellor.qualification, "Ph.D. Clinical Psychology · RCI licensed");
    assert.ok(d.counsellor.specialisations.includes("Exam Stress & Anxiety"));
    assert.equal(d.counsellor.email, undefined);
    assert.equal(d.postsCount, 3);
    assert.equal(d.rating.count, sunita.ratingCount);
    assert.equal(d.myReview, null);
    assert.equal((await h.get(`${C}/abc`, { token: s.token })).status, 404);

    const r = await h.put(`${C}/${sunita._id}/review`, { rating: 2, text: "ok" }, { token: s.token });
    assert.equal(r.status, 200, JSON.stringify(r.data));
    assert.equal(r.data.data.myReview.reviewerName, "Kabir S.");
    await h.put(`${C}/${sunita._id}/review`, { rating: 5, text: "Really helped with my exam stress" }, { token: s.token });
    const after = await get(s, `/${sunita._id}`);
    assert.equal(after.rating.count, d.rating.count + 1);
    assert.equal(after.myReview.rating, 5);
    assert.equal(await h.model("ProfileReview").countDocuments({ targetType: "counsellor", targetId: sunita._id, userId: s.user._id }), 1);
    // A counsellor review does not show on an expert with the same id space.
    assert.equal(await h.model("ProfileReview").countDocuments({ targetType: "expert", userId: s.user._id }), 0);

    const admin = await h.createUser("admin");
    const list = await h.get(`/api/admin/profile-reviews?targetType=counsellor&targetId=${sunita._id}`, { token: admin.token });
    const mine = list.data.data.reviews.find((x) => x.reviewerName === "Kabir S.");
    await h.put(`/api/admin/profile-reviews/${mine.reviewId}/status`, { status: "hidden" }, { token: admin.token });
    assert.equal((await get(s, `/${sunita._id}`)).rating.count, d.rating.count);
    assert.equal((await h.model("Counsellor").findById(sunita._id).lean()).ratingCount, d.rating.count);

    assert.equal((await h.del(`${C}/${sunita._id}/review`, { token: s.token })).status, 200);
    assert.equal((await get(s, `/${sunita._id}`)).myReview, null);
  });

  test("Counsellor posts: category filter and likes per student (no dislike)", async () => {
    const a = await student();
    const b = await student("Aman Gupta");
    const sunita = await byName("Dr. Sunita Rao");
    const feed = await get(a, `/${sunita._id}/posts`);
    assert.equal(feed.total, 3);
    const cat = await get(a, `/${sunita._id}/posts?category=${encodeURIComponent("Mental Wellbeing")}`);
    assert.equal(cat.total, 2);
    const post = feed.posts[0];

    const react = async (s, reaction) => (await h.put(`${C}/posts/${post.postId}/reaction`, { reaction }, { token: s.token })).data.data;
    assert.equal((await react(a, "like")).likesCount, 1);
    const r = await react(b, "like");
    assert.equal(r.likesCount, 2);
    assert.equal((await h.put(`${C}/posts/${post.postId}/reaction`, { reaction: "dislike" }, { token: a.token })).status, 400);
    assert.equal((await react(a, "none")).likesCount, 1);
    const again = (await get(a, `/${sunita._id}/posts`)).posts.find((p) => String(p.postId) === String(post.postId));
    assert.equal(again.myReaction, 0);
    assert.equal(again.likesCount, 1);
    assert.equal(again.dislikesCount, undefined);

    // An expert's post cannot be reacted to through the counsellor endpoint.
    const expertPost = await h.model("ExpertPost").findOne().lean();
    assert.equal((await h.put(`${C}/posts/${expertPost._id}/reaction`, { reaction: "like" }, { token: a.token })).status, 404);
  });
});
