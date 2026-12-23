// User Story 5: Explore Colleges — colleges suggested for the locked career (linked by course),
// search across all verified colleges (name, location, course) and college details.
const { test, before, after, describe } = require("node:test");
const assert = require("node:assert/strict");
const h = require("../helpers/harness");
const { COURSE_IDS } = require("../../utils/courses");

const C = "/api/explore-colleges";
const S = "/api/streams-info";
const A = "/api/admin/career-content";

async function student({ lock, classLevel, stream } = {}) {
  const s = await h.createUser("student", { name: "Riya Sharma" });
  await h.post("/api/student-dashboard/onboarding", { interests: ["technology"] }, { token: s.token });
  if (lock) {
    await h.post(`/api/career-fit/${lock}/read`, {}, { token: s.token });
    const r = await h.post("/api/career-fit/lock", { careerId: lock }, { token: s.token });
    assert.equal(r.status, 200, JSON.stringify(r.data));
  }
  if (classLevel) assert.equal((await h.put(`${S}/profile`, { classLevel, stream }, { token: s.token })).status, 200);
  return s;
}
const get = async (s, p) => {
  const r = await h.get(`${C}${p}`, { token: s.token });
  assert.equal(r.status, 200, JSON.stringify(r.data));
  return r.data.data;
};

describe("Explore Colleges", () => {
  before(() => h.start({ seeds: ["seedCareerCatalog.js", "seedCareerPaths.js", "seedDemoColleges.js"] }));
  after(h.stop);

  test("Every career route links to known courses, and every linked course has demo colleges", async () => {
    const paths = await h.model("AcademicPathwayCatalog").find().lean();
    assert.equal(paths.length, 20);
    const linked = new Set();
    for (const p of paths) {
      assert.ok(p.routes.some((r) => r.courseIds.length), `${p.careerId} has no courses`);
      for (const r of p.routes) for (const id of r.courseIds) {
        assert.ok(COURSE_IDS.includes(id), id);
        linked.add(id);
      }
    }
    const colleges = await h.model("College").find({ verificationStatus: "Verified" }).lean();
    assert.ok(colleges.length >= 25);
    const offered = new Set(colleges.flatMap((c) => c.courses.map((x) => x.courseId)));
    for (const id of linked) assert.ok(offered.has(id), `no demo college offers ${id}`);
    for (const c of colleges) {
      assert.equal(c.isDemo, true);
      for (const f of ["name", "about"]) assert.doesNotMatch(c[f], /demo|sample|made up/i, `${c.name}.${f}`);
      assert.ok(c.media.galleryPhotos.length >= 3, c.name);
    }
  });

  test("Without a locked career the student is asked to lock one, but can still search", async () => {
    const s = await student();
    const d = await get(s, "/suggested");
    assert.equal(d.hasLockedCareer, false);
    assert.match(d.message, /Lock a career/);
    const all = await get(s, "/search");
    assert.ok(all.total >= 25);
    assert.ok(all.colleges.every((c) => c.matchedCourses.length === 0));
  });

  test("Suggested colleges offer the career's courses; My path courses come first", async () => {
    const s = await student({ lock: "doctor" });
    let d = await get(s, "/suggested");
    assert.equal(d.career.careerId, "doctor");
    assert.ok(d.courses.some((c) => c.id === "mbbs"));
    assert.ok(d.colleges.length >= 3);
    for (const c of d.colleges) {
      assert.ok(c.matchedCourses.length > 0, c.name);
      assert.match(c.reason, /^(Offers|Your path:) /);
    }
    assert.ok(d.colleges[0].matchedCourses.some((m) => m.id === "mbbs"), "the popular route (MBBS) ranks first");
    assert.ok(!d.colleges.some((c) => /Western School of Business/.test(c.name)));

    assert.equal((await h.put(`${S}/my-route`, { routeId: "allied" }, { token: s.token })).status, 200);
    d = await get(s, "/suggested");
    assert.equal(d.myRoute.routeId, "allied");
    assert.ok(d.colleges[0].matchedCourses.some((m) => m.forMyPath && ["bsc_nursing", "bpt"].includes(m.id)));
    assert.match(d.colleges[0].reason, /^Your path: /);
  });

  test("Routes outside the student's stream rank after the ones open to them", async () => {
    const s = await student({ lock: "software_engineer", classLevel: "class_12", stream: "commerce" });
    const d = await get(s, "/suggested");
    const first = d.colleges[0].matchedCourses.map((m) => m.id);
    assert.ok(first.some((id) => ["bca", "mca", "bsc_cs"].includes(id)), `got ${first}`);
    assert.ok(!first.every((id) => id.startsWith("btech")));
  });

  test("Search covers all verified colleges by name, location and course", async () => {
    const s = await student({ lock: "lawyer" });
    const byName = await get(s, "/search?q=sahyadri");
    assert.equal(byName.total, 1);
    assert.equal(byName.colleges[0].city, "Pune");
    assert.equal(byName.colleges[0].matchedCourses.length, 0, "not a law college");

    const byCity = await get(s, "/search?q=pune");
    assert.ok(byCity.colleges.every((c) => c.city === "Pune"));

    const state = await get(s, "/search?state=uttar%20pradesh");
    assert.ok(state.total >= 3 && state.colleges.every((c) => c.state === "Uttar Pradesh"));
    const city = await get(s, "/search?state=Uttar%20Pradesh&city=Noida");
    assert.equal(city.total, 1);
    assert.ok(city.colleges[0].matchedCourses.some((m) => m.id === "llb"), "law college matches the locked career");

    const course = await get(s, "/search?courseId=mbbs");
    assert.ok(course.total >= 1);
    const combined = await get(s, "/search?courseId=bca&state=Karnataka");
    assert.ok(combined.colleges.length >= 1 && combined.colleges.every((c) => c.state === "Karnataka"));

    assert.equal((await get(s, "/search?q=(.*")).total, 0, "regex characters are treated as text");
    assert.equal((await h.get(`${C}/search?courseId=nope`, { token: s.token })).status, 400);

    const f = await get(s, "/filters");
    assert.ok(f.states.some((x) => x.state === "Maharashtra" && x.cities.includes("Pune") && x.cities.includes("Mumbai")));
    assert.ok(f.courses.some((x) => x.id === "btech_cse" && x.count >= 4));
    assert.ok(!f.states.some((x) => x.cities.includes("Surat")), "pending college's city is not listed");
  });

  test("Only verified colleges are shown anywhere", async () => {
    const s = await student({ lock: "software_engineer" });
    const pending = await h.model("College").findOne({ verificationStatus: "Pending" }).lean();
    assert.ok(pending);
    assert.equal((await get(s, "/search?q=tapti")).total, 0);
    assert.ok(!(await get(s, "/suggested")).colleges.some((c) => String(c._id) === String(pending._id)));
    assert.equal((await h.get(`${C}/${pending._id}`, { token: s.token })).status, 404);
    assert.equal((await h.get(`${C}/not-an-id`, { token: s.token })).status, 404);
  });

  test("College details show photos, courses (matches first), fees, campus, placements and posts", async () => {
    const s = await student({ lock: "software_engineer" });
    const college = await h.model("College").findOne({ name: /Deccan University/ }).lean();
    await h.model("CollegePost").create({ collegeId: college._id, title: "Admissions open", description: "Apply by June.", category: "General Announcement", status: "published" });
    await h.model("CollegePost").create({ collegeId: college._id, title: "Draft", description: "Hidden", category: "General Announcement", status: "draft" });

    const d = await get(s, `/${college._id}`);
    const c = d.college;
    assert.equal(d.career.careerId, "software_engineer");
    assert.ok(c.photos.length >= 4);
    assert.ok(c.courses[0].matchesCareer);
    assert.ok(d.matchCount >= 3);
    const firstOther = c.courses.findIndex((x) => !x.matchesCareer);
    assert.ok(firstOther > 0 && c.courses.slice(firstOther).every((x) => !x.matchesCareer), "matching courses are listed first");
    assert.ok(c.courses.every((x) => x.feePerYear && x.duration && x.eligibility));
    assert.ok(c.campus.facilities.length && c.placements.topRecruiters.length && c.fees.scholarshipInfo);
    assert.equal(c.createdBy, undefined);
    assert.equal(d.postsCount, 1, "drafts are not counted");
    const posts = await get(s, `/${college._id}/posts`);
    assert.deepEqual(posts.posts.map((p) => p.title), ["Admissions open"]);
  });

  test("Super admin links courses to a route; suggestions follow; bad courses are rejected", async () => {
    const admin = await h.createUser("admin");
    const s = await student({ lock: "journalist" });
    const url = `${A}/careers/journalist`;
    const got = (await h.get(url, { token: admin.token })).data.data;
    assert.ok(got.courseOptions.length >= 40);
    const base = got.path;

    const bad = await h.put(`${url}/path`, { ...base, routes: base.routes.map((r, i) => (i ? r : { ...r, courseIds: ["xyz"] })) }, { token: admin.token });
    assert.equal(bad.status, 400);
    assert.match(bad.data.message, /unknown course/);

    const routes = base.routes.map((r) => ({ ...r, courseIds: r.routeId === "bjmc" ? ["bjmc", "llb"] : [] }));
    assert.equal((await h.put(`${url}/path`, { ...base, routes }, { token: admin.token })).status, 200);
    const d = await get(s, "/suggested");
    assert.deepEqual(d.courses.map((c) => c.id).sort(), ["bjmc", "llb"]);
    assert.ok(d.colleges.some((c) => /Law/.test(c.name)));

    await h.put(`${url}/path`, { ...base, routes: base.routes.map((r) => ({ ...r, courseIds: [] })) }, { token: admin.token });
    const none = await get(s, "/suggested");
    assert.equal(none.colleges.length, 0);
    assert.match(none.message, /haven't linked courses/);
  });

  test("Only students can use Explore Colleges", async () => {
    const admin = await h.createUser("admin");
    assert.equal((await h.get(`${C}/suggested`)).status, 401);
    assert.equal((await h.get(`${C}/search`, { token: admin.token })).status, 403);
  });
});
