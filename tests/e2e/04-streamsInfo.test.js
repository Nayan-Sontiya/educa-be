// User Story 4: Streams Info — stream advice, routes, exams and "My path" for the locked career.
const { test, before, after, describe } = require("node:test");
const assert = require("node:assert/strict");
const h = require("../helpers/harness");
const { STREAM_IDS } = require("../../utils/streams");

const S = "/api/streams-info";
const A = "/api/admin/career-content";

async function lockCareer(s, careerId) {
  await h.post(`/api/career-fit/${careerId}/read`, {}, { token: s.token });
  const r = await h.post("/api/career-fit/lock", { careerId }, { token: s.token });
  assert.equal(r.status, 200, JSON.stringify(r.data));
}
async function student({ lock, classLevel, stream } = {}) {
  const s = await h.createUser("student", { name: "Riya Sharma" });
  await h.post("/api/student-dashboard/onboarding", { interests: ["technology"] }, { token: s.token });
  if (lock) await lockCareer(s, lock);
  if (classLevel) assert.equal((await h.put(`${S}/profile`, { classLevel, stream }, { token: s.token })).status, 200);
  return s;
}
const info = async (s) => (await h.get(S, { token: s.token })).data.data;

describe("Streams Info", () => {
  before(() => h.start({ seeds: ["seedCareerCatalog.js", "seedCareerPaths.js"] }));
  after(h.stop);

  test("Without a locked career the student is asked to lock one", async () => {
    const s = await student();
    const d = await info(s);
    assert.equal(d.hasLockedCareer, false);
    assert.match(d.message, /Lock a career/);
    assert.equal((await h.put(`${S}/my-route`, { routeId: "btech" }, { token: s.token })).status, 400);
  });

  test("Every active career has complete content", async () => {
    const careers = await h.model("CareerCatalog").find({ isActive: true }).lean();
    assert.equal(careers.length, 20);
    for (const c of careers) {
      const p = await h.model("AcademicPathwayCatalog").findOne({ careerId: c.careerId }).lean();
      assert.ok(p, `${c.careerId} has no path`);
      assert.equal(p.streams.length, STREAM_IDS.length, c.careerId);
      assert.ok(p.streams.some((x) => x.fit === "best"), c.careerId);
      assert.equal(p.routes.filter((r) => r.isPopular).length, 1, c.careerId);
      assert.ok(p.routes.length >= 3 && p.jobRoles.length >= 3 && p.keySubjects.length >= 3, c.careerId);
      for (const phase of ["early", "class_10", "senior", "after_12"]) assert.equal(p.nextSteps[phase].length, 3, `${c.careerId} ${phase}`);
    }
  });

  test("First visit asks for class; stream is required from Class 11", async () => {
    const s = await student({ lock: "software_engineer" });
    const d = await info(s);
    assert.equal(d.needsProfile, true);
    assert.equal(d.options.classLevels.length, 6);
    assert.equal(d.options.streams.length, 7);
    assert.equal(d.verdict, null);
    assert.match(d.guideMessage, /Riya.*class/);

    const put = (body) => h.put(`${S}/profile`, body, { token: s.token });
    assert.equal((await put({ classLevel: "class_99" })).status, 400);
    assert.match((await put({ classLevel: "class_12" })).data.message, /stream/);
    assert.equal((await put({ classLevel: "class_12", stream: "magic" })).status, 400);

    const ok = await put({ classLevel: "class_12", stream: "commerce" });
    assert.equal(ok.data.data.needsProfile, false);
    assert.equal(ok.data.data.student.streamLabel, "Commerce without Maths");
    const saved = () => h.model("StudentAcademicProfile").findOne({ userId: s.user._id }).lean();
    assert.equal((await saved()).currentAcademicLevel, "Class 12 Commerce");

    // Going back to Class 10 clears the stream.
    await put({ classLevel: "class_10", stream: "commerce" });
    assert.equal((await saved()).stream, undefined);
    assert.equal((await saved()).currentAcademicLevel, "Class 10");
  });

  test("Class 10 student sees the best stream and every route open", async () => {
    const d = await info(await student({ lock: "doctor", classLevel: "class_10" }));
    assert.match(d.verdict.title, /Science \(PCB\)/);
    assert.equal(d.streams[0].streamId, "pcb");
    assert.ok(d.routes.every((r) => r.status === "open"));
    assert.equal(d.routes[0].isPopular, true);
    assert.match(d.nextSteps[0], /PCB/);
  });

  test("Class 11+ students get a verdict and route status from their stream", async () => {
    const pcm = await info(await student({ lock: "software_engineer", classLevel: "class_12", stream: "pcm" }));
    assert.equal(pcm.verdict.fit, "best");
    assert.equal(pcm.routes.find((r) => r.routeId === "btech").status, "open");
    assert.match(pcm.routes.find((r) => r.routeId === "diploma").note, /after Class 10/);

    const arts = await info(await student({ lock: "software_engineer", classLevel: "class_12", stream: "arts" }));
    assert.equal(arts.verdict.fit, "possible");
    assert.equal(arts.routes[0].routeId, "bca_mca");
    assert.match(arts.routes.find((r) => r.routeId === "btech").note, /Usually needs Science \(PCM\)/);

    const closed = await info(await student({ lock: "doctor", classLevel: "class_12", stream: "arts" }));
    assert.equal(closed.verdict.fit, "difficult");
    assert.match(closed.verdict.title, /another stream/);

    // PCMB counts as both PCM and PCB.
    assert.equal((await info(await student({ lock: "doctor", classLevel: "class_11", stream: "pcmb" }))).verdict.fit, "best");

    // Commerce with Maths highlights only its own row.
    const cm = await info(await student({ lock: "data_scientist", classLevel: "class_11", stream: "commerce_maths" }));
    assert.deepEqual(cm.streams.filter((x) => x.isMine).map((x) => x.streamId), ["commerce_maths"]);
    assert.equal(cm.verdict.fit, "best");
  });

  test("My path can be chosen, is kept per career, and can be cleared", async () => {
    const s = await student({ lock: "software_engineer", classLevel: "class_10" });
    const set = (routeId) => h.put(`${S}/my-route`, { routeId }, { token: s.token });
    assert.equal((await set("nope")).status, 404);
    const r = await set("bca_mca");
    assert.equal(r.data.data.myRouteId, "bca_mca");
    assert.match(r.data.data.guideMessage, /BCA, then MCA/);

    await lockCareer(s, "lawyer");
    assert.equal((await info(s)).myRouteId, null);
    await set("five_year");
    await lockCareer(s, "software_engineer");
    assert.equal((await info(s)).myRouteId, "bca_mca");
    assert.equal((await set(null)).data.data.myRouteId, null);
  });

  test("Super admin edits Streams & Path; bad data is rejected; students see the change", async () => {
    const admin = await h.createUser("admin");
    const s = await student({ lock: "teacher", classLevel: "class_10" });
    await h.put(`${S}/my-route`, { routeId: "deled" }, { token: s.token });

    const url = `${A}/careers/teacher`;
    const got = (await h.get(url, { token: admin.token })).data.data;
    assert.equal(got.path.careerId, "teacher");
    assert.equal(got.streamOptions.length, 6);
    const base = got.path;
    const put = (body, token = admin.token) => h.put(`${url}/path`, body, { token });

    assert.equal((await put(base, s.token)).status, 403);
    assert.equal((await put({ ...base, streams: [] })).status, 400);
    assert.equal((await put({ ...base, routes: [] })).status, 400);
    assert.equal((await put({ ...base, streams: [...base.streams, base.streams[0]] })).status, 400);
    assert.match((await put({ ...base, exams: [{ name: "X", purpose: "Y", website: "javascript:alert(1)" }] })).data.message, /http/);
    assert.equal((await h.put(`${A}/careers/nobody/path`, base, { token: admin.token })).status, 404);

    const saved = await put({
      ...base,
      exams: [...base.exams, { name: "New Teacher Exam", purpose: "Entry to new courses", website: "https://example.org" }],
      routes: [
        ...base.routes.filter((r) => r.routeId !== "deled"),
        { title: "Teach abroad", openTo: ["arts"], steps: [{ title: "Degree" }], examIds: ["new_teacher_exam", "unknown"] },
      ],
    });
    assert.equal(saved.status, 200, JSON.stringify(saved.data));
    const route = saved.data.data.routes.at(-1);
    assert.equal(route.routeId, "teach_abroad");
    assert.deepEqual(route.examIds, ["new_teacher_exam"]);

    const d = await info(s);
    assert.ok(d.routes.some((r) => r.title === "Teach abroad"));
    assert.equal(d.myRouteId, null, "a deleted route is no longer My path");
  });

  test("Only students can use Streams Info, and a career without content is handled", async () => {
    const admin = await h.createUser("admin");
    assert.equal((await h.get(S)).status, 401);
    assert.equal((await h.get(S, { token: admin.token })).status, 403);
    await h.model("AcademicPathwayCatalog").deleteOne({ careerId: "journalist" });
    const d = await info(await student({ lock: "journalist" }));
    assert.equal(d.hasContent, false);
    assert.match(d.message, /being prepared/);
  });
});
