// controllers/admin/careerContentController.js
// Super admin management of career content: interests, professions, careers (reading info,
// Explore Careers questions, interest/profession links) and Career Journey items.
// Interests, professions and careers are never deleted, only made inactive, because students,
// experts and journeys link to them by id. Journey items can be deleted.
const CareerInterest = require("../../models/CareerInterest");
const Profession = require("../../models/Profession");
const CareerCatalog = require("../../models/CareerCatalog");
const CareerJourneyMission = require("../../models/CareerJourneyMission");
const AcademicPathwayCatalog = require("../../models/AcademicPathwayCatalog");
const StudentCareerProfile = require("../../models/StudentCareerProfile");
const { STREAMS, STREAM_IDS, PHASES } = require("../../utils/streams");
const { COURSES, COURSE_IDS } = require("../../utils/courses");
const StudentDashboardProfile = require("../../models/StudentDashboardProfile");
const IndustryExpert = require("../../models/IndustryExpert");

const JOURNEY_TYPES = ["questions", "task", "project"];
const JOURNEY_STAGES = ["Foundation", "Explorer", "Builder"];
const DIFFICULTIES = ["Beginner", "Developing", "Proficient", "Advanced"];

class BadRequest extends Error {}

const uid = (req) => req.user._id || req.user.id;
const str = (v) => (typeof v === "string" ? v.trim() : v == null ? "" : String(v).trim());
const strList = (v) => (Array.isArray(v) ? v.map(str).filter(Boolean) : []);
const slugify = (v) =>
  str(v)
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "")
    .slice(0, 60);

function fail(res, err, fallback) {
  if (err instanceof BadRequest) return res.status(400).json({ success: false, message: err.message });
  if (err?.code === 11000) return res.status(409).json({ success: false, message: "An item with this id already exists." });
  if (err?.name === "ValidationError") return res.status(400).json({ success: false, message: Object.values(err.errors)[0]?.message || "Invalid data." });
  console.error(fallback, err);
  return res.status(500).json({ success: false, message: fallback });
}

function bool(v, dflt) {
  if (v === undefined) return dflt;
  return v === true || v === "true";
}

/** Validates and re-indexes multiple-choice questions. */
function cleanQuestions(list, { min = 0 } = {}) {
  if (!Array.isArray(list)) list = [];
  if (list.length < min) throw new BadRequest(`Add at least ${min} question${min === 1 ? "" : "s"}.`);
  return list.map((q, i) => {
    const n = i + 1;
    const questionText = str(q?.questionText);
    const options = strList(q?.options);
    const correct = Number(q?.correctAnswerIndex);
    if (!questionText) throw new BadRequest(`Question ${n}: enter the question text.`);
    if (options.length < 2 || options.length > 6) throw new BadRequest(`Question ${n}: give 2 to 6 answer options.`);
    if (!Number.isInteger(correct) || correct < 0 || correct >= options.length) throw new BadRequest(`Question ${n}: choose the correct answer.`);
    return { questionIndex: i, questionText, options, correctAnswerIndex: correct, explanation: str(q?.explanation) };
  });
}

async function assertKnownIds(Model, field, ids, label) {
  if (!ids.length) return;
  const found = await Model.find({ [field]: { $in: ids } }).distinct(field);
  const missing = ids.filter((id) => !found.includes(id));
  if (missing.length) throw new BadRequest(`Unknown ${label}: ${missing.join(", ")}.`);
}

/* ------------------------------------------------------------------ Interests */

/** GET /api/admin/career-content/interests */
exports.listInterests = async (req, res) => {
  try {
    const [docs, careerTags, studentAreas] = await Promise.all([
      CareerInterest.find().sort({ order: 1, label: 1 }).lean(),
      CareerCatalog.aggregate([{ $unwind: "$interestTags" }, { $group: { _id: "$interestTags", n: { $sum: 1 } } }]),
      StudentDashboardProfile.aggregate([{ $unwind: "$curiosityAreas" }, { $group: { _id: "$curiosityAreas", n: { $sum: 1 } } }]),
    ]);
    const careers = Object.fromEntries(careerTags.map((x) => [x._id, x.n]));
    const students = Object.fromEntries(studentAreas.map((x) => [x._id, x.n]));
    res.json({
      success: true,
      data: docs.map((d) => ({ ...d, careerCount: careers[d.interestId] || 0, studentCount: students[d.interestId] || 0 })),
    });
  } catch (err) {
    fail(res, err, "Could not load interests.");
  }
};

function interestFields(body, partial) {
  const out = {};
  if (!partial || body.label !== undefined) {
    out.label = str(body.label);
    if (!out.label) throw new BadRequest("Enter the interest name.");
  }
  if (body.icon !== undefined) out.icon = str(body.icon) || "star-outline";
  if (body.description !== undefined) out.description = str(body.description);
  if (body.order !== undefined) out.order = Number(body.order) || 0;
  if (body.isActive !== undefined) out.isActive = bool(body.isActive, true);
  return out;
}

/** POST /api/admin/career-content/interests */
exports.createInterest = async (req, res) => {
  try {
    const fields = interestFields(req.body || {}, false);
    const interestId = slugify(req.body?.interestId || fields.label);
    if (!interestId) throw new BadRequest("Enter a valid interest id.");
    if (fields.order === undefined) fields.order = await CareerInterest.countDocuments();
    const doc = await CareerInterest.create({ ...fields, interestId });
    res.status(201).json({ success: true, data: doc, message: "Interest added." });
  } catch (err) {
    fail(res, err, "Could not add interest.");
  }
};

/** PUT /api/admin/career-content/interests/:interestId (id itself cannot change) */
exports.updateInterest = async (req, res) => {
  try {
    const doc = await CareerInterest.findOneAndUpdate({ interestId: req.params.interestId }, { $set: interestFields(req.body || {}, true) }, { new: true, runValidators: true });
    if (!doc) return res.status(404).json({ success: false, message: "Interest not found." });
    res.json({ success: true, data: doc, message: "Interest updated." });
  } catch (err) {
    fail(res, err, "Could not update interest.");
  }
};

/* ---------------------------------------------------------------- Professions */

/** GET /api/admin/career-content/professions */
exports.listProfessions = async (req, res) => {
  try {
    const [docs, careerLinks, experts] = await Promise.all([
      Profession.find().sort({ order: 1, name: 1 }).lean(),
      CareerCatalog.aggregate([{ $unwind: "$professionIds" }, { $group: { _id: "$professionIds", n: { $sum: 1 } } }]),
      IndustryExpert.aggregate([{ $match: { professionId: { $nin: [null, ""] } } }, { $group: { _id: "$professionId", n: { $sum: 1 } } }]),
    ]);
    const careers = Object.fromEntries(careerLinks.map((x) => [x._id, x.n]));
    const expertCounts = Object.fromEntries(experts.map((x) => [x._id, x.n]));
    res.json({
      success: true,
      data: docs.map((d) => ({ ...d, careerCount: careers[d.professionId] || 0, expertCount: expertCounts[d.professionId] || 0 })),
    });
  } catch (err) {
    fail(res, err, "Could not load professions.");
  }
};

function professionFields(body, partial) {
  const out = {};
  if (!partial || body.name !== undefined) {
    out.name = str(body.name);
    if (!out.name) throw new BadRequest("Enter the profession name.");
  }
  if (body.description !== undefined) out.description = str(body.description);
  if (body.order !== undefined) out.order = Number(body.order) || 0;
  if (body.isActive !== undefined) out.isActive = bool(body.isActive, true);
  return out;
}

/** POST /api/admin/career-content/professions */
exports.createProfession = async (req, res) => {
  try {
    const fields = professionFields(req.body || {}, false);
    const professionId = slugify(req.body?.professionId || fields.name);
    if (!professionId) throw new BadRequest("Enter a valid profession id.");
    if (fields.order === undefined) fields.order = await Profession.countDocuments();
    const doc = await Profession.create({ ...fields, professionId });
    res.status(201).json({ success: true, data: doc, message: "Profession added." });
  } catch (err) {
    fail(res, err, "Could not add profession.");
  }
};

/** PUT /api/admin/career-content/professions/:professionId */
exports.updateProfession = async (req, res) => {
  try {
    const fields = professionFields(req.body || {}, true);
    const doc = await Profession.findOneAndUpdate({ professionId: req.params.professionId }, { $set: fields }, { new: true, runValidators: true });
    if (!doc) return res.status(404).json({ success: false, message: "Profession not found." });
    // Keep experts' display text in step with the profession name.
    if (fields.name) await IndustryExpert.updateMany({ professionId: doc.professionId }, { $set: { industry: doc.name } });
    res.json({ success: true, data: doc, message: "Profession updated." });
  } catch (err) {
    fail(res, err, "Could not update profession.");
  }
};

/* -------------------------------------------------------------------- Careers */

const CAREER_TEXT = ["title", "category", "shortDescription", "overview", "streamRequirements", "careerGrowth", "futureDemand", "workEnvironment"];
const CAREER_LISTS = ["dailyResponsibilities", "requiredSkills", "recommendedSubjects", "degreeOptions", "industries", "relatedCareerIds"];
const CAREER_REQUIRED = { title: "title", category: "category", shortDescription: "short description", overview: "overview", careerGrowth: "career growth", futureDemand: "future demand", workEnvironment: "work environment" };

async function careerFields(body, partial) {
  const out = {};
  for (const f of CAREER_TEXT) {
    if (partial && body[f] === undefined) continue;
    out[f] = str(body[f]);
    if (CAREER_REQUIRED[f] && !out[f]) throw new BadRequest(`Enter the ${CAREER_REQUIRED[f]}.`);
  }
  for (const f of CAREER_LISTS) if (!partial || body[f] !== undefined) out[f] = strList(body[f]);
  if (out.category) out.category = slugify(out.category);
  if (!partial || body.interestTags !== undefined) {
    out.interestTags = [...new Set(strList(body.interestTags))];
    if (!out.interestTags.length) throw new BadRequest("Link at least one interest, so the career can be suggested to students.");
    await assertKnownIds(CareerInterest, "interestId", out.interestTags, "interest");
  }
  if (!partial || body.professionIds !== undefined) {
    out.professionIds = [...new Set(strList(body.professionIds))];
    await assertKnownIds(Profession, "professionId", out.professionIds, "profession");
  }
  if (body.isActive !== undefined) out.isActive = bool(body.isActive, true);
  return out;
}

/** GET /api/admin/career-content/careers?search=&status=active|inactive */
exports.listCareers = async (req, res) => {
  try {
    const query = {};
    if (req.query.status === "active") query.isActive = true;
    if (req.query.status === "inactive") query.isActive = false;
    const search = str(req.query.search);
    if (search) {
      const re = new RegExp(search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");
      query.$or = [{ title: re }, { careerId: re }, { category: re }];
    }
    const [careers, journeyCounts, lockCounts, paths] = await Promise.all([
      CareerCatalog.find(query).select("careerId title category shortDescription interestTags professionIds isActive previewChallenge.questions updatedAt").sort({ title: 1 }).lean(),
      CareerJourneyMission.aggregate([{ $group: { _id: "$careerId", n: { $sum: 1 } } }]),
      StudentCareerProfile.aggregate([{ $match: { lockedCareerId: { $nin: [null, ""] } } }, { $group: { _id: "$lockedCareerId", n: { $sum: 1 } } }]),
      AcademicPathwayCatalog.aggregate([{ $project: { careerId: 1, n: { $size: { $ifNull: ["$routes", []] } } } }]),
    ]);
    const routeCounts = Object.fromEntries(paths.map((x) => [x.careerId, x.n]));
    const journey = Object.fromEntries(journeyCounts.map((x) => [x._id, x.n]));
    const locks = Object.fromEntries(lockCounts.map((x) => [x._id, x.n]));
    res.json({
      success: true,
      data: careers.map(({ previewChallenge, ...c }) => ({
        ...c,
        exploreQuestionCount: previewChallenge?.questions?.length || 0,
        journeyItemCount: journey[c.careerId] || 0,
        routeCount: routeCounts[c.careerId] || 0,
        lockedStudentCount: locks[c.careerId] || 0,
      })),
    });
  } catch (err) {
    fail(res, err, "Could not load careers.");
  }
};

/** GET /api/admin/career-content/careers/:careerId — full career incl. answers + journey items */
exports.getCareer = async (req, res) => {
  try {
    const career = await CareerCatalog.findOne({ careerId: req.params.careerId }).lean();
    if (!career) return res.status(404).json({ success: false, message: "Career not found." });
    const [journeyItems, path] = await Promise.all([
      CareerJourneyMission.find({ careerId: career.careerId }).sort({ order: 1 }).lean(),
      AcademicPathwayCatalog.findOne({ careerId: career.careerId }).lean(),
    ]);
    res.json({ success: true, data: { career, journeyItems, path, streamOptions: STREAMS.map(({ id, label }) => ({ id, label })), courseOptions: COURSES } });
  } catch (err) {
    fail(res, err, "Could not load career.");
  }
};

/** POST /api/admin/career-content/careers */
exports.createCareer = async (req, res) => {
  try {
    const fields = await careerFields(req.body || {}, false);
    const careerId = slugify(req.body?.careerId || fields.title);
    if (!careerId) throw new BadRequest("Enter a valid career id.");
    const doc = await CareerCatalog.create({ ...fields, careerId, previewChallenge: { title: `${fields.title} knowledge check`, description: "", questions: [] } });
    res.status(201).json({ success: true, data: doc, message: "Career added." });
  } catch (err) {
    fail(res, err, "Could not add career.");
  }
};

/** PUT /api/admin/career-content/careers/:careerId — details, reading info, links, active state */
exports.updateCareer = async (req, res) => {
  try {
    const fields = await careerFields(req.body || {}, true);
    const doc = await CareerCatalog.findOneAndUpdate({ careerId: req.params.careerId }, { $set: fields }, { new: true, runValidators: true });
    if (!doc) return res.status(404).json({ success: false, message: "Career not found." });
    res.json({ success: true, data: doc, message: "Career updated." });
  } catch (err) {
    fail(res, err, "Could not update career.");
  }
};

/** PUT /api/admin/career-content/careers/:careerId/explore-questions { title, description, questions } — replaces the knowledge check */
exports.updateExploreQuestions = async (req, res) => {
  try {
    const body = req.body || {};
    const questions = cleanQuestions(body.questions);
    const set = { "previewChallenge.questions": questions };
    if (body.title !== undefined) set["previewChallenge.title"] = str(body.title);
    if (body.description !== undefined) set["previewChallenge.description"] = str(body.description);
    const doc = await CareerCatalog.findOneAndUpdate({ careerId: req.params.careerId }, { $set: set }, { new: true });
    if (!doc) return res.status(404).json({ success: false, message: "Career not found." });
    res.json({ success: true, data: doc.previewChallenge, message: "Explore Careers questions saved." });
  } catch (err) {
    fail(res, err, "Could not save questions.");
  }
};

/* ------------------------------------------------------------ Streams & Path */

const FITS = ["best", "possible", "difficult"];
const list = (v) => (Array.isArray(v) ? v : []);

/** Keeps existing ids (students save routes by id); new rows get an id from their name. */
function withIds(rows, key, nameOf) {
  const used = new Set(rows.map((r) => str(r?.[key])).filter(Boolean));
  if (used.size !== rows.filter((r) => str(r?.[key])).length) throw new BadRequest("Two rows have the same id. Please reload and try again.");
  return rows.map((r) => {
    let id = str(r?.[key]);
    if (!id) {
      const base = slugify(nameOf(r)) || key;
      id = base;
      for (let n = 2; used.has(id); n++) id = `${base}_${n}`;
      used.add(id);
    }
    return { ...r, [key]: id };
  });
}

function pathFields(body) {
  const streams = list(body.streams).map((s) => {
    if (!STREAM_IDS.includes(s?.streamId)) throw new BadRequest("Unknown stream.");
    const label = STREAMS.find((x) => x.id === s.streamId).label;
    if (!FITS.includes(s.fit)) throw new BadRequest(`${label}: choose how well it fits.`);
    if (!str(s.reason)) throw new BadRequest(`${label}: enter the reason.`);
    return { streamId: s.streamId, fit: s.fit, reason: str(s.reason) };
  });
  if (!streams.length) throw new BadRequest("Add at least one stream.");
  if (new Set(streams.map((s) => s.streamId)).size !== streams.length) throw new BadRequest("Each stream can be added only once.");

  const exams = withIds(list(body.exams), "examId", (e) => e?.name).map((e, i) => {
    const name = str(e.name);
    if (!name) throw new BadRequest(`Exam ${i + 1}: enter the name.`);
    if (!str(e.purpose)) throw new BadRequest(`${name}: enter what it is for.`);
    const website = str(e.website);
    if (website && !/^https?:\/\/\S+\.\S+$/i.test(website)) throw new BadRequest(`${name}: the website must start with http:// or https://.`);
    return { examId: e.examId, name, purpose: str(e.purpose), eligibility: str(e.eligibility), prepareFrom: str(e.prepareFrom), website };
  });
  const examIds = new Set(exams.map((e) => e.examId));

  const steps = (v) => list(v).map((x) => ({ title: str(x?.title), detail: str(x?.detail) })).filter((x) => x.title);
  const routes = withIds(list(body.routes), "routeId", (r) => r?.title).map((r, i) => {
    const title = str(r.title);
    if (!title) throw new BadRequest(`Route ${i + 1}: enter the title.`);
    const openTo = [...new Set(strList(r.openTo))];
    if (!openTo.length || openTo.some((s) => !STREAM_IDS.includes(s))) throw new BadRequest(`${title}: choose which streams can take it.`);
    const clean = steps(r.steps);
    if (!clean.length) throw new BadRequest(`${title}: add at least one step.`);
    return {
      routeId: r.routeId,
      title,
      summary: str(r.summary),
      duration: str(r.duration),
      startsAfter: r.startsAfter === "class_10" ? "class_10" : "class_12",
      openTo,
      isPopular: r.isPopular === true,
      steps: clean,
      examIds: strList(r.examIds).filter((id) => examIds.has(id)),
      courseIds: (() => {
        const ids = [...new Set(strList(r.courseIds))];
        const unknown = ids.filter((id) => !COURSE_IDS.includes(id));
        if (unknown.length) throw new BadRequest(`${title}: unknown course ${unknown.join(", ")}.`);
        return ids;
      })(),
      pros: strList(r.pros),
      challenges: strList(r.challenges),
    };
  });
  if (!routes.length) throw new BadRequest("Add at least one route.");

  return {
    keySubjects: strList(body.keySubjects),
    streams,
    routes,
    exams,
    jobRoles: steps(body.jobRoles),
    higherStudies: strList(body.higherStudies),
    nextSteps: Object.fromEntries(PHASES.map((p) => [p, strList(body.nextSteps?.[p])])),
  };
}

/** PUT /api/admin/career-content/careers/:careerId/path — replaces the career's Streams & Path content */
exports.updateCareerPath = async (req, res) => {
  try {
    const { careerId } = req.params;
    if (!(await CareerCatalog.exists({ careerId }))) return res.status(404).json({ success: false, message: "Career not found." });
    const doc = await AcademicPathwayCatalog.findOneAndUpdate({ careerId }, { $set: pathFields(req.body || {}) }, { new: true, upsert: true, runValidators: true });
    res.json({ success: true, data: doc, message: "Streams & Path saved." });
  } catch (err) {
    fail(res, err, "Could not save Streams & Path.");
  }
};

/* ------------------------------------------------------------ Journey items */

function journeyFields(body, partial, current) {
  const out = {};
  const type = body.type !== undefined ? str(body.type) : current?.type;
  if (!partial || body.type !== undefined) {
    if (!JOURNEY_TYPES.includes(type)) throw new BadRequest("Choose a type: questions, task or project.");
    out.type = type;
  }
  if (!partial || body.stage !== undefined) {
    out.stage = str(body.stage);
    if (!JOURNEY_STAGES.includes(out.stage)) throw new BadRequest("Choose a stage: Foundation, Explorer or Builder.");
  }
  if (!partial || body.missionName !== undefined) {
    out.missionName = str(body.missionName);
    if (!out.missionName) throw new BadRequest("Enter the title.");
  }
  if (!partial || body.objective !== undefined) {
    out.objective = str(body.objective);
    if (!out.objective) throw new BadRequest("Enter what the student will do.");
  }
  if (body.whyItMatters !== undefined) out.whyItMatters = str(body.whyItMatters);
  if (body.instructions !== undefined) out.instructions = strList(body.instructions);
  if (body.skillsDeveloped !== undefined) out.skillsDeveloped = strList(body.skillsDeveloped);
  if (body.order !== undefined) out.order = Math.max(1, Number(body.order) || 1);
  if (body.points !== undefined) out.points = Math.max(0, Number(body.points) || 0);
  if (body.estimatedMinutes !== undefined) out.estimatedMinutes = Math.max(1, Number(body.estimatedMinutes) || 30);
  if (body.difficulty !== undefined) {
    if (!DIFFICULTIES.includes(body.difficulty)) throw new BadRequest("Choose a valid difficulty.");
    out.difficulty = body.difficulty;
  }
  if (body.isActive !== undefined) out.isActive = bool(body.isActive, true);
  if (body.projectArtifact !== undefined) {
    out.projectArtifact = {
      title: str(body.projectArtifact?.title),
      description: str(body.projectArtifact?.description),
      projectType: str(body.projectArtifact?.projectType) || "Small Project",
    };
  }
  if (body.questions !== undefined || (!partial && type === "questions")) {
    out.questions = type === "questions" ? cleanQuestions(body.questions, { min: 1 }) : [];
  }
  if (type === "questions" && partial && body.type !== undefined && body.questions === undefined && !current?.questions?.length) {
    throw new BadRequest("Add at least 1 question.");
  }
  if (type === "project" && !partial && !str(body.projectArtifact?.title)) {
    throw new BadRequest("Enter what the student should submit for the project.");
  }
  return out;
}

/** GET /api/admin/career-content/careers/:careerId/journey */
exports.listJourneyItems = async (req, res) => {
  try {
    const items = await CareerJourneyMission.find({ careerId: req.params.careerId }).sort({ order: 1 }).lean();
    res.json({ success: true, data: items });
  } catch (err) {
    fail(res, err, "Could not load journey items.");
  }
};

/** POST /api/admin/career-content/careers/:careerId/journey */
exports.createJourneyItem = async (req, res) => {
  try {
    const career = await CareerCatalog.findOne({ careerId: req.params.careerId }).select("careerId").lean();
    if (!career) return res.status(404).json({ success: false, message: "Career not found." });
    const fields = journeyFields(req.body || {}, false);
    if (fields.order === undefined) fields.order = (await CareerJourneyMission.countDocuments({ careerId: career.careerId })) + 1;
    const missionId = `${career.careerId}_${slugify(fields.missionName).slice(0, 30)}_${Date.now().toString(36)}`;
    const doc = await CareerJourneyMission.create({ ...fields, careerId: career.careerId, missionId, createdBy: { kind: "platform", userId: uid(req) } });
    res.status(201).json({ success: true, data: doc, message: "Journey item added." });
  } catch (err) {
    fail(res, err, "Could not add journey item.");
  }
};

/** PUT /api/admin/career-content/journey/:missionId */
exports.updateJourneyItem = async (req, res) => {
  try {
    const current = await CareerJourneyMission.findOne({ missionId: req.params.missionId }).lean();
    if (!current) return res.status(404).json({ success: false, message: "Journey item not found." });
    const fields = journeyFields(req.body || {}, true, current);
    if (fields.type && fields.type !== "questions") fields.questions = [];
    const doc = await CareerJourneyMission.findOneAndUpdate({ missionId: current.missionId }, { $set: fields }, { new: true, runValidators: true });
    res.json({ success: true, data: doc, message: "Journey item updated." });
  } catch (err) {
    fail(res, err, "Could not update journey item.");
  }
};

/** DELETE /api/admin/career-content/journey/:missionId */
exports.deleteJourneyItem = async (req, res) => {
  try {
    const r = await CareerJourneyMission.deleteOne({ missionId: req.params.missionId });
    if (!r.deletedCount) return res.status(404).json({ success: false, message: "Journey item not found." });
    res.json({ success: true, message: "Journey item deleted." });
  } catch (err) {
    fail(res, err, "Could not delete journey item.");
  }
};

/* --------------------------------------------------------------------- Public */

/** GET /api/professions — active professions (expert registration dropdown; no login needed) */
exports.listActiveProfessions = async (req, res) => {
  try {
    const docs = await Profession.find({ isActive: true }).sort({ order: 1, name: 1 }).select("professionId name description").lean();
    res.json({ success: true, data: docs.map((d) => ({ id: d.professionId, name: d.name, description: d.description })) });
  } catch (err) {
    fail(res, err, "Could not load professions.");
  }
};
