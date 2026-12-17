// User Story 2: Super admin manages career content — interests, professions, careers
// (reading info, Explore Careers questions, links) and Career Journey items.
const { test, before, after, describe } = require("node:test");
const assert = require("node:assert/strict");
const h = require("../helpers/harness");

const BASE = "/api/admin/career-content";
let admin;

const q = (questionText, correctAnswerIndex = 0) => ({ questionText, options: ["A", "B", "C"], correctAnswerIndex, explanation: "Because." });

async function student(interests) {
  const s = await h.createUser("student", { academicLevel: "Class 10" });
  if (interests) {
    const r = await h.post("/api/student-dashboard/onboarding", { interests }, { token: s.token });
    assert.equal(r.status, 200, JSON.stringify(r.data));
  }
  return s;
}

const newCareer = (over = {}) => ({
  title: "Game Developer",
  category: "technology",
  shortDescription: "Build video games.",
  overview: "Game developers design and program games.",
  careerGrowth: "Junior → Senior → Lead",
  futureDemand: "Growing",
  workEnvironment: "Studios and remote",
  interestTags: ["technology"],
  ...over,
});

describe("Super admin career content", () => {
  before(async () => {
    await h.start({ seeds: ["seedCareerCatalog.js", "seedCareerJourneyMissions.js"] });
    admin = await h.createUser("admin");
  });
  after(h.stop);

  test("Only super admin can manage content", async () => {
    const s = await student();
    assert.equal((await h.get(`${BASE}/interests`, { token: s.token })).status, 403);
    assert.equal((await h.get(`${BASE}/careers`)).status, 401);
  });

  test("Seeded starter content is listed with usage counts", async () => {
    const i = await h.get(`${BASE}/interests`, { token: admin.token });
    assert.equal(i.status, 200);
    assert.equal(i.data.data.length, 12);
    assert.ok(i.data.data.find((x) => x.interestId === "technology").careerCount >= 1);

    const p = await h.get(`${BASE}/professions`, { token: admin.token });
    assert.ok(p.data.data.length >= 15);
    assert.ok(p.data.data.find((x) => x.professionId === "software_development").careerCount >= 1);

    const c = await h.get(`${BASE}/careers`, { token: admin.token });
    assert.equal(c.data.data.length, 20);
    const se = c.data.data.find((x) => x.careerId === "software_engineer");
    assert.equal(se.exploreQuestionCount, 3);
    assert.equal(se.journeyItemCount, 6);
    assert.deepEqual(se.professionIds, ["software_development"]);
  });

  test("Interests: add, edit and deactivate; students only choose active ones but keep existing", async () => {
    const add = await h.post(`${BASE}/interests`, { label: "Gaming & Esports", icon: "gamepad-variant-outline", description: "Games and esports" }, { token: admin.token });
    assert.equal(add.status, 201, JSON.stringify(add.data));
    assert.equal(add.data.data.interestId, "gaming_and_esports");
    assert.equal((await h.post(`${BASE}/interests`, { label: "Gaming & Esports" }, { token: admin.token })).status, 409);
    assert.equal((await h.post(`${BASE}/interests`, { label: "  " }, { token: admin.token })).status, 400);

    const s = await student();
    let opts = (await h.get("/api/student-dashboard/onboarding/interests", { token: s.token })).data.data;
    assert.ok(opts.some((o) => o.id === "gaming_and_esports"), "new interest is offered to students");

    const holder = await student(["gaming_and_esports", "technology"]);

    const edit = await h.put(`${BASE}/interests/gaming_and_esports`, { label: "Gaming", interestId: "changed" }, { token: admin.token });
    assert.equal(edit.status, 200);
    assert.equal(edit.data.data.label, "Gaming");
    assert.equal(edit.data.data.interestId, "gaming_and_esports", "id never changes");

    await h.put(`${BASE}/interests/gaming_and_esports`, { isActive: false }, { token: admin.token });
    opts = (await h.get("/api/student-dashboard/onboarding/interests", { token: s.token })).data.data;
    assert.ok(!opts.some((o) => o.id === "gaming_and_esports"), "inactive interest is hidden");
    assert.equal((await h.post("/api/student-dashboard/onboarding", { interests: ["gaming_and_esports"] }, { token: s.token })).status, 400);

    const d = await h.get("/api/career-fit/dashboard", { token: holder.token });
    assert.equal(d.status, 200);
    assert.ok(d.data.data.interests.some((i) => i.id === "gaming_and_esports" && i.label === "Gaming"), "existing student keeps the interest");
  });

  test("Professions: add, edit, deactivate; public list shows active only", async () => {
    const add = await h.post(`${BASE}/professions`, { name: "Game Development", description: "Making games" }, { token: admin.token });
    assert.equal(add.status, 201);
    assert.equal(add.data.data.professionId, "game_development");

    let pub = await h.get("/api/professions");
    assert.equal(pub.status, 200);
    assert.ok(pub.data.data.some((p) => p.id === "game_development"));

    await h.put(`${BASE}/professions/game_development`, { isActive: false }, { token: admin.token });
    pub = await h.get("/api/professions");
    assert.ok(!pub.data.data.some((p) => p.id === "game_development"));
    await h.put(`${BASE}/professions/game_development`, { isActive: true }, { token: admin.token });
  });

  test("Careers: create with links, edit reading info, deactivate — students see the changes", async () => {
    assert.equal((await h.post(`${BASE}/careers`, newCareer({ interestTags: [] }), { token: admin.token })).status, 400, "needs an interest");
    assert.equal((await h.post(`${BASE}/careers`, newCareer({ interestTags: ["nope"] }), { token: admin.token })).status, 400, "unknown interest");
    assert.equal((await h.post(`${BASE}/careers`, newCareer({ professionIds: ["nope"] }), { token: admin.token })).status, 400, "unknown profession");
    assert.equal((await h.post(`${BASE}/careers`, newCareer({ overview: "" }), { token: admin.token })).status, 400, "reading info required");

    const add = await h.post(`${BASE}/careers`, newCareer({ professionIds: ["game_development"], requiredSkills: ["C#", "Unity", ""] }), { token: admin.token });
    assert.equal(add.status, 201, JSON.stringify(add.data));
    assert.equal(add.data.data.careerId, "game_developer");
    assert.deepEqual(add.data.data.requiredSkills, ["C#", "Unity"]);
    assert.equal((await h.post(`${BASE}/careers`, newCareer(), { token: admin.token })).status, 409);

    const s = await student(["technology"]);
    let d = (await h.get("/api/career-fit/dashboard", { token: s.token })).data.data;
    assert.ok(d.suggested.some((c) => c.careerId === "game_developer"), "new career is suggested for its interest");

    const upd = await h.put(`${BASE}/careers/game_developer`, { overview: "Updated overview.", dailyResponsibilities: ["Prototype levels"] }, { token: admin.token });
    assert.equal(upd.status, 200);
    const card = await h.get("/api/career-fit/detail/game_developer", { token: s.token });
    assert.equal(card.status, 200, JSON.stringify(card.data));
    const info = card.data.data.career || card.data.data;
    assert.equal(info.overview, "Updated overview.");

    await h.put(`${BASE}/careers/game_developer`, { isActive: false }, { token: admin.token });
    d = (await h.get("/api/career-fit/dashboard", { token: s.token })).data.data;
    assert.ok(![...d.suggested, ...d.others].some((c) => c.careerId === "game_developer"), "inactive career hidden from students");
    const full = await h.get(`${BASE}/careers/game_developer`, { token: admin.token });
    assert.equal(full.data.data.career.isActive, false);
    await h.put(`${BASE}/careers/game_developer`, { isActive: true }, { token: admin.token });
  });

  test("Explore Careers questions: validated, saved, and used in the student's knowledge check", async () => {
    const url = `${BASE}/careers/game_developer/explore-questions`;
    assert.equal((await h.put(url, { questions: [{ questionText: "Q?", options: ["A"], correctAnswerIndex: 0 }] }, { token: admin.token })).status, 400);
    assert.equal((await h.put(url, { questions: [q("Q?", 5)] }, { token: admin.token })).status, 400);
    assert.equal((await h.put(url, { questions: [{ ...q("Q?"), questionText: "" }] }, { token: admin.token })).status, 400);

    const ok = await h.put(url, { title: "Game dev check", questions: [q("Which engine is popular?", 1), q("What is a sprite?", 2)] }, { token: admin.token });
    assert.equal(ok.status, 200, JSON.stringify(ok.data));
    assert.deepEqual(ok.data.data.questions.map((x) => x.questionIndex), [0, 1]);

    const s = await student(["technology"]);
    const card = await h.get("/api/career-fit/detail/game_developer", { token: s.token });
    const kc = (card.data.data.career || card.data.data).knowledgeCheck;
    assert.equal(kc.questions.length, 2);
    assert.ok(!JSON.stringify(kc).includes("correctAnswerIndex"), "answers are not sent to students");

    const sub = await h.post("/api/career-fit/preview/complete", { careerId: "game_developer", answers: [{ selectedOption: 1 }, { selectedOption: 2 }] }, { token: s.token });
    assert.equal(sub.status, 200, JSON.stringify(sub.data));
    assert.equal(sub.data.data.score, 100);
  });

  test("Career Journey items: seeded per stage, and admin can add, edit and delete", async () => {
    const list = await h.get(`${BASE}/careers/software_engineer/journey`, { token: admin.token });
    assert.equal(list.status, 200);
    assert.deepEqual(list.data.data.map((m) => `${m.stage}:${m.type}`), [
      "Foundation:questions", "Foundation:task", "Explorer:questions", "Explorer:task", "Builder:questions", "Builder:project",
    ]);
    assert.ok(list.data.data.every((m) => m.createdBy.kind === "platform"));

    const url = `${BASE}/careers/game_developer/journey`;
    assert.equal((await h.post(url, { type: "questions", stage: "Foundation", missionName: "Basics", objective: "Check basics", questions: [] }, { token: admin.token })).status, 400, "quiz needs questions");
    assert.equal((await h.post(url, { type: "project", stage: "Builder", missionName: "Build", objective: "Build a game" }, { token: admin.token })).status, 400, "project needs a deliverable");
    assert.equal((await h.post(url, { type: "video", stage: "Foundation", missionName: "X", objective: "Y" }, { token: admin.token })).status, 400);

    const quiz = await h.post(url, { type: "questions", stage: "Foundation", missionName: "Game basics", objective: "Check basics", questions: [q("What is FPS?")] }, { token: admin.token });
    assert.equal(quiz.status, 201, JSON.stringify(quiz.data));
    assert.equal(quiz.data.data.order, 1);
    const task = await h.post(url, { type: "task", stage: "Foundation", missionName: "Play and review", objective: "Review a game", instructions: ["Play", "Write", ""] }, { token: admin.token });
    assert.deepEqual(task.data.data.instructions, ["Play", "Write"]);
    const project = await h.post(url, { type: "project", stage: "Builder", missionName: "Make a game", objective: "Build a small game", projectArtifact: { title: "A playable game", description: "Share a link" } }, { token: admin.token });
    assert.equal(project.status, 201);

    const id = task.data.data.missionId;
    const upd = await h.put(`${BASE}/journey/${id}`, { missionName: "Play and review a game", points: 25, order: 2 }, { token: admin.token });
    assert.equal(upd.status, 200);
    assert.equal(upd.data.data.points, 25);
    assert.equal((await h.put(`${BASE}/journey/${id}`, { type: "questions" }, { token: admin.token })).status, 400, "switching to quiz needs questions");

    assert.equal((await h.del(`${BASE}/journey/${id}`, { token: admin.token })).status, 200);
    assert.equal((await h.del(`${BASE}/journey/${id}`, { token: admin.token })).status, 404);
    const after = await h.get(`${BASE}/careers/game_developer`, { token: admin.token });
    assert.equal(after.data.data.journeyItems.length, 2);
  });

  test("Experts pick a profession at registration; admin can set it later", async () => {
    const body = {
      fullName: "Neha Rao", email: `neha${Date.now()}@test.local`, phone: "9876543210", password: "Expert@123", confirmPassword: "Expert@123",
      city: "Pune", state: "Maharashtra", jobTitle: "Game Designer", company: "PlayCo", primaryExpertise: "Level design",
      yearsOfExperience: 6, bio: "I design games.", acceptTerms: true,
    };
    assert.equal((await h.post("/api/experts/register", { ...body, professionId: "nope" })).status, 400);
    const r = await h.post("/api/experts/register", { ...body, professionId: "game_development" });
    assert.equal(r.status, 201, JSON.stringify(r.data));
    const Expert = h.model("IndustryExpert");
    const e = await Expert.findOne({ email: body.email }).lean();
    assert.equal(e.professionId, "game_development");
    assert.equal(e.industry, "Game Development");

    const set = await h.put(`/api/experts/admin/${e._id}/profession`, { professionId: "software_development" }, { token: admin.token });
    assert.equal(set.status, 200);
    assert.equal(set.data.data.industry, "Software Development");
    assert.equal((await h.put(`/api/experts/admin/${e._id}/profession`, { professionId: "nope" }, { token: admin.token })).status, 400);

    const p = await h.get(`${BASE}/professions`, { token: admin.token });
    assert.equal(p.data.data.find((x) => x.professionId === "software_development").expertCount, 1);
  });
});
