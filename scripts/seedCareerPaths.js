// scripts/seedCareerPaths.js
// Seeds Streams Info (which stream, routes, exams, future options) for every career.
// By default only missing careers are added, so super-admin edits are kept; `--overwrite` resets them.
// Demo pathways in the old format (before Streams Info) are removed. Routes of kept careers that have
// no course links yet get them from data/routeCourses.js.
const path = require("path");
require("dotenv").config({ path: path.join(__dirname, "..", ".env"), override: true });
const connectDB = require("../config/db");
const AcademicPathwayCatalog = require("../models/AcademicPathwayCatalog");
const CareerCatalog = require("../models/CareerCatalog");
const EXAMS = require("./data/pathExams");
const { STREAM_IDS } = require("../utils/streams");
const { COURSE_IDS } = require("../utils/courses");
const CONTENT = { ...require("./data/careerPaths1"), ...require("./data/careerPaths2") };
const ROUTE_COURSES = require("./data/routeCourses");

const OVERWRITE = process.argv.includes("--overwrite");
const pairs = (list) => list.map(([title, detail]) => ({ title, detail }));

function buildPath(careerId, c) {
  const examIds = [...new Set(c.routes.flatMap((r) => r.exams))];
  for (const id of examIds) if (!EXAMS[id]) throw new Error(`${careerId}: unknown exam "${id}"`);
  for (const id of STREAM_IDS) {
    if (!c.streams[id]) throw new Error(`${careerId}: stream "${id}" is missing`);
    // A stream shown as best or possible must have a route the student can actually take.
    if (c.streams[id][0] !== "difficult" && !c.routes.some((r) => r.openTo.includes(id))) throw new Error(`${careerId}: no route is open to "${id}"`);
  }
  const courses = ROUTE_COURSES[careerId] || {};
  for (const r of c.routes) {
    if (!courses[r.id]) throw new Error(`${careerId}/${r.id}: no courses listed in routeCourses.js`);
    for (const id of courses[r.id]) if (!COURSE_IDS.includes(id)) throw new Error(`${careerId}/${r.id}: unknown course "${id}"`);
  }
  return {
    careerId,
    keySubjects: c.keySubjects,
    streams: STREAM_IDS.map((id) => ({ streamId: id, fit: c.streams[id][0], reason: c.streams[id][1] })),
    routes: c.routes.map((r) => ({
      routeId: r.id,
      title: r.title,
      summary: r.summary,
      duration: r.duration,
      startsAfter: r.after10 ? "class_10" : "class_12",
      openTo: r.openTo,
      isPopular: !!r.popular,
      steps: pairs(r.steps),
      examIds: r.exams,
      courseIds: courses[r.id],
      pros: r.pros,
      challenges: r.challenges,
    })),
    exams: examIds.map((id) => {
      const [name, purpose, eligibility, prepareFrom, website] = EXAMS[id];
      return { examId: id, name, purpose, eligibility, prepareFrom, website };
    }),
    jobRoles: pairs(c.jobRoles),
    higherStudies: c.higherStudies,
    nextSteps: c.next,
  };
}

async function run() {
  const docs = Object.entries(CONTENT).map(([id, c]) => buildPath(id, c));
  await connectDB();

  const known = new Set((await CareerCatalog.find().select("careerId").lean()).map((c) => c.careerId));
  for (const d of docs) if (!known.has(d.careerId)) console.warn(`No career "${d.careerId}" in the catalog (run seedCareerCatalog.js first).`);

  const old = await AcademicPathwayCatalog.collection.deleteMany({ routes: { $exists: false } });
  let added = 0;
  let reset = 0;
  for (const d of docs) {
    const r = await AcademicPathwayCatalog.updateOne({ careerId: d.careerId }, OVERWRITE ? { $set: d } : { $setOnInsert: d }, { upsert: true, runValidators: true });
    if (r.upsertedCount) added++;
    else if (OVERWRITE) reset++;
  }
  // Kept careers: fill in course links on routes that have none yet (added in Explore Colleges).
  let linked = 0;
  if (!OVERWRITE) {
    for (const d of docs) {
      const cur = await AcademicPathwayCatalog.findOne({ careerId: d.careerId });
      if (!cur) continue;
      let changed = false;
      for (const r of cur.routes) {
        const seed = d.routes.find((x) => x.routeId === r.routeId);
        if (seed && !r.courseIds?.length && seed.courseIds.length) {
          r.courseIds = seed.courseIds;
          changed = true;
        }
      }
      if (changed) {
        await cur.save();
        linked++;
      }
    }
  }
  console.log(`Career paths: ${added} added, ${reset} reset, ${docs.length - added - reset} kept, ${old.deletedCount} old-format removed, ${linked} given course links.`);
}

run()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error("Seeding career paths failed:", err.message);
    process.exit(1);
  });
