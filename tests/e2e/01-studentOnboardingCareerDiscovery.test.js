// User Story: Student first login — onboarding, interests and career discovery
const { test, before, after, describe } = require("node:test");
const assert = require("node:assert/strict");
const bcrypt = require("bcryptjs");
const h = require("../helpers/harness");

const PW = "Student@123";

async function newStudent(overrides = {}) {
  const email = `stu${Date.now()}_${Math.floor(Math.random() * 1e6)}@test.local`;
  await h.createUser("student", { email, password: await bcrypt.hash(PW, 10), academicLevel: "Class 10", ...overrides });
  const login = await h.post("/api/auth/login", { email, password: PW });
  assert.equal(login.status, 200, JSON.stringify(login.data));
  return { token: login.data.token, user: login.data.user };
}

describe("Student onboarding & career discovery", () => {
  before(() => h.start({ seeds: ["seedCareerCatalog.js"] }));
  after(h.stop);

  test("First login: student is not onboarded; interests are listed", async () => {
    const s = await newStudent();
    assert.equal(s.user.isOnboarded, false);
    const opts = await h.get("/api/student-dashboard/onboarding/interests", { token: s.token });
    assert.equal(opts.status, 200);
    assert.equal(opts.data.minSelection, 1);
    const ids = opts.data.data.map((i) => i.id);
    for (const id of ["technology", "art_design", "entrepreneurship"]) assert.ok(ids.includes(id), id);
  });

  test("Interests are required: no skip, minimum one valid interest", async () => {
    const s = await newStudent();
    const skip = await h.post("/api/student-dashboard/onboarding/skip", {}, { token: s.token });
    assert.equal(skip.status, 400);
    assert.equal(skip.data.message, "Please choose at least one interest to continue.");
    assert.equal((await h.post("/api/student-dashboard/onboarding", { interests: [] }, { token: s.token })).status, 400);
    assert.equal((await h.post("/api/student-dashboard/onboarding", { interests: ["not_real"] }, { token: s.token })).status, 400);

    const me = await h.post("/api/auth/login", { email: s.user.email, password: PW });
    assert.equal(me.data.user.isOnboarded, false, "still not onboarded after invalid attempts");
  });

  test("Saving interests completes onboarding; next login goes straight to dashboard", async () => {
    const s = await newStudent();
    const r = await h.post("/api/student-dashboard/onboarding", { interests: ["technology", "art_design", "technology", "bogus"] }, { token: s.token });
    assert.equal(r.status, 200, JSON.stringify(r.data));
    assert.deepEqual(r.data.data.interests, ["technology", "art_design"]);
    const again = await h.post("/api/auth/login", { email: s.user.email, password: PW });
    assert.equal(again.data.user.isOnboarded, true);
    const onb = await h.get("/api/student-dashboard/onboarding", { token: s.token });
    assert.deepEqual(onb.data.data.interests, ["technology", "art_design"]);
  });

  test("Dashboard suggests careers matching the chosen interests, with a guide message", async () => {
    const s = await newStudent({ name: "Asha Verma" });
    await h.post("/api/student-dashboard/onboarding", { interests: ["healthcare"] }, { token: s.token });
    const d = await h.get("/api/career-fit/dashboard", { token: s.token });
    assert.equal(d.status, 200);
    const ids = d.data.data.suggested.map((c) => c.careerId);
    assert.ok(ids.includes("doctor") && ids.includes("psychologist"), ids.join(","));
    assert.ok(!ids.includes("software_engineer"), "unrelated careers are not suggested");
    assert.ok(d.data.data.others.some((c) => c.careerId === "software_engineer"), "others still explorable");
    assert.match(d.data.data.guideMessage, /Asha/);
    assert.match(d.data.data.suggested[0].matchReason, /Medicine & Healthcare/);
    assert.equal(d.data.data.lockedCareer, null);
    assert.deepEqual(d.data.data.suggested[0].progress, { infoRead: false, quizTaken: false, quizBestScore: null, interestRating: null, tasksDone: 0, totalTasks: 3, canLock: false });
  });

  test("Every interest has at least one suggested career", async () => {
    const s = await newStudent();
    const opts = (await h.get("/api/student-dashboard/onboarding/interests", { token: s.token })).data.data;
    for (const i of opts) {
      await h.post("/api/student-dashboard/onboarding", { interests: [i.id] }, { token: s.token });
      const d = await h.get("/api/career-fit/dashboard", { token: s.token });
      assert.ok(d.data.data.suggested.length >= 1, `no careers for ${i.id}`);
    }
  });

  test("Career card details never include knowledge-check answers", async () => {
    const s = await newStudent();
    const d = await h.get("/api/career-fit/detail/doctor", { token: s.token });
    assert.equal(d.status, 200);
    const qs = d.data.data.career.knowledgeCheck.questions;
    assert.equal(qs.length, 3);
    assert.ok(qs.every((q) => q.correctAnswerIndex === undefined && q.explanation === undefined));
    assert.ok(!JSON.stringify(d.data).includes("correctAnswerIndex"));
    assert.ok(d.data.data.career.overview && d.data.data.career.dailyResponsibilities.length);
    assert.equal((await h.get("/api/career-fit/detail/nope", { token: s.token })).status, 404);
  });

  test("Tasks: read, knowledge check, interest rating — then lock and switch", async () => {
    const s = await newStudent();
    await h.post("/api/student-dashboard/onboarding", { interests: ["technology"] }, { token: s.token });

    const early = await h.post("/api/career-fit/lock", { careerId: "software_engineer" }, { token: s.token });
    assert.equal(early.status, 400);
    assert.equal(early.data.message, "Read about this career or take its knowledge check before locking it.");

    const read = await h.post("/api/career-fit/software_engineer/read", {}, { token: s.token });
    assert.equal(read.data.data.progress.infoRead, true);
    assert.equal(read.data.data.progress.canLock, true);

    assert.equal((await h.post("/api/career-fit/preview/complete", { careerId: "software_engineer", answers: [{ selectedOption: 0 }] }, { token: s.token })).status, 400, "all answers needed");
    const CareerCatalog = h.model("CareerCatalog");
    const qs = (await CareerCatalog.findOne({ careerId: "software_engineer" }).lean()).previewChallenge.questions;
    const quiz = await h.post("/api/career-fit/preview/complete", { careerId: "software_engineer", answers: qs.map((q) => ({ selectedOption: q.correctAnswerIndex })) }, { token: s.token });
    assert.equal(quiz.status, 200);
    assert.equal(quiz.data.data.score, 100);
    assert.ok(quiz.data.data.results.every((r) => r.isCorrect && r.explanation));
    const low = await h.post("/api/career-fit/preview/complete", { careerId: "software_engineer", answers: qs.map((q) => ({ selectedOption: (q.correctAnswerIndex + 1) % q.options.length })) }, { token: s.token });
    assert.equal(low.data.data.score, 0);
    assert.equal(low.data.data.bestScore, 100, "best score kept");

    assert.equal((await h.post("/api/career-fit/software_engineer/rate", { rating: 9 }, { token: s.token })).status, 400);
    const rate = await h.post("/api/career-fit/software_engineer/rate", { rating: 5 }, { token: s.token });
    assert.equal(rate.data.data.progress.tasksDone, 3);
    assert.equal(rate.data.data.interestSignal.level, "Strong");

    const lock = await h.post("/api/career-fit/lock", { careerId: "software_engineer" }, { token: s.token });
    assert.equal(lock.status, 200);
    let d = (await h.get("/api/career-fit/dashboard", { token: s.token })).data.data;
    assert.equal(d.lockedCareer.careerId, "software_engineer");
    assert.ok(d.suggested.find((c) => c.careerId === "software_engineer").isLocked);
    assert.match(d.guideMessage, /locked Software Engineer/);

    await h.post("/api/career-fit/data_scientist/read", {}, { token: s.token });
    const sw = await h.post("/api/career-fit/lock", { careerId: "data_scientist" }, { token: s.token });
    assert.equal(sw.data.data.previousCareerId, "software_engineer");
    d = (await h.get("/api/career-fit/dashboard", { token: s.token })).data.data;
    assert.equal(d.lockedCareer.careerId, "data_scientist");
    assert.equal(d.suggested.filter((c) => c.isLocked).length, 1, "only one locked career");

    await h.post("/api/career-fit/unlock", {}, { token: s.token });
    assert.equal((await h.get("/api/career-fit/dashboard", { token: s.token })).data.data.lockedCareer, null);
  });

  test("Only students can use onboarding and career discovery", async () => {
    const t = await h.createUser("teacher");
    assert.equal((await h.get("/api/career-fit/dashboard", { token: t.token })).status, 403);
    assert.equal((await h.post("/api/student-dashboard/onboarding", { interests: ["technology"] }, { token: t.token })).status, 403);
  });
});
