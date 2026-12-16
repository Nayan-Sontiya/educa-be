// controllers/student/careerJourneyController.js
// Career Journey (student): for the career the student locked in Explore Careers.
//   1. Tasks & Progress — items set by super admin per stage (Foundation → Explorer → Builder):
//      questions (auto-checked, pass mark 60%), tasks (marked done with a note), projects (link/text submission).
//      A stage unlocks when every item of the previous stage is done.
//   2. News & Updates — posts by verified industry experts whose profession is linked to the career.
const CareerJourneyMission = require("../../models/CareerJourneyMission");
const StudentCareerJourney = require("../../models/StudentCareerJourney");
const StudentCareerProfile = require("../../models/StudentCareerProfile");
const CareerCatalog = require("../../models/CareerCatalog");
const IndustryExpert = require("../../models/IndustryExpert");
const ExpertPost = require("../../models/ExpertPost");
const reactions = require("../../utils/postReactions");
const Profession = require("../../models/Profession");
const User = require("../../models/User");

const STAGES = ["Foundation", "Explorer", "Builder"];
const PASS_MARK = 60;
const MIN_NOTE = 10;
const MIN_PROJECT_TEXT = 20;

const MSG = {
  noLock: "Lock a career in Explore Careers to start your Career Journey.",
  notFound: "This journey item was not found.",
  otherCareer: "This item belongs to a career you haven't locked.",
  load: "Unable to load your Career Journey. Please try again.",
};

class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

const uid = (req) => req.user._id || req.user.id;

function fail(res, err, fallback) {
  if (err instanceof HttpError) return res.status(err.status).json({ success: false, message: err.message });
  console.error(fallback, err);
  return res.status(500).json({ success: false, message: fallback });
}

/** The student's locked career (active), or throws 400. */
async function requireLockedCareer(userId) {
  const profile = await StudentCareerProfile.findOne({ userId }).select("lockedCareerId").lean();
  const career = profile?.lockedCareerId ? await CareerCatalog.findOne({ careerId: profile.lockedCareerId, isActive: true }).lean() : null;
  if (!career) throw new HttpError(400, MSG.noLock);
  return career;
}

const loadItems = (careerId) => CareerJourneyMission.find({ careerId, isActive: true }).sort({ order: 1 }).lean();

function loadJourney(userId, careerId) {
  return StudentCareerJourney.findOneAndUpdate(
    { userId, careerId },
    { $setOnInsert: { startedAt: new Date() } },
    { upsert: true, new: true, setDefaultsOnInsert: true }
  );
}

/** Item statuses, stage unlocks and overall progress. */
function buildView(items, journey) {
  const progress = Object.fromEntries((journey.items || []).map((p) => [p.missionId, p]));
  const isDone = (m) => progress[m.missionId]?.status === "done";
  const stages = [];
  let previousComplete = true;
  for (const stage of STAGES) {
    const list = items.filter((m) => m.stage === stage);
    const done = list.filter(isDone).length;
    const unlocked = previousComplete;
    stages.push({ stage, total: list.length, done, unlocked, completed: done === list.length });
    previousComplete = previousComplete && done === list.length;
  }
  const unlockedStages = new Set(stages.filter((s) => s.unlocked).map((s) => s.stage));
  const view = items.map((m) => {
    const p = progress[m.missionId];
    return {
      missionId: m.missionId,
      type: m.type,
      stage: m.stage,
      order: m.order,
      missionName: m.missionName,
      objective: m.objective,
      points: m.points,
      estimatedMinutes: m.estimatedMinutes,
      difficulty: m.difficulty,
      status: isDone(m) ? "done" : unlockedStages.has(m.stage) ? "todo" : "locked",
      bestScore: p?.bestScore ?? null,
    };
  });
  const doneCount = view.filter((v) => v.status === "done").length;
  return {
    items: view,
    stages,
    progress: {
      doneCount,
      totalCount: view.length,
      percent: view.length ? Math.round((doneCount / view.length) * 100) : 0,
      points: journey.totalPoints || 0,
    },
    next: view.find((v) => v.status === "todo") || null,
  };
}

function guideMessage(name, careerTitle, view) {
  const first = (name || "").split(" ")[0] || "there";
  const { progress, next, stages } = view;
  if (!progress.totalCount) return `Hi ${first}! Tasks for ${careerTitle} are being prepared. Check News & Updates meanwhile.`;
  if (progress.doneCount === progress.totalCount) return `Amazing, ${first}! You've completed the whole ${careerTitle} journey. Keep following the news to stay ahead.`;
  if (progress.doneCount === 0) return `Welcome to your ${careerTitle} journey, ${first}! Start with "${next.missionName}" in the Foundation stage.`;
  const justFinished = stages.find((s, i) => s.completed && stages[i + 1] && !stages[i + 1].completed && stages[i + 1].done === 0);
  if (justFinished && next) return `Great work, ${first}! You finished ${justFinished.stage}. ${next.stage} is now unlocked — try "${next.missionName}".`;
  return `You're ${progress.percent}% through, ${first}! Next up: "${next.missionName}".`;
}

/** Loads a journey item of the student's locked career that is unlocked for them. */
async function loadUnlockedItem(userId, missionId) {
  const career = await requireLockedCareer(userId);
  const item = await CareerJourneyMission.findOne({ missionId, isActive: true }).lean();
  if (!item) throw new HttpError(404, MSG.notFound);
  if (item.careerId !== career.careerId) throw new HttpError(403, MSG.otherCareer);
  const [items, journey] = await Promise.all([loadItems(career.careerId), loadJourney(userId, career.careerId)]);
  const view = buildView(items, journey);
  const stage = view.stages.find((s) => s.stage === item.stage);
  if (!stage?.unlocked) {
    const prev = STAGES[STAGES.indexOf(item.stage) - 1];
    throw new HttpError(403, `Finish the ${prev} stage to unlock this.`);
  }
  return { career, item, items, journey };
}

/** Marks an item done (first time awards points/badges) and returns the updated progress. */
async function saveProgress({ career, item, items, journey }, patch, nowDone) {
  const existing = journey.items.find((p) => p.missionId === item.missionId);
  const entry = existing || { missionId: item.missionId, type: item.type, status: "in_progress", attempts: 0, pointsEarned: 0 };
  Object.assign(entry, patch);
  const firstCompletion = nowDone && entry.status !== "done";
  if (firstCompletion) {
    entry.status = "done";
    entry.completedAt = new Date();
    entry.pointsEarned = item.points || 0;
    journey.totalPoints = (journey.totalPoints || 0) + entry.pointsEarned;
  }
  if (!existing) journey.items.push(entry);

  const newBadges = [];
  const addBadge = (b) => {
    if (b?.badgeId && b.name && !journey.earnedBadges.some((x) => x.badgeId === b.badgeId)) {
      const badge = { badgeId: b.badgeId, name: b.name, icon: b.icon || "medal", unlockedAt: new Date() };
      journey.earnedBadges.push(badge);
      newBadges.push(badge);
    }
  };
  if (firstCompletion) addBadge(item.rewardBadge);
  journey.lastActivityAt = new Date();

  let view = buildView(items, journey);
  if (firstCompletion && view.progress.doneCount === view.progress.totalCount) {
    addBadge({ badgeId: `${career.careerId}_journey_complete`, name: `${career.title} Journey Complete`, icon: "trophy" });
  }
  journey.markModified("items");
  await journey.save();
  view = buildView(items, journey);
  return { firstCompletion, newBadges, progress: view.progress, stages: view.stages, next: view.next };
}

/* ------------------------------------------------------------- Tasks & Progress */

/** GET /api/career-journey/dashboard */
exports.getJourneyDashboard = async (req, res) => {
  try {
    const userId = uid(req);
    const profile = await StudentCareerProfile.findOne({ userId }).select("lockedCareerId").lean();
    const career = profile?.lockedCareerId ? await CareerCatalog.findOne({ careerId: profile.lockedCareerId, isActive: true }).lean() : null;
    if (!career) {
      return res.json({ success: true, data: { hasLockedCareer: false, message: MSG.noLock } });
    }
    const [items, journey, user] = await Promise.all([loadItems(career.careerId), loadJourney(userId, career.careerId), User.findById(userId).select("name").lean()]);
    const view = buildView(items, journey);
    res.json({
      success: true,
      data: {
        hasLockedCareer: true,
        career: { careerId: career.careerId, title: career.title, shortDescription: career.shortDescription },
        startedAt: journey.startedAt,
        ...view,
        badges: journey.earnedBadges,
        passMark: PASS_MARK,
        guideMessage: guideMessage(user?.name, career.title, view),
      },
    });
  } catch (err) {
    fail(res, err, MSG.load);
  }
};

/** GET /api/career-journey/items/:missionId — item to work on (quiz answers are never included) */
exports.getJourneyItem = async (req, res) => {
  try {
    const { item, journey } = await loadUnlockedItem(uid(req), req.params.missionId);
    const p = journey.items.find((x) => x.missionId === item.missionId);
    res.json({
      success: true,
      data: {
        missionId: item.missionId,
        type: item.type,
        stage: item.stage,
        missionName: item.missionName,
        objective: item.objective,
        whyItMatters: item.whyItMatters,
        instructions: item.instructions || [],
        points: item.points,
        estimatedMinutes: item.estimatedMinutes,
        difficulty: item.difficulty,
        skillsDeveloped: item.skillsDeveloped || [],
        projectArtifact: item.type === "project" ? item.projectArtifact : undefined,
        questions: item.type === "questions" ? (item.questions || []).map((q) => ({ questionIndex: q.questionIndex, questionText: q.questionText, options: q.options })) : [],
        passMark: PASS_MARK,
        myProgress: p
          ? { status: p.status, attempts: p.attempts, bestScore: p.bestScore ?? null, note: p.note || "", submission: p.submission?.submittedAt ? p.submission : null, completedAt: p.completedAt }
          : { status: "todo", attempts: 0, bestScore: null, note: "", submission: null },
      },
    });
  } catch (err) {
    fail(res, err, "Could not load this journey item.");
  }
};

/** POST /api/career-journey/items/:missionId/answers { answers: number[] | [{ selectedOption }] } */
exports.submitJourneyAnswers = async (req, res) => {
  try {
    const ctx = await loadUnlockedItem(uid(req), req.params.missionId);
    const { item, journey } = ctx;
    if (item.type !== "questions") throw new HttpError(400, "This item is not a set of questions.");
    const questions = item.questions || [];
    const answers = Array.isArray(req.body?.answers) ? req.body.answers : null;
    if (!questions.length) throw new HttpError(400, "This item has no questions yet.");
    if (!answers || answers.length !== questions.length) throw new HttpError(400, "Please answer all questions before submitting.");

    const results = questions.map((q, i) => {
      const raw = answers[i];
      const selected = Number(raw && typeof raw === "object" ? raw.selectedOption : raw);
      return { questionIndex: q.questionIndex, questionText: q.questionText, options: q.options, selectedOption: selected, correctAnswerIndex: q.correctAnswerIndex, isCorrect: selected === q.correctAnswerIndex, explanation: q.explanation || "" };
    });
    const correctCount = results.filter((r) => r.isCorrect).length;
    const score = Math.round((correctCount / questions.length) * 100);
    const passed = score >= PASS_MARK;
    const prev = journey.items.find((p) => p.missionId === item.missionId);
    const saved = await saveProgress(ctx, { attempts: (prev?.attempts || 0) + 1, lastScore: score, bestScore: Math.max(score, prev?.bestScore ?? 0) }, passed);

    res.json({
      success: true,
      message: passed ? "Well done! You passed this set." : `You need ${PASS_MARK}% to pass. Review the answers and try again.`,
      data: { score, passed, correctCount, totalQuestions: questions.length, results, pointsEarned: saved.firstCompletion ? item.points : 0, ...saved },
    });
  } catch (err) {
    fail(res, err, "Could not submit your answers.");
  }
};

/** POST /api/career-journey/items/:missionId/complete { note } — task */
exports.completeJourneyTask = async (req, res) => {
  try {
    const ctx = await loadUnlockedItem(uid(req), req.params.missionId);
    if (ctx.item.type !== "task") throw new HttpError(400, "This item is not a task.");
    const note = String(req.body?.note || "").trim();
    if (note.length < MIN_NOTE) throw new HttpError(400, `Write at least ${MIN_NOTE} characters about what you did or learned.`);
    const saved = await saveProgress(ctx, { note: note.slice(0, 2000) }, true);
    res.json({ success: true, message: saved.firstCompletion ? "Task completed!" : "Your note is updated.", data: { pointsEarned: saved.firstCompletion ? ctx.item.points : 0, ...saved } });
  } catch (err) {
    fail(res, err, "Could not complete this task.");
  }
};

/** POST /api/career-journey/items/:missionId/submit { link?, text? } — project */
exports.submitJourneyProject = async (req, res) => {
  try {
    const ctx = await loadUnlockedItem(uid(req), req.params.missionId);
    if (ctx.item.type !== "project") throw new HttpError(400, "This item is not a project.");
    const link = String(req.body?.link || "").trim();
    const text = String(req.body?.text || "").trim();
    if (link && !/^https?:\/\/\S+\.\S+/i.test(link)) throw new HttpError(400, "Enter a valid link starting with http:// or https://.");
    if (!link && text.length < MIN_PROJECT_TEXT) throw new HttpError(400, `Add a link to your project or describe it in at least ${MIN_PROJECT_TEXT} characters.`);
    const saved = await saveProgress(ctx, { submission: { link: link.slice(0, 500), text: text.slice(0, 4000), submittedAt: new Date(), reviewStatus: "not_reviewed" } }, true);
    res.json({ success: true, message: saved.firstCompletion ? "Project submitted!" : "Your submission is updated.", data: { pointsEarned: saved.firstCompletion ? ctx.item.points : 0, ...saved } });
  } catch (err) {
    fail(res, err, "Could not submit your project.");
  }
};

/* ---------------------------------------------------------------- News & Updates */

const POST_CATEGORIES = ExpertPost.schema.path("category").enumValues;

async function careerExperts(career) {
  const experts = await IndustryExpert.find({ professionId: { $in: career.professionIds || [] }, verificationStatus: "Verified" })
    .select("fullName jobTitle company profilePhoto professionId")
    .lean();
  return Object.fromEntries(experts.map((e) => [String(e._id), e]));
}

async function professionNames() {
  const docs = await Profession.find().select("professionId name").lean();
  return Object.fromEntries(docs.map((p) => [p.professionId, p.name]));
}

function authorOf(e, names) {
  return { expertId: e._id, name: e.fullName, jobTitle: e.jobTitle, company: e.company, profilePhoto: e.profilePhoto || "", profession: names[e.professionId] || "" };
}

/** GET /api/career-journey/updates?category=&page=&limit= — expert posts for the locked career */
exports.getJourneyUpdates = async (req, res) => {
  try {
    const career = await requireLockedCareer(uid(req));
    const limit = Math.min(50, Math.max(1, Number(req.query.limit) || 20));
    const page = Math.max(1, Number(req.query.page) || 1);
    const [experts, names] = await Promise.all([careerExperts(career), professionNames()]);
    const query = { expertId: { $in: Object.keys(experts) } };
    if (req.query.category && POST_CATEGORIES.includes(req.query.category)) query.category = req.query.category;
    const [posts, total, usedCategories] = await Promise.all([
      ExpertPost.find(query).sort({ publishedAt: -1, _id: -1 }).skip((page - 1) * limit).limit(limit).lean(),
      ExpertPost.countDocuments(query),
      ExpertPost.distinct("category", { expertId: { $in: Object.keys(experts) } }),
    ]);
    const mine = await reactions.myReactions("expert", posts.map((p) => p._id), uid(req));
    res.json({
      success: true,
      data: {
        career: { careerId: career.careerId, title: career.title },
        categories: POST_CATEGORIES.filter((c) => usedCategories.includes(c)),
        updates: posts.map((p) => ({
          postId: p._id,
          title: p.title,
          excerpt: p.description.length > 180 ? `${p.description.slice(0, 177).trimEnd()}…` : p.description,
          category: p.category,
          image: p.images?.[0] || "",
          publishedAt: p.publishedAt,
          likesCount: p.likesCount || 0,
          dislikesCount: p.dislikesCount || 0,
          myReaction: mine[String(p._id)] || 0,
          author: authorOf(experts[String(p.expertId)], names),
        })),
        page,
        total,
        hasMore: page * limit < total,
      },
    });
  } catch (err) {
    fail(res, err, "Could not load news and updates.");
  }
};

/** GET /api/career-journey/updates/:postId — full post */
exports.getJourneyUpdate = async (req, res) => {
  try {
    const career = await requireLockedCareer(uid(req));
    if (!/^[a-f\d]{24}$/i.test(req.params.postId)) throw new HttpError(404, "This update was not found.");
    const [experts, names] = await Promise.all([careerExperts(career), professionNames()]);
    const post = await ExpertPost.findOneAndUpdate(
      { _id: req.params.postId, expertId: { $in: Object.keys(experts) } },
      { $inc: { viewsCount: 1 } },
      { new: true }
    ).lean();
    if (!post) throw new HttpError(404, "This update was not found.");
    const mine = await reactions.myReactions("expert", [post._id], uid(req));
    res.json({
      success: true,
      data: {
        postId: post._id,
        title: post.title,
        description: post.description,
        category: post.category,
        images: post.images || [],
        videoUrl: post.videoUrl || "",
        publishedAt: post.publishedAt,
        viewsCount: post.viewsCount,
        likesCount: post.likesCount || 0,
        dislikesCount: post.dislikesCount || 0,
        myReaction: mine[String(post._id)] || 0,
        author: authorOf(experts[String(post.expertId)], names),
      },
    });
  } catch (err) {
    fail(res, err, "Could not load this update.");
  }
};
