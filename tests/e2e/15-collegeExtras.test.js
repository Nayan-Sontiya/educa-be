// User Story 15: College extras — the admissions open/closed tag, ratings & reviews of a college (students
// write them, the college reads them, the super admin can hide them) and the college's community feed
// (the college posts from the app, students see the posts on the college page and can like them).
const { test, before, after, describe } = require("node:test");
const assert = require("node:assert/strict");
const h = require("../helpers/harness");

const PASSWORD = "Strong@123";
const C = "/api/explore-colleges";
const ME = "/api/colleges/me";

async function approvedCollege(name) {
  const officialEmail = `college.${Date.now()}.${Math.random().toString(36).slice(2, 6)}@test.local`;
  const r = await h.post("/api/colleges/register", {
    collegeName: name, representativeName: "Anil Verma", designation: "Registrar",
    officialEmail, mobile: "9876543210", password: PASSWORD, confirmPassword: PASSWORD,
    city: "Jabalpur", state: "madhya pradesh", acceptTerms: true,
  });
  assert.equal(r.status, 201, JSON.stringify(r.data));
  const admin = await h.createUser("admin");
  assert.equal((await h.patch(`/api/colleges/${r.data.data.collegeId}/status`, { status: "Verified" }, { token: admin.token })).status, 200);
  const l = await h.post("/api/auth/login", { email: officialEmail, password: PASSWORD });
  assert.equal(l.status, 200, JSON.stringify(l.data));
  return { collegeId: r.data.data.collegeId, token: l.data.token };
}

const ok = async (p) => {
  const r = await p;
  assert.ok(r.status >= 200 && r.status < 300, JSON.stringify(r.data));
  return r.data;
};

describe("College extras", () => {
  before(() => h.start());
  after(() => h.stop());

  test("Admissions tag: the college sets it; students see it on cards and details and can filter by it", async () => {
    const a = await approvedCollege("Satpura College of Engineering");
    const b = await approvedCollege("Satpura Arts College");
    const s = await h.createUser("student");

    let me = (await ok(h.get(ME, { token: a.token }))).data;
    assert.equal(me.college.admissionStatus, null);
    assert.deepEqual(me.options.admissionStatuses, ["open", "closed"]);

    assert.equal((await h.put(`${ME}/profile`, { admissionStatus: "maybe" }, { token: a.token })).status, 400);
    assert.equal((await h.put(`${ME}/profile`, { admissionNote: "x".repeat(201) }, { token: a.token })).status, 400);
    me = (await ok(h.put(`${ME}/profile`, { admissionStatus: "open", admissionNote: "Apply by 30 June for B.Tech" }, { token: a.token }))).data;
    assert.equal(me.college.admissionStatus, "open");
    await ok(h.put(`${ME}/profile`, { admissionStatus: "closed" }, { token: b.token }));

    const detail = (await ok(h.get(`${C}/${a.collegeId}`, { token: s.token }))).data;
    assert.deepEqual(detail.college.admission, { status: "open", note: "Apply by 30 June for B.Tech" });
    assert.deepEqual(detail.college.representative, { name: "Anil Verma", designation: "Registrar" });

    const all = (await ok(h.get(`${C}/search?q=Satpura`, { token: s.token }))).data.colleges;
    assert.equal(all.length, 2);
    assert.equal(all.find((c) => c._id === b.collegeId).admission.status, "closed");
    const open = (await ok(h.get(`${C}/search?q=Satpura&admissionOpen=1`, { token: s.token }))).data.colleges;
    assert.deepEqual(open.map((c) => c._id), [a.collegeId]);

    // Clearing the tag
    me = (await ok(h.put(`${ME}/profile`, { admissionStatus: null }, { token: a.token }))).data;
    assert.equal(me.college.admissionStatus, null);
  });

  test("Reviews: students rate a college once (edit / delete), the college sees them, the super admin can hide one", async () => {
    const col = await approvedCollege("Vindhya Institute");
    const s1 = await h.createUser("student", { name: "Riya Sharma" });
    const s2 = await h.createUser("student", { name: "Kabir Mehta" });

    assert.equal((await h.put(`${C}/${col.collegeId}/review`, { rating: 6 }, { token: s1.token })).status, 400);
    const saved = (await ok(h.put(`${C}/${col.collegeId}/review`, { rating: 5, text: "Great labs." }, { token: s1.token }))).data;
    assert.equal(saved.myReview.reviewerName, "Riya S.");
    await ok(h.put(`${C}/${col.collegeId}/review`, { rating: 4, text: "Good labs." }, { token: s1.token })); // edit, still one review
    await ok(h.put(`${C}/${col.collegeId}/review`, { rating: 2 }, { token: s2.token }));

    let d = (await ok(h.get(`${C}/${col.collegeId}`, { token: s1.token }))).data;
    assert.equal(d.rating.count, 2);
    assert.equal(d.rating.average, 3);
    assert.equal(d.myReview.rating, 4);
    assert.equal(d.session, undefined, "colleges don't take session bookings");
    const card = (await ok(h.get(`${C}/search?q=Vindhya`, { token: s1.token }))).data.colleges[0];
    assert.deepEqual(card.rating, { average: 3, count: 2 });

    // The college reads its reviews (no student ids) and its overview shows the rating
    const mine = (await ok(h.get(`${ME}/reviews`, { token: col.token }))).data;
    assert.equal(mine.summary.count, 2);
    assert.equal(mine.reviews.length, 2);
    assert.ok(mine.reviews.every((r) => r.userId === undefined && r.isMine === false));
    const overview = (await ok(h.get(ME, { token: col.token }))).data.overview;
    assert.equal(overview.ratingCount, 2);
    // Students only — the college can't review itself
    assert.equal((await h.put(`${C}/${col.collegeId}/review`, { rating: 5 }, { token: col.token })).status, 403);

    // Super admin hides the 2-star review: the average and counts follow
    const admin = await h.createUser("admin");
    const list = (await ok(h.get(`/api/admin/profile-reviews?targetType=college&targetId=${col.collegeId}`, { token: admin.token }))).data;
    const low = list.reviews.find((r) => r.rating === 2);
    await ok(h.put(`/api/admin/profile-reviews/${low.reviewId}/status`, { status: "hidden" }, { token: admin.token }));
    d = (await ok(h.get(`${C}/${col.collegeId}`, { token: s2.token }))).data;
    assert.equal(d.rating.count, 1);
    assert.equal(d.myReview.isHidden, true);
    assert.equal((await h.model("College").findById(col.collegeId).lean()).ratingAverage, 4);

    // Delete
    await ok(h.del(`${C}/${col.collegeId}/review`, { token: s1.token }));
    assert.equal((await h.del(`${C}/${col.collegeId}/review`, { token: s1.token })).status, 404);
    assert.equal((await ok(h.get(`${ME}/reviews`, { token: col.token }))).data.summary.count, 0);
  });

  test("Community feed: the college manages its own posts; students see published posts and like them", async () => {
    const a = await approvedCollege("Narmada Valley College");
    const b = await approvedCollege("Tapti College");
    const s = await h.createUser("student");

    assert.equal((await h.post(`${ME}/posts`, { title: "Hi", description: "x", category: "Not a category" }, { token: a.token })).status, 400);
    assert.equal((await h.post(`${ME}/posts`, { title: "", description: "x", category: "Event" }, { token: a.token })).status, 400);
    const created = await ok(h.post(`${ME}/posts`, { title: "Admissions open", description: "Apply by June.", category: "Admission Update" }, { token: a.token }));
    const postId = created.data._id;
    const list = await ok(h.get(`${ME}/posts`, { token: a.token }));
    assert.equal(list.data.length, 1);
    assert.ok(list.categories.includes("Admission Update"));

    // Another college can't see or change it
    assert.equal((await ok(h.get(`${ME}/posts`, { token: b.token }))).data.length, 0);
    assert.equal((await h.put(`${ME}/posts/${postId}`, { title: "Mine", description: "x", category: "Event" }, { token: b.token })).status, 404);
    assert.equal((await h.del(`${ME}/posts/${postId}`, { token: b.token })).status, 404);
    // Students can't post as a college
    assert.equal((await h.post(`${ME}/posts`, { title: "x", description: "x", category: "Event" }, { token: s.token })).status, 403);

    await ok(h.put(`${ME}/posts/${postId}`, { title: "Admissions open for 2027", description: "Apply by 30 June.", category: "Admission Update" }, { token: a.token }));

    // An old draft (from the earlier web workspace) is not shown to students
    await h.model("CollegePost").create({ collegeId: a.collegeId, title: "Draft", description: "Hidden", category: "Event", status: "draft" });

    const page = (await ok(h.get(`${C}/${a.collegeId}/posts`, { token: s.token }))).data;
    assert.deepEqual(page.posts.map((p) => p.title), ["Admissions open for 2027"]);
    assert.equal(page.posts[0].myReaction, 0);
    assert.equal((await ok(h.get(`${C}/${a.collegeId}`, { token: s.token }))).data.postsCount, 1);

    const liked = (await ok(h.put(`${C}/posts/${postId}/reaction`, { reaction: "like" }, { token: s.token }))).data;
    assert.equal(liked.likesCount, 1);
    assert.equal((await h.put(`${C}/posts/${postId}/reaction`, { reaction: "dislike" }, { token: s.token })).status, 400);
    assert.equal((await ok(h.get(`${C}/${a.collegeId}/posts`, { token: s.token }))).data.posts[0].myReaction, 1);
    assert.equal((await ok(h.get(ME, { token: a.token }))).data.overview.totalLikes, 1);
    await ok(h.put(`${C}/posts/${postId}/reaction`, { reaction: "none" }, { token: s.token }));
    assert.equal((await h.model("CollegePost").findById(postId).lean()).likesCount, 0);

    // Drafts can't be liked; deleting a post removes its likes
    const draft = await h.model("CollegePost").findOne({ title: "Draft" }).lean();
    assert.equal((await h.put(`${C}/posts/${draft._id}/reaction`, { reaction: "like" }, { token: s.token })).status, 404);
    await ok(h.put(`${C}/posts/${postId}/reaction`, { reaction: "like" }, { token: s.token }));
    await ok(h.del(`${ME}/posts/${postId}`, { token: a.token }));
    assert.equal(await h.model("PostReaction").countDocuments({ postType: "college", postId }), 0);

    // A suspended college's posts disappear
    await ok(h.post(`${ME}/posts`, { title: "Sports day", description: "Join us.", category: "Sports" }, { token: a.token }));
    await h.model("College").updateOne({ _id: a.collegeId }, { verificationStatus: "Suspended" });
    assert.equal((await h.get(`${C}/${a.collegeId}/posts`, { token: s.token })).status, 404);
  });

  test("Deleting a student removes their college reviews and likes", async () => {
    const col = await approvedCollege("Mahakal College");
    const s = await h.createUser("student");
    const post = await ok(h.post(`${ME}/posts`, { title: "Fest", description: "Annual fest.", category: "Cultural Activity" }, { token: col.token }));
    await ok(h.put(`${C}/posts/${post.data._id}/reaction`, { reaction: "like" }, { token: s.token }));
    await ok(h.put(`${C}/${col.collegeId}/review`, { rating: 5 }, { token: s.token }));
    const admin = await h.createUser("admin");
    await ok(h.del(`/api/users/${s.user._id}`, { token: admin.token }));
    const college = await h.model("College").findById(col.collegeId).lean();
    assert.equal(college.ratingCount, 0);
    assert.equal((await h.model("CollegePost").findById(post.data._id).lean()).likesCount, 0);
  });
});
