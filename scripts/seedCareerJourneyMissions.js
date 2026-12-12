// scripts/seedCareerJourneyMissions.js
// Seeds the starter Career Journey items for every career: per stage (Foundation, Explorer, Builder)
// one question set plus a task (Foundation, Explorer) or a project (Builder).
// By default only missing items are added, so super-admin edits are kept;
// `--overwrite` resets the starter items. Old demo missions (se_mission_*) are removed.
const path = require("path");
require("dotenv").config({ path: path.join(__dirname, "..", ".env"), override: true });
const connectDB = require("../config/db");
const CareerJourneyMission = require("../models/CareerJourneyMission");
const CareerCatalog = require("../models/CareerCatalog");
const CONTENT = { ...require("./data/careerJourney1"), ...require("./data/careerJourney2") };

const OVERWRITE = process.argv.includes("--overwrite");
const STAGES = [
  { key: "F", stage: "Foundation", difficulty: "Beginner" },
  { key: "E", stage: "Explorer", difficulty: "Developing" },
  { key: "B", stage: "Builder", difficulty: "Proficient" },
];

/** Small stable hash, used to spread correct answers across option positions. */
function hash(s) {
  let h = 0;
  for (const ch of s) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return h;
}

function question([questionText, options, correct, explanation], i, salt) {
  const target = hash(`${salt}:${i}`) % options.length;
  const shift = (correct - target + options.length) % options.length;
  const rotated = options.map((_, k) => options[(k + shift) % options.length]);
  return { questionIndex: i, questionText, options: rotated, correctAnswerIndex: target, explanation };
}

function buildItems(careerId, careerTitle, content) {
  const items = [];
  let order = 1;
  for (const { key, stage, difficulty } of STAGES) {
    const s = content[key];
    if (!s) continue;
    const [qTitle, qObjective, qs] = s.quiz;
    items.push({
      careerId,
      missionId: `${careerId}_${key.toLowerCase()}_questions`,
      order: order++,
      type: "questions",
      stage,
      difficulty,
      missionName: qTitle,
      objective: qObjective,
      whyItMatters: `Checks what you know about ${careerTitle} at the ${stage} stage.`,
      estimatedMinutes: 10,
      points: 20,
      questions: qs.map((q, i) => question(q, i, `${careerId}_${key}`)),
    });
    const work = s.task || s.project;
    const isProject = !!s.project;
    const [wTitle, wObjective, steps, deliverable] = work;
    items.push({
      careerId,
      missionId: `${careerId}_${key.toLowerCase()}_${isProject ? "project" : "task"}`,
      order: order++,
      type: isProject ? "project" : "task",
      stage,
      difficulty,
      missionName: wTitle,
      objective: wObjective,
      whyItMatters: isProject ? `A real piece of work you can show for ${careerTitle}.` : `Gives you a hands-on feel for ${careerTitle}.`,
      instructions: steps,
      estimatedMinutes: isProject ? 120 : 30,
      points: isProject ? 40 : 15,
      questions: [],
      ...(isProject && {
        projectArtifact: { title: wTitle, description: deliverable, projectType: "Portfolio Project" },
        rewardBadge: { badgeId: `${careerId}_builder`, name: `${careerTitle} Builder`, icon: "medal" },
      }),
    });
  }
  return items;
}

async function seed() {
  await connectDB();
  console.log(`Seeding Career Journey items${OVERWRITE ? " (overwrite)" : ""}...`);
  const removed = await CareerJourneyMission.deleteMany({ missionId: /^se_mission_/ });
  if (removed.deletedCount) console.log(`Removed ${removed.deletedCount} old demo missions.`);

  const careers = await CareerCatalog.find({ careerId: { $in: Object.keys(CONTENT) } }).select("careerId title").lean();
  const titles = Object.fromEntries(careers.map((c) => [c.careerId, c.title]));
  let added = 0;
  for (const [careerId, content] of Object.entries(CONTENT)) {
    if (!titles[careerId]) {
      console.log(`Skipping ${careerId}: career not found (run seedCareerCatalog.js first).`);
      continue;
    }
    for (const item of buildItems(careerId, titles[careerId], content)) {
      const doc = { ...item, createdBy: { kind: "platform" }, isActive: true };
      const r = await CareerJourneyMission.updateOne({ missionId: item.missionId }, OVERWRITE ? { $set: doc } : { $setOnInsert: doc }, { upsert: true, runValidators: true });
      added += r.upsertedCount;
    }
    console.log(`Career ${careerId}: ready`);
  }
  console.log(`Done. ${added} new journey items added.`);
  process.exit(0);
}

if (require.main === module) {
  seed().catch((err) => {
    console.error("Seeding error:", err);
    process.exit(1);
  });
}

module.exports = { buildItems, CONTENT };
