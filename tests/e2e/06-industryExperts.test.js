// User Story 6: Meet Industry Experts — experts suggested for the locked career (linked by profession),
// search across all verified experts, the expert profile with ratings & reviews, and posts with likes (no dislike).
const { test, before, after, describe } = require("node:test");
const assert = require("node:assert/strict");
const h = require("../helpers/harness");

const E = "/api/explore-experts";

async function student({ lock, name = "Riya Sharma", classLevel } = {}) {
  const s = await h.createUser("student", { name });
  await h.post("/api/student-dashboard/onboarding", { interests: ["technology"] }, { token: s.token });
  if (lock) {
    await h.post(`/api/career-fit/${lock}/read`, {}, { token: s.token });
    const r = await h.post("/api/career-fit/lock", { careerId: lock }, { token: s.token });
    assert.equal(r.status, 200, JSON.stringify(r.data));
  }
  if (classLevel) assert.equal((await h.put("/api/streams-info/profile", { classLevel, stream: "pcm" }, { token: s.token })).status, 200);
  return s;
}
const get = async (s, p) => {
  const r = await h.get(`${E}${p}`, { token: s.token });
  assert.equal(r.status, 200, JSON.stringify(r.data));
  return r.data.data;
};
const expertByName = (name) => h.model("IndustryExpert").findOne({ fullName: name }).lean();

describe("Meet Industry Experts", () => {
  before(() => h.start({ seeds: ["seedCareerCatalog.js", "seedDemoExpertNews.js"] }));
  after(h.stop);

  test("Sample experts have full profiles, sample reviews and no demo wording students can see", async () => {
    const experts = await h.model("IndustryExpert").find({ verificationStatus: "Verified" }).lean();
    assert.ok(experts.length >= 23, `only ${experts.length} experts`);
    for (const e of experts) {
      for (const f of ["fullName", "city", "state", "company", "headline", "bio", "jobTitle"]) {
        assert.doesNotMatch(String(e[f]), /demo|sample/i, `${e.fullName}.${f} = ${e[f]}`);
      }
      assert.ok(e.skills.length && e.languages.length && e.education, e.fullName);
      assert.ok(e.ratingCount >= 2 && e.ratingAverage >= 3, `${e.fullName} rating ${e.ratingAverage} (${e.ratingCount})`);
    }
  });

  test("Without a locked career the student is asked to lock one, but can search all experts", async () => {
    const s = await student();
    const d = await get(s, "/suggested");
    assert.equal(d.hasLockedCareer, false);
    assert.match(d.message, /Lock a career/);
    const all = await get(s, "/search");
    assert.ok(all.total >= 23);
    assert.equal(all.experts.length, 20);
    assert.equal(all.hasMore, true);
    assert.equal((await get(s, "/search?page=2")).experts.length, all.total - 20);
  });

  test("Suggested experts are the verified experts of the career's professions, best rated first", async () => {
    const s = await student({ lock: "software_engineer" });
    // An unverified expert of the same profession is never shown.
    const u = await h.createUser("industry_expert");
    await h.model("IndustryExpert").create({
      userId: u.user._id, fullName: "Pending Person", email: `p${Date.now()}@test.local`, phone: "9999999999", city: "Pune", state: "Maharashtra",
      jobTitle: "Dev", company: "X", professionId: "software_development", industry: "Software", primaryExpertise: "Code", yearsOfExperience: 3, bio: "b",
    });
    const d = await get(s, "/suggested");
    assert.equal(d.hasLockedCareer, true);
    assert.equal(d.career.careerId, "software_engineer");
    assert.deepEqual(d.professions.map((p) => p.id), ["software_development"]);
    assert.deepEqual(d.experts.map((e) => e.fullName).sort(), ["Arjun Mehta", "Sana Sheikh"]);
    assert.ok(d.experts[0].rating.average >= d.experts[1].rating.average);
    const card = d.experts.find((e) => e.fullName === "Arjun Mehta");
    assert.equal(card.profession.name, "Software Development");
    assert.equal(card.company, "Nimbus Software Labs");
    assert.equal(card.postsCount, 3);
    assert.equal(card.email, undefined);
    assert.equal(card.phone, undefined);
  });

  test("Search by name, company or skill, and filter by profession, location and language", async () => {
    const s = await student();
    const names = async (p) => (await get(s, `/search?${p}`)).experts.map((e) => e.fullName);
    assert.deepEqual(await names("q=nimbus"), ["Arjun Mehta"]);
    assert.deepEqual(await names("q=figma"), ["Meera Joshi"]);
    assert.ok((await names("q=sana")).includes("Sana Sheikh"));
    assert.deepEqual((await names("professionId=ai_data_science")).sort(), ["Priya Raman", "Vivek Iyer"]);
    assert.deepEqual((await names("state=telangana&professionId=software_development")), ["Sana Sheikh"]);
    assert.ok((await names("city=Mumbai")).length >= 3);
    assert.ok((await names("language=bengali")).includes("Dr. Ishita Banerjee"));
    assert.deepEqual(await names("q=.*("), []);

    const f = await get(s, "/filters");
    const sd = f.professions.find((p) => p.id === "software_development");
    assert.equal(sd.name, "Software Development");
    assert.equal(sd.count, 2);
    const ka = f.states.find((x) => x.state === "Karnataka");
    assert.ok(ka.cities.includes("Bengaluru"));
    assert.equal(f.languages[0].name, "English");
  });

  test("Expert profile: details, career match, rating summary; unknown or unverified experts are not found", async () => {
    const s = await student({ lock: "software_engineer" });
    const arjun = await expertByName("Arjun Mehta");
    const d = await get(s, `/${arjun._id}`);
    assert.equal(d.expert.fullName, "Arjun Mehta");
    assert.equal(d.expert.education, "B.Tech, Computer Science — NIT Surathkal");
    assert.ok(d.expert.skills.includes("Git"));
    assert.equal(d.expert.email, undefined);
    assert.equal(d.expert.phone, undefined);
    assert.equal(d.career.title, "Software Engineer");
    assert.equal(d.rating.count, arjun.ratingCount);
    assert.equal(Object.values(d.rating.distribution).reduce((a, b) => a + b, 0), d.rating.count);
    assert.equal(d.myReview, null);
    assert.equal(d.postsCount, 3);
    assert.ok(d.postCategories.length >= 1);

    const doctor = await expertByName("Dr. Rahul Verma");
    assert.equal((await get(s, `/${doctor._id}`)).career, null);

    assert.equal((await h.get(`${E}/nope`, { token: s.token })).status, 404);
    const pending = await h.model("IndustryExpert").findOne({ verificationStatus: "Pending" }).lean();
    assert.equal((await h.get(`${E}/${pending._id}`, { token: s.token })).status, 404);
    const expertUser = await h.createUser("industry_expert");
    assert.equal((await h.get(`${E}/suggested`, { token: expertUser.token })).status, 403);
  });

  test("Reviews: one per student, editable and deletable; names are shortened; admin can hide", async () => {
    const riya = await student({ name: "Riya Sharma", classLevel: "class_11" });
    const kabir = await student({ name: "Kabir" });
    const expert = await expertByName("Kavya Nair");
    const base = (await get(riya, `/${expert._id}`)).rating;

    const bad = await h.put(`${E}/${expert._id}/review`, { rating: 6 }, { token: riya.token });
    assert.equal(bad.status, 400);
    assert.match(bad.data.message, /1 to 5/);
    assert.equal((await h.put(`${E}/${expert._id}/review`, { rating: 4, text: "x".repeat(1001) }, { token: riya.token })).status, 400);

    let r = await h.put(`${E}/${expert._id}/review`, { rating: 1, text: "  Not helpful  " }, { token: riya.token });
    assert.equal(r.status, 200, JSON.stringify(r.data));
    assert.equal(r.data.data.myReview.reviewerName, "Riya S.");
    assert.equal(r.data.data.myReview.reviewerClass, "Class 11");
    assert.equal(r.data.data.myReview.text, "Not helpful");
    r = await h.put(`${E}/${expert._id}/review`, { rating: 5, text: "Changed my mind, great advice" }, { token: riya.token });
    assert.equal(r.data.data.rating.count, base.count + 1);
    assert.equal(r.data.data.myReview.rating, 5);
    await h.put(`${E}/${expert._id}/review`, { rating: 2 }, { token: kabir.token });

    const d = await get(riya, `/${expert._id}`);
    assert.equal(d.rating.count, base.count + 2);
    assert.equal(d.myReview.rating, 5);
    assert.equal(d.reviews.reviews[0].reviewerName, "Kabir");
    assert.equal(d.reviews.reviews[0].isMine, false);
    assert.equal(d.reviews.reviews[1].isMine, true);
    const stored = await h.model("IndustryExpert").findById(expert._id).lean();
    assert.equal(stored.ratingCount, base.count + 2);

    // Super admin hides Kabir's review: it disappears for students and from the average.
    const admin = await h.createUser("admin");
    const list = await h.get(`/api/admin/profile-reviews?targetType=expert&targetId=${expert._id}`, { token: admin.token });
    assert.equal(list.status, 200);
    const kabirReview = list.data.data.reviews.find((x) => x.reviewerName === "Kabir");
    assert.equal((await h.put(`/api/admin/profile-reviews/${kabirReview.reviewId}/status`, { status: "hidden" }, { token: riya.token })).status, 403);
    assert.equal((await h.put(`/api/admin/profile-reviews/${kabirReview.reviewId}/status`, { status: "hidden" }, { token: admin.token })).status, 200);
    const afterHide = await get(riya, `/${expert._id}`);
    assert.equal(afterHide.rating.count, base.count + 1);
    assert.ok(!afterHide.reviews.reviews.some((x) => x.reviewerName === "Kabir"));
    assert.equal((await get(kabir, `/${expert._id}`)).myReview.isHidden, true);
    const adminList = await h.get(`/api/admin/profile-reviews?targetType=expert&targetId=${expert._id}`, { token: admin.token });
    assert.equal(adminList.data.data.reviews.find((x) => x.reviewerName === "Kabir").status, "hidden");

    // Riya deletes hers.
    assert.equal((await h.del(`${E}/${expert._id}/review`, { token: riya.token })).status, 200);
    assert.equal((await h.del(`${E}/${expert._id}/review`, { token: riya.token })).status, 404);
    const end = await get(riya, `/${expert._id}`);
    assert.equal(end.myReview, null);
    assert.equal(end.rating.count, base.count);
    assert.equal(end.rating.average, base.average);
  });

  test("Posts: the expert's feed with likes (no dislike), one like per student, shown in Career Journey too", async () => {
    const a = await student({ lock: "software_engineer" });
    const b = await student({ name: "Aman Gupta" });
    const arjun = await expertByName("Arjun Mehta");
    const feed = await get(a, `/${arjun._id}/posts`);
    assert.equal(feed.total, 3);
    const post = feed.posts[0];
    assert.equal(post.myReaction, 0);
    assert.ok(post.description.length > 50);
    const cat = await get(a, `/${arjun._id}/posts?category=${encodeURIComponent(post.category)}`);
    assert.ok(cat.posts.every((p) => p.category === post.category));

    const react = async (s, reaction) => {
      const r = await h.put(`${E}/posts/${post.postId}/reaction`, { reaction }, { token: s.token });
      assert.equal(r.status, 200, JSON.stringify(r.data));
      return r.data.data;
    };
    assert.deepEqual(await react(a, "like"), { postId: String(post.postId), likesCount: 1, myReaction: 1 });
    await react(a, "like"); // repeating does not double count
    let r = await react(b, "like");
    assert.equal(r.likesCount, 2);
    r = await react(b, "none"); // unlike
    assert.equal(r.likesCount, 1);
    for (const reaction of ["dislike", -1, "love"]) {
      assert.equal((await h.put(`${E}/posts/${post.postId}/reaction`, { reaction }, { token: b.token })).status, 400, String(reaction));
    }
    assert.equal(await h.model("PostReaction").countDocuments({ postId: post.postId }), 1);

    const again = (await get(a, `/${arjun._id}/posts`)).posts.find((p) => String(p.postId) === String(post.postId));
    assert.equal(again.myReaction, 1);
    assert.equal(again.likesCount, 1);
    assert.equal(again.dislikesCount, undefined);
    assert.equal((await get(b, `/${arjun._id}/posts`)).posts.find((p) => String(p.postId) === String(post.postId)).myReaction, 0);

    // Same counts and reaction in Career Journey's News & Updates.
    const journey = await h.get("/api/career-journey/updates", { token: a.token });
    assert.equal(journey.status, 200, JSON.stringify(journey.data));
    const jp = journey.data.data.updates.find((u) => String(u.postId) === String(post.postId));
    assert.equal(jp.myReaction, 1);
    assert.equal(jp.likesCount, 1);
    assert.equal(jp.dislikesCount, undefined);
    const one = await h.get(`/api/career-journey/updates/${post.postId}`, { token: a.token });
    assert.equal(one.data.data.myReaction, 1);
    assert.equal(one.data.data.dislikesCount, undefined);

    // When the super admin deletes a student account, their reviews and reactions go with it.
    const c = await student({ name: "Temp Kid" });
    await h.put(`${E}/posts/${post.postId}/reaction`, { reaction: "like" }, { token: c.token });
    await h.put(`${E}/${arjun._id}/review`, { rating: 1, text: "temp" }, { token: c.token });
    const withC = await h.model("IndustryExpert").findById(arjun._id).lean();
    const admin = await h.createUser("admin");
    const del = await h.del(`/api/users/${c.user._id}`, { token: admin.token });
    assert.equal(del.status, 200, JSON.stringify(del.data));
    const withoutC = await h.model("IndustryExpert").findById(arjun._id).lean();
    assert.equal(withoutC.ratingCount, withC.ratingCount - 1);
    assert.equal(await h.model("ProfileReview").countDocuments({ userId: c.user._id }), 0);
    assert.equal(await h.model("PostReaction").countDocuments({ userId: c.user._id }), 0);
    assert.equal((await h.model("ExpertPost").findById(post.postId).lean()).likesCount, 1); // only student a's like is left

    // Posts of an expert who is no longer verified cannot be reacted to.
    await h.model("IndustryExpert").updateOne({ _id: arjun._id }, { verificationStatus: "Suspended" });
    assert.equal((await h.put(`${E}/posts/${post.postId}/reaction`, { reaction: "like" }, { token: a.token })).status, 404);
    await h.model("IndustryExpert").updateOne({ _id: arjun._id }, { verificationStatus: "Verified" });
  });
});
