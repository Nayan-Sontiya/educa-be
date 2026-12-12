const CareerCatalog = require("../../models/CareerCatalog");
const StudentCareerProfile = require("../../models/StudentCareerProfile");

const StudentDashboardProfile = require("../../models/StudentDashboardProfile");
const { interestLookup, cleanInterestIds } = require("../../services/careerInterestService");

/*
 * Career discovery (first-login story):
 *   interests → suggested careers → open a career card → do its tasks
 *   (read the info, take the knowledge check, rate your interest) → lock the career.
 * A career can be locked after the student has read about it or taken its knowledge check.
 */

const User = require("../../models/User");

/** On main the auth middleware puts the decoded token on req.user ({ id, role }). */
const uid = (req) => req.user._id || req.user.id;

const MSG = {
  notFound: "Career path not found.",
  lockNeedsTask: "Read about this career or take its knowledge check before locking it.",
  load: "Unable to load career suggestions. Please try again.",
};

async function loadCareerProfile(userId) {
  let profile = await StudentCareerProfile.findOne({ userId });
  if (!profile) profile = await StudentCareerProfile.create({ userId });
  return profile;
}

/** The student's interest ids plus a label lookup (inactive interests still resolve for existing students). */
async function studentInterests(userId) {
  const [p, { byId }] = await Promise.all([
    StudentDashboardProfile.findOne({ userId }).select("curiosityAreas").lean(),
    interestLookup(),
  ]);
  const interests = cleanInterestIds(p?.curiosityAreas, byId);
  interests.byId = byId;
  return interests;
}

const interestLabel = (interests, id) => interests.byId?.[id]?.label || id;

function taskFor(profile, careerId) {
  return (profile.careerTasks || []).find((t) => t.careerId === careerId) || null;
}

/** Task progress + whether the career can be locked. */
function progressFor(profile, careerId) {
  const t = taskFor(profile, careerId);
  const infoRead = Boolean(t?.infoReadAt);
  const quizTaken = (t?.quizAttempts || 0) > 0;
  const rated = Boolean(t?.interestRating);
  return {
    infoRead,
    quizTaken,
    quizBestScore: quizTaken ? t.quizBestScore : null,
    interestRating: t?.interestRating || null,
    tasksDone: [infoRead, quizTaken, rated].filter(Boolean).length,
    totalTasks: 3,
    canLock: infoRead || quizTaken,
  };
}

/** Simple, explainable interest-fit signal from the student's own task results. */
function interestSignal(progress) {
  if (!progress.quizTaken && !progress.interestRating) return null;
  const parts = [];
  if (progress.quizTaken) parts.push(progress.quizBestScore);
  if (progress.interestRating) parts.push(progress.interestRating * 20);
  const score = Math.round(parts.reduce((x, y) => x + y, 0) / parts.length);
  const level = score >= 70 ? "Strong" : score >= 45 ? "Growing" : "Low";
  const message =
    level === "Strong"
      ? "Your knowledge check and interest rating show a strong fit. This could be a great career to lock."
      : level === "Growing"
        ? "You show some interest. Read more or retake the knowledge check to be sure."
        : "This may not be the right fit yet — that's okay. Exploring other careers helps you decide.";
  return { score, level, message };
}

function summary(c, profile, interests) {
  const matched = (c.interestTags || []).filter((t) => interests.includes(t));
  const progress = progressFor(profile, c.careerId);
  return {
    careerId: c.careerId,
    title: c.title,
    category: c.category,
    shortDescription: c.shortDescription,
    streamRequirements: c.streamRequirements,
    matchedInterests: matched.map((id) => interestLabel(interests, id)),
    matchReason: matched.length
      ? `Suggested because you chose ${matched.map((id) => interestLabel(interests, id)).join(" and ")}.`
      : "Another career you might like to explore.",
    isLocked: profile.lockedCareerId === c.careerId,
    progress,
    interestSignal: interestSignal(progress),
  };
}

/** Career details safe to send to the student (no quiz answers). */
function publicCareer(c) {
  const o = c.toObject ? c.toObject() : { ...c };
  return {
    careerId: o.careerId,
    title: o.title,
    category: o.category,
    shortDescription: o.shortDescription,
    overview: o.overview,
    dailyResponsibilities: o.dailyResponsibilities || [],
    requiredSkills: o.requiredSkills || [],
    recommendedSubjects: o.recommendedSubjects || [],
    streamRequirements: o.streamRequirements,
    degreeOptions: o.degreeOptions || [],
    careerGrowth: o.careerGrowth,
    futureDemand: o.futureDemand,
    workEnvironment: o.workEnvironment,
    industries: o.industries || [],
    knowledgeCheck: o.previewChallenge?.questions?.length
      ? {
          title: o.previewChallenge.title,
          description: o.previewChallenge.description,
          questions: o.previewChallenge.questions.map((q) => ({ questionIndex: q.questionIndex, questionText: q.questionText, options: q.options })),
        }
      : null,
  };
}

function guideMessage(name, interests, lockedTitle, suggestions) {
  const first = (name || "").split(" ")[0] || "there";
  if (lockedTitle) return `Great choice, ${first}! You've locked ${lockedTitle}. Open Career Journey for tasks and expert news — you can still explore other careers anytime.`;
  const anyStarted = suggestions.some((s) => s.progress.tasksDone > 0);
  if (anyStarted) return `Nice progress, ${first}! Open Explore Careers to finish your career tasks, then lock the one that feels right.`;
  const labels = interests.map((id) => interestLabel(interests, id));
  return `Hi ${first}! Based on your interest in ${labels.slice(0, 2).join(" and ")}${labels.length > 2 ? " and more" : ""}, I've picked careers for you. Tap Explore Careers to start discovering them.`;
}

/** GET /api/career-fit/dashboard — careers suggested from the student's interests */
exports.getCareerFitDashboard = async (req, res) => {
  try {
    const userId = uid(req);
    const [profile, interests] = await Promise.all([loadCareerProfile(userId), studentInterests(userId)]);
    const all = await CareerCatalog.find({ isActive: true }).lean();

    const scored = all
      .map((c) => ({ c, matches: (c.interestTags || []).filter((t) => interests.includes(t)).length }))
      .sort((x, y) => y.matches - x.matches || x.c.title.localeCompare(y.c.title));
    const suggested = scored.filter((x) => x.matches > 0).map((x) => summary(x.c, profile, interests));
    const others = scored.filter((x) => x.matches === 0).map((x) => summary(x.c, profile, interests));

    const lockedDoc = profile.lockedCareerId ? all.find((c) => c.careerId === profile.lockedCareerId) : null;
    const locked = lockedDoc ? { ...summary(lockedDoc, profile, interests), lockedAt: profile.lockedAt } : null;

    res.json({
      success: true,
      data: {
        interests: interests.map((id) => ({ id, label: interestLabel(interests, id), icon: interests.byId[id].icon })),
        lockedCareer: locked,
        suggested,
        others,
        guideMessage: guideMessage((await User.findById(userId).select("name").lean())?.name, interests, lockedDoc?.title, suggested),
      },
    });
  } catch (err) {
    console.error("getCareerFitDashboard error:", err);
    res.status(500).json({ success: false, message: MSG.load });
  }
};

/** GET /api/career-fit/detail/:careerId — card details, tasks and knowledge check (without answers) */
exports.getCareerDetail = async (req, res) => {
  try {
    const { careerId } = req.params;
    const userId = uid(req);
    const career = await CareerCatalog.findOne({ careerId: String(careerId), isActive: true });
    if (!career) return res.status(404).json({ success: false, message: MSG.notFound });

    const [profile, interests] = await Promise.all([loadCareerProfile(userId), studentInterests(userId)]);
    await StudentCareerProfile.updateOne(
      { _id: profile._id },
      { $pull: { recentlyExploredCareerIds: career.careerId } }
    );
    await StudentCareerProfile.updateOne(
      { _id: profile._id },
      { $push: { recentlyExploredCareerIds: { $each: [career.careerId], $position: 0, $slice: 10 } } }
    );

    const relatedCareers = await CareerCatalog.find({ careerId: { $in: career.relatedCareerIds || [] }, isActive: true })
      .select("careerId title category shortDescription")
      .lean();

    res.json({
      success: true,
      data: {
        career: publicCareer(career),
        ...summary(career, profile, interests),
        relatedCareers,
        isShortlisted: profile.shortlistedCareerIds.includes(career.careerId),
        hasStartedJourney: profile.startedCareerJourneys.includes(career.careerId),
      },
    });
  } catch (err) {
    console.error("getCareerDetail error:", err);
    res.status(500).json({ success: false, message: "Could not fetch career details." });
  }
};

/** Upsert one field set on the student's task entry for a career. */
async function updateTask(userId, careerId, set, inc) {
  const profile = await loadCareerProfile(userId);
  const has = (profile.careerTasks || []).some((t) => t.careerId === careerId);
  if (!has) {
    await StudentCareerProfile.updateOne({ _id: profile._id, "careerTasks.careerId": { $ne: careerId } }, { $push: { careerTasks: { careerId } } });
  }
  const update = {};
  if (set) update.$set = Object.fromEntries(Object.entries(set).map(([k, v]) => [`careerTasks.$.${k}`, v]));
  if (inc) update.$inc = Object.fromEntries(Object.entries(inc).map(([k, v]) => [`careerTasks.$.${k}`, v]));
  await StudentCareerProfile.updateOne({ _id: profile._id, "careerTasks.careerId": careerId }, update);
  return StudentCareerProfile.findById(profile._id);
}

async function activeCareer(careerId) {
  return CareerCatalog.findOne({ careerId: String(careerId || ""), isActive: true });
}

/** POST /api/career-fit/:careerId/read — task 1: student read the career information */
exports.markCareerInfoRead = async (req, res) => {
  try {
    const career = await activeCareer(req.params.careerId);
    if (!career) return res.status(404).json({ success: false, message: MSG.notFound });
    const before = await loadCareerProfile(uid(req));
    const t = taskFor(before, career.careerId);
    const profile = t?.infoReadAt ? before : await updateTask(uid(req), career.careerId, { infoReadAt: new Date() });
    res.json({ success: true, data: { progress: progressFor(profile, career.careerId) }, message: "Marked as read." });
  } catch (err) {
    console.error("markCareerInfoRead error:", err);
    res.status(500).json({ success: false, message: "Could not save your progress. Please try again." });
  }
};

/** POST /api/career-fit/:careerId/rate { rating: 1-5 } — task 3: how interested the student feels now */
exports.rateCareerInterest = async (req, res) => {
  try {
    const career = await activeCareer(req.params.careerId);
    if (!career) return res.status(404).json({ success: false, message: MSG.notFound });
    const rating = Number(req.body?.rating);
    if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
      return res.status(400).json({ success: false, message: "Please choose a rating from 1 to 5." });
    }
    const profile = await updateTask(uid(req), career.careerId, { interestRating: rating, ratedAt: new Date() });
    const progress = progressFor(profile, career.careerId);
    res.json({ success: true, data: { progress, interestSignal: interestSignal(progress) }, message: "Thanks! Your interest rating is saved." });
  } catch (err) {
    console.error("rateCareerInterest error:", err);
    res.status(500).json({ success: false, message: "Could not save your rating. Please try again." });
  }
};

/** POST /api/career-fit/lock { careerId } — commit to a career (replaces any previously locked one) */
exports.lockCareer = async (req, res) => {
  try {
    const career = await activeCareer(req.body?.careerId);
    if (!career) return res.status(404).json({ success: false, message: MSG.notFound });
    const profile = await loadCareerProfile(uid(req));
    if (!progressFor(profile, career.careerId).canLock) {
      return res.status(400).json({ success: false, message: MSG.lockNeedsTask });
    }
    const previous = profile.lockedCareerId && profile.lockedCareerId !== career.careerId ? profile.lockedCareerId : null;
    await StudentCareerProfile.updateOne({ _id: profile._id }, { $set: { lockedCareerId: career.careerId, lockedAt: new Date() } });
    res.json({
      success: true,
      data: { lockedCareerId: career.careerId, previousCareerId: previous },
      message: `${career.title} is now your locked career. You can change it anytime.`,
    });
  } catch (err) {
    console.error("lockCareer error:", err);
    res.status(500).json({ success: false, message: "Could not lock this career. Please try again." });
  }
};

/** POST /api/career-fit/unlock — remove the locked career */
exports.unlockCareer = async (req, res) => {
  try {
    await StudentCareerProfile.updateOne({ userId: uid(req) }, { $unset: { lockedCareerId: "", lockedAt: "" } });
    res.json({ success: true, message: "Career unlocked. Keep exploring!" });
  } catch (err) {
    console.error("unlockCareer error:", err);
    res.status(500).json({ success: false, message: "Could not unlock the career. Please try again." });
  }
};

/** POST /api/career-fit/shortlist */
exports.toggleShortlistCareer = async (req, res) => {
  try {
    const userId = uid(req);
    const { careerId } = req.body;

    let careerProfile = await StudentCareerProfile.findOne({ userId });
    if (!careerProfile) {
      careerProfile = new StudentCareerProfile({ userId });
    }

    const idx = careerProfile.shortlistedCareerIds.indexOf(careerId);
    let isShortlisted = false;

    if (idx >= 0) {
      careerProfile.shortlistedCareerIds.splice(idx, 1);
      isShortlisted = false;
    } else {
      careerProfile.shortlistedCareerIds.push(careerId);
      isShortlisted = true;
    }

    await careerProfile.save();

    res.json({
      success: true,
      isShortlisted,
      message: isShortlisted ? "Career saved to shortlist!" : "Career removed from shortlist.",
    });
  } catch (err) {
    console.error("toggleShortlistCareer error:", err);
    res.status(500).json({ success: false, message: "Could not update shortlist." });
  }
};

/** POST /api/career-fit/preview/complete { careerId, answers: [{ selectedOption }] } — task 2: knowledge check */
exports.completeCareerPreview = async (req, res) => {
  try {
    const { careerId, answers } = req.body || {};
    const career = await activeCareer(careerId);
    const questions = career?.previewChallenge?.questions || [];
    if (!career || questions.length === 0) return res.status(404).json({ success: false, message: "Knowledge check not found." });
    if (!Array.isArray(answers) || answers.length !== questions.length) {
      return res.status(400).json({ success: false, message: "Please answer all questions before submitting." });
    }
    const results = questions.map((q, i) => {
      const selected = Number(answers[i]?.selectedOption);
      return { questionIndex: q.questionIndex, selectedOption: selected, correctAnswerIndex: q.correctAnswerIndex, isCorrect: selected === q.correctAnswerIndex, explanation: q.explanation };
    });
    const correctCount = results.filter((r) => r.isCorrect).length;
    const score = Math.round((correctCount / questions.length) * 100);

    const before = await loadCareerProfile(uid(req));
    const best = Math.max(score, taskFor(before, career.careerId)?.quizBestScore ?? 0);
    await StudentCareerProfile.updateOne({ _id: before._id }, { $push: { previewAttempts: { careerId: career.careerId, score, completedAt: new Date() } } });
    const profile = await updateTask(uid(req), career.careerId, { quizBestScore: best, lastQuizAt: new Date() }, { quizAttempts: 1 });
    const progress = progressFor(profile, career.careerId);

    res.json({
      success: true,
      message: "Knowledge check completed!",
      data: {
        score,
        bestScore: best,
        correctCount,
        totalQuestions: questions.length,
        results,
        feedback:
          score >= 70
            ? "Great job! You picked up the basics of this career quickly."
            : "Good try! Read the career details and try again to learn more.",
        progress,
        interestSignal: interestSignal(progress),
      },
    });
  } catch (err) {
    console.error("completeCareerPreview error:", err);
    res.status(500).json({ success: false, message: "Could not submit the knowledge check. Please try again." });
  }
};

/** GET /api/career-fit/compare?careerIds=id1,id2,id3 */
exports.compareCareers = async (req, res) => {
  try {
    const rawIds = String(req.query.careerIds || "").split(",").map((s) => s.trim()).filter(Boolean);
    const careerIds = rawIds.slice(0, 5); // Max 5 careers

    if (careerIds.length === 0) {
      return res.json({ success: true, data: [] });
    }

    const careers = await CareerCatalog.find({
      careerId: { $in: careerIds },
      isActive: true,
    });

    const comparisonData = careers.map((c) => ({
      careerId: c.careerId,
      title: c.title,
      category: c.category,
      natureOfWork: c.overview,
      requiredSkills: c.requiredSkills,
      streamEligibility: c.streamRequirements,
      collegeDegrees: c.degreeOptions,
      futureDemand: c.futureDemand,
      workEnvironment: c.workEnvironment,
      growthOpportunities: c.careerGrowth,
    }));

    res.json({ success: true, count: comparisonData.length, data: comparisonData });
  } catch (err) {
    console.error("compareCareers error:", err);
    res.status(500).json({ success: false, message: "Could not compare careers." });
  }
};

/** POST /api/career-fit/start-journey */
exports.startCareerJourney = async (req, res) => {
  try {
    const userId = uid(req);
    const { careerId } = req.body;

    let careerProfile = await StudentCareerProfile.findOne({ userId });
    if (!careerProfile) {
      careerProfile = new StudentCareerProfile({ userId });
    }

    if (!careerProfile.startedCareerJourneys.includes(careerId)) {
      careerProfile.startedCareerJourneys.push(careerId);
      await careerProfile.save();
    }

    res.json({
      success: true,
      message: "Personalized Career Journey started!",
      data: {
        startedJourneys: careerProfile.startedCareerJourneys,
      },
    });
  } catch (err) {
    console.error("startCareerJourney error:", err);
    res.status(500).json({ success: false, message: "Could not start career journey." });
  }
};
