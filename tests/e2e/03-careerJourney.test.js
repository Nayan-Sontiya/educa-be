// User Story 3: Career Journey — news & updates and tasks/progress for the locked career.
const { test, before, after, describe } = require("node:test");
const assert = require("node:assert/strict");
const h = require("../helpers/harness");

const J = "/api/career-journey";

async function student({ lock } = {}) {
  const s = await h.createUser("student", { academicLevel: "Class 10", name: "Riya Sharma" });
  await h.post("/api/student-dashboard/onboarding", { interests: ["technology"] }, { token: s.token });
  if (lock) {
    assert.equal((await h.post(`/api/career-fit/${lock}/read`, {}, { token: s.token })).status, 200);
    const r = await h.post("/api/career-fit/lock", { careerId: lock }, { token: s.token });
    assert.equal(r.status, 200, JSON.stringify(r.data));
  }
  return s;
}

/** Correct answers straight from the DB (the API never sends them). */
async function correctAnswers(missionId) {
  const m = await h.model("CareerJourneyMission").findOne({ missionId }).lean();
  return m.questions.map((q) => q.correctAnswerIndex);
}

describe("Career Journey", () => {
  before(() => h.start({ seeds: ["seedCareerCatalog.js", "seedCareerJourneyMissions.js", "seedDemoExpertNews.js"] }));
  after(h.stop);

  test("Without a locked career the journey asks the student to lock one", async () => {
    const s = await student();
    const d = await h.get(`${J}/dashboard`, { token: s.token });
    assert.equal(d.status, 200);
    assert.equal(d.data.data.hasLockedCareer, false);
    assert.match(d.data.data.message, /Lock a career/);
    assert.equal((await h.get(`${J}/updates`, { token: s.token })).status, 400);
    assert.equal((await h.get(`${J}/items/software_engineer_f_questions`, { token: s.token })).status, 400);
  });

  test("Dashboard shows stages, progress and only Foundation unlocked at the start", async () => {
    const s = await student({ lock: "software_engineer" });
    const d = (await h.get(`${J}/dashboard`, { token: s.token })).data.data;
    assert.equal(d.hasLockedCareer, true);
    assert.equal(d.career.title, "Software Engineer");
    assert.deepEqual(d.progress, { doneCount: 0, totalCount: 6, percent: 0, points: 0 });
    assert.deepEqual(d.stages.map((x) => [x.stage, x.unlocked]), [["Foundation", true], ["Explorer", false], ["Builder", false]]);
    assert.deepEqual(d.items.map((i) => i.status), ["todo", "todo", "locked", "locked", "locked", "locked"]);
    assert.equal(d.next.missionId, "software_engineer_f_questions");
    assert.match(d.guideMessage, /Riya/);
  });

  test("Questions: answers hidden, all required, pass mark 60%, best score kept, points once", async () => {
    const s = await student({ lock: "software_engineer" });
    const id = "software_engineer_f_questions";
    const item = (await h.get(`${J}/items/${id}`, { token: s.token })).data.data;
    assert.equal(item.type, "questions");
    assert.equal(item.questions.length, 3);
    assert.ok(!JSON.stringify(item).includes("correctAnswerIndex"), "answers never sent before submitting");

    assert.equal((await h.post(`${J}/items/${id}/answers`, { answers: [0] }, { token: s.token })).status, 400);

    const right = await correctAnswers(id);
    const wrong = right.map((a) => (a + 1) % 4);
    const fail = await h.post(`${J}/items/${id}/answers`, { answers: wrong }, { token: s.token });
    assert.equal(fail.status, 200);
    assert.equal(fail.data.data.passed, false);
    assert.equal(fail.data.data.score, 0);
    assert.equal(fail.data.data.progress.doneCount, 0);
    assert.ok(fail.data.data.results.every((r) => typeof r.correctAnswerIndex === "number" && r.explanation), "results explain answers");

    const pass = await h.post(`${J}/items/${id}/answers`, { answers: right.map((a) => ({ selectedOption: a })) }, { token: s.token });
    assert.equal(pass.data.data.passed, true);
    assert.equal(pass.data.data.pointsEarned, 20);
    assert.equal(pass.data.data.progress.points, 20);

    const again = await h.post(`${J}/items/${id}/answers`, { answers: wrong }, { token: s.token });
    assert.equal(again.data.data.pointsEarned, 0, "no points twice");
    assert.equal(again.data.data.progress.doneCount, 1, "stays done");
    const after = (await h.get(`${J}/items/${id}`, { token: s.token })).data.data.myProgress;
    assert.equal(after.bestScore, 100);
    assert.equal(after.attempts, 3);
  });

  test("Locked stages cannot be opened; finishing Foundation unlocks Explorer", async () => {
    const s = await student({ lock: "software_engineer" });
    const r = await h.get(`${J}/items/software_engineer_e_questions`, { token: s.token });
    assert.equal(r.status, 403);
    assert.match(r.data.message, /Foundation/);

    await h.post(`${J}/items/software_engineer_f_questions/answers`, { answers: await correctAnswers("software_engineer_f_questions") }, { token: s.token });
    assert.equal((await h.post(`${J}/items/software_engineer_f_task/complete`, { note: "short" }, { token: s.token })).status, 400, "note too short");
    const t = await h.post(`${J}/items/software_engineer_f_task/complete`, { note: "I wrote 10 steps for making tea and my sister followed them." }, { token: s.token });
    assert.equal(t.status, 200, JSON.stringify(t.data));
    assert.equal(t.data.data.pointsEarned, 15);
    assert.deepEqual(t.data.data.stages.map((x) => x.unlocked), [true, true, false]);

    const d = (await h.get(`${J}/dashboard`, { token: s.token })).data.data;
    assert.equal(d.progress.percent, 33);
    assert.match(d.guideMessage, /Explorer/);
    assert.equal((await h.get(`${J}/items/software_engineer_e_questions`, { token: s.token })).status, 200);
  });

  test("Project needs a valid link or a description; completing everything earns badges", async () => {
    const s = await student({ lock: "software_engineer" });
    for (const stage of ["f", "e"]) {
      await h.post(`${J}/items/software_engineer_${stage}_questions/answers`, { answers: await correctAnswers(`software_engineer_${stage}_questions`) }, { token: s.token });
      await h.post(`${J}/items/software_engineer_${stage}_task/complete`, { note: "Completed the task and wrote what I learned." }, { token: s.token });
    }
    await h.post(`${J}/items/software_engineer_b_questions/answers`, { answers: await correctAnswers("software_engineer_b_questions") }, { token: s.token });

    const p = `${J}/items/software_engineer_b_project/submit`;
    assert.equal((await h.post(p, { link: "not a link" }, { token: s.token })).status, 400);
    assert.equal((await h.post(p, { text: "too short" }, { token: s.token })).status, 400);
    const ok = await h.post(p, { link: "https://scratch.mit.edu/projects/123", text: "A calculator with four operations." }, { token: s.token });
    assert.equal(ok.status, 200, JSON.stringify(ok.data));
    assert.equal(ok.data.data.progress.percent, 100);
    assert.deepEqual(ok.data.data.newBadges.map((b) => b.badgeId).sort(), ["software_engineer_builder", "software_engineer_journey_complete"]);

    const d = (await h.get(`${J}/dashboard`, { token: s.token })).data.data;
    assert.equal(d.progress.points, 20 * 3 + 15 * 2 + 40);
    assert.equal(d.badges.length, 2);
    assert.match(d.guideMessage, /completed the whole/);
    const item = (await h.get(`${J}/items/software_engineer_b_project`, { token: s.token })).data.data;
    assert.equal(item.myProgress.submission.link, "https://scratch.mit.edu/projects/123");
  });

  test("Items of another career are refused; switching locked career keeps old progress", async () => {
    const s = await student({ lock: "software_engineer" });
    assert.equal((await h.get(`${J}/items/doctor_f_questions`, { token: s.token })).status, 403);
    await h.post(`${J}/items/software_engineer_f_questions/answers`, { answers: await correctAnswers("software_engineer_f_questions") }, { token: s.token });

    await h.post("/api/career-fit/data_scientist/read", {}, { token: s.token });
    await h.post("/api/career-fit/lock", { careerId: "data_scientist" }, { token: s.token });
    let d = (await h.get(`${J}/dashboard`, { token: s.token })).data.data;
    assert.equal(d.career.careerId, "data_scientist");
    assert.equal(d.progress.doneCount, 0);

    await h.post("/api/career-fit/lock", { careerId: "software_engineer" }, { token: s.token });
    d = (await h.get(`${J}/dashboard`, { token: s.token })).data.data;
    assert.equal(d.progress.doneCount, 1, "old journey progress is kept");
  });

  test("News & Updates: posts from verified experts in the career's professions only", async () => {
    const s = await student({ lock: "software_engineer" });
    const r = await h.get(`${J}/updates`, { token: s.token });
    assert.equal(r.status, 200);
    const { updates, categories, career } = r.data.data;
    assert.equal(career.title, "Software Engineer");
    assert.equal(updates.length, 5); // two sample Software Development experts: 3 + 2 posts
    assert.ok(updates.every((u) => u.author.profession === "Software Development"));
    assert.ok(categories.length >= 1);
    const dates = updates.map((u) => new Date(u.publishedAt).getTime());
    assert.deepEqual(dates, [...dates].sort((a, b) => b - a), "newest first");

    const filtered = await h.get(`${J}/updates?category=${encodeURIComponent(updates[0].category)}`, { token: s.token });
    assert.ok(filtered.data.data.updates.every((u) => u.category === updates[0].category));

    const one = await h.get(`${J}/updates/${updates[0].postId}`, { token: s.token });
    assert.equal(one.status, 200);
    assert.ok(one.data.data.description.length >= updates[0].excerpt.length - 1);
    assert.equal(one.data.data.viewsCount, 1);

    // A post from an expert of an unrelated profession is not reachable.
    const Expert = h.model("IndustryExpert");
    const doctorExpert = await Expert.findOne({ professionId: "medicine_healthcare" }).lean();
    const doctorPost = await h.model("ExpertPost").findOne({ expertId: doctorExpert._id }).lean();
    assert.equal((await h.get(`${J}/updates/${doctorPost._id}`, { token: s.token })).status, 404);

    // Unverified experts' posts are hidden.
    const se = { professionId: "software_development" };
    await Expert.updateMany(se, { verificationStatus: "Suspended" });
    assert.equal((await h.get(`${J}/updates`, { token: s.token })).data.data.updates.length, 0);
    await Expert.updateMany(se, { verificationStatus: "Verified" });
  });

  test("A new expert post in a linked profession reaches the student", async () => {
    const s = await student({ lock: "software_engineer" });
    const expertUser = await h.createUser("industry_expert");
    await h.model("IndustryExpert").create({
      userId: expertUser.user._id, fullName: "New Expert", email: `new${Date.now()}@test.local`, phone: "9999999999", city: "Pune", state: "MH",
      jobTitle: "Engineer", company: "Co", professionId: "software_development", industry: "Software Development", primaryExpertise: "Web",
      yearsOfExperience: 5, bio: "Bio", verificationStatus: "Verified",
    });
    const post = await h.post("/api/experts/dashboard/posts", { title: "Fresh hiring insight", description: "Companies value projects.", category: "Hiring Insights" }, { token: expertUser.token });
    assert.equal(post.status, 201, JSON.stringify(post.data));
    const r = await h.get(`${J}/updates`, { token: s.token });
    assert.equal(r.data.data.updates[0].title, "Fresh hiring insight");
    assert.equal(r.data.data.updates[0].author.name, "New Expert");
  });
});
