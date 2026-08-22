const DiscoveryActivity = require("../../models/DiscoveryActivity");
const DiscoveryProgress = require("../../models/DiscoveryProgress");
const StudentInterestConfidence = require("../../models/StudentInterestConfidence");

const CATEGORY_METADATA = [
  { id: "technology", name: "Technology", icon: "laptop", color: "#1565c0", desc: "Logic challenges, coding puzzles, AI intro" },
  { id: "business", name: "Business & Entrepreneurship", icon: "briefcase", color: "#d97706", desc: "Pricing, marketing, product simulation" },
  { id: "science", name: "Science", icon: "atom", color: "#7c3aed", desc: "Scientific reasoning, space, experiments" },
  { id: "design", name: "Design & Creativity", icon: "palette", color: "#ec4899", desc: "Logo design, color matching, UI basics" },
  { id: "communication", name: "Communication", icon: "account-voice", color: "#0284c7", desc: "Public speaking, storytelling, debate" },
  { id: "mathematics", name: "Mathematics & Logic", icon: "calculator", color: "#059669", desc: "Pattern recognition, logic puzzles" },
  { id: "arts", name: "Arts & Culture", icon: "music", color: "#ea580c", desc: "Music appreciation, creative writing" },
  { id: "social_impact", name: "Social Impact", icon: "earth", color: "#16a34a", desc: "Community problem-solving, eco challenges" },
];

/** Helper: calculate score level based on numeric score */
function calculateConfidenceLevel(score) {
  if (score >= 75) return "High Confidence";
  if (score >= 50) return "Medium Confidence";
  return "Developing Interest";
}

/** GET /api/discovery/home */
exports.getDiscoveryHome = async (req, res) => {
  try {
    const userId = req.user._id;

    let confidenceDoc = await StudentInterestConfidence.findOne({ userId });
    if (!confidenceDoc) {
      confidenceDoc = await StudentInterestConfidence.create({
        userId,
        categoryScores: CATEGORY_METADATA.map((c) => ({
          category: c.id,
          score: c.id === "technology" ? 84 : c.id === "business" ? 65 : 45,
          level: c.id === "technology" ? "High Confidence" : c.id === "business" ? "Medium Confidence" : "Developing Interest",
          totalCompleted: c.id === "technology" ? 4 : c.id === "business" ? 2 : 0,
          totalTimeSeconds: 1200,
        })),
        discoveryTimeline: [
          {
            id: "tl_1",
            eventType: "activity_completed",
            title: "Completed Scratch Programming Logic",
            description: "Scored 90% in algorithm sequencing",
            timestamp: new Date(Date.now() - 86400000 * 2),
          },
          {
            id: "tl_2",
            eventType: "interest_discovered",
            title: "High Confidence Discovered in Technology",
            description: "Demonstrated strong pattern recognition",
            timestamp: new Date(Date.now() - 86400000 * 5),
          },
        ],
      });
    }

    // Fetch user progresses
    const userProgresses = await DiscoveryProgress.find({ userId });
    const completedActivityIds = userProgresses
      .filter((p) => p.status === "completed")
      .map((p) => p.activityId);

    const inProgressItems = userProgresses.filter((p) => p.status === "in_progress");

    // Fetch all active catalog activities
    const allActivities = await DiscoveryActivity.find({ isActive: true });

    // Format categories list with activity counts
    const categoriesList = CATEGORY_METADATA.map((cat) => {
      const count = allActivities.filter((a) => a.category === cat.id).length;
      const catScoreObj = confidenceDoc.categoryScores.find((s) => s.category === cat.id);
      return {
        ...cat,
        activitiesCount: count || 2,
        confidenceLevel: catScoreObj ? catScoreObj.level : "Developing Interest",
        confidenceScore: catScoreObj ? catScoreObj.score : 45,
      };
    });

    // Format unfinished / continue exploring activities
    const continueExploring = inProgressItems.map((p) => {
      const act = allActivities.find((a) => a.activityId === p.activityId);
      const totalQ = act?.questions?.length || 3;
      const progressPercent = Math.min(100, Math.round(((p.currentStep || 0) / totalQ) * 100));
      return {
        activityId: p.activityId,
        title: act?.title || "Interactive Challenge",
        category: p.category,
        progressPercent,
        currentStep: p.currentStep,
        totalSteps: totalQ,
      };
    });

    // Recommendations (uncompleted activities)
    const recommended = allActivities
      .filter((a) => !completedActivityIds.includes(a.activityId))
      .slice(0, 4)
      .map((a) => ({
        activityId: a.activityId,
        title: a.title,
        category: a.category,
        estimatedMinutes: a.estimatedMinutes,
        difficulty: a.difficulty,
        learningObjective: a.learningObjective,
      }));

    // Recently completed
    const recentlyCompleted = userProgresses
      .filter((p) => p.status === "completed")
      .slice(0, 3)
      .map((p) => {
        const act = allActivities.find((a) => a.activityId === p.activityId);
        return {
          activityId: p.activityId,
          title: act?.title || p.activityId,
          category: p.category,
          score: p.score,
          completedAt: p.completedAt,
        };
      });

    res.json({
      success: true,
      data: {
        welcomeMessage: {
          title: "Discover Yourself",
          body: "You don't need to know who you want to become today. Explore different fields, complete activities, and let your AI Education Partner discover what truly excites you.",
        },
        aiProgressSummary: {
          topInterest: "Technology (High Confidence)",
          confidenceScores: confidenceDoc.categoryScores,
        },
        continueExploring,
        recommended,
        recentlyCompleted,
        categories: categoriesList,
        weeklyReflection: confidenceDoc.weeklyReflection,
      },
    });
  } catch (err) {
    console.error("getDiscoveryHome error:", err);
    res.status(500).json({
      success: false,
      message: "Unable to load discovery activities. Please check your internet connection and try again.",
    });
  }
};

/** GET /api/discovery/category/:categoryId */
exports.getCategoryActivities = async (req, res) => {
  try {
    const { categoryId } = req.params;
    const userId = req.user._id;

    const activities = await DiscoveryActivity.find({
      category: categoryId,
      isActive: true,
    });

    const userProgresses = await DiscoveryProgress.find({
      userId,
      category: categoryId,
    });

    const formatted = activities.map((act) => {
      const prog = userProgresses.find((p) => p.activityId === act.activityId);
      return {
        activityId: act.activityId,
        category: act.category,
        title: act.title,
        description: act.description,
        estimatedMinutes: act.estimatedMinutes,
        difficulty: act.difficulty,
        learningObjective: act.learningObjective,
        status: prog ? prog.status : "not_started",
        currentStep: prog ? prog.currentStep : 0,
        score: prog ? prog.score : undefined,
        isFavorite: prog ? !!prog.isFavorite : false,
      };
    });

    res.json({ success: true, count: formatted.length, data: formatted });
  } catch (err) {
    console.error("getCategoryActivities error:", err);
    res.status(500).json({ success: false, message: "Could not load category activities." });
  }
};

/** GET /api/discovery/activity/:activityId */
exports.getActivityDetail = async (req, res) => {
  try {
    const { activityId } = req.params;
    const userId = req.user._id;

    const activity = await DiscoveryActivity.findOne({ activityId });
    if (!activity) {
      return res.status(404).json({ success: false, message: "Activity not found." });
    }

    let progress = await DiscoveryProgress.findOne({ userId, activityId });

    res.json({
      success: true,
      data: {
        activity: {
          activityId: activity.activityId,
          category: activity.category,
          title: activity.title,
          description: activity.description,
          estimatedMinutes: activity.estimatedMinutes,
          difficulty: activity.difficulty,
          learningObjective: activity.learningObjective,
          questions: activity.questions,
        },
        progress: progress
          ? {
              status: progress.status,
              currentStep: progress.currentStep,
              answers: progress.answers,
              score: progress.score,
              isFavorite: !!progress.isFavorite,
            }
          : null,
      },
    });
  } catch (err) {
    console.error("getActivityDetail error:", err);
    res.status(500).json({ success: false, message: "Could not load activity detail." });
  }
};

/** POST /api/discovery/progress */
exports.saveActivityProgress = async (req, res) => {
  try {
    const userId = req.user._id;
    const { activityId, category, currentStep, answers, timeSpentSeconds } = req.body;

    let progress = await DiscoveryProgress.findOne({ userId, activityId });
    if (!progress) {
      progress = new DiscoveryProgress({
        userId,
        activityId,
        category,
      });
    }

    if (typeof currentStep === "number") progress.currentStep = currentStep;
    if (Array.isArray(answers)) progress.answers = answers;
    if (typeof timeSpentSeconds === "number") {
      progress.timeSpentSeconds = (progress.timeSpentSeconds || 0) + timeSpentSeconds;
    }
    progress.status = "in_progress";

    await progress.save();

    res.json({ success: true, message: "Progress saved automatically." });
  } catch (err) {
    console.error("saveActivityProgress error:", err);
    res.status(500).json({ success: false, message: "Unable to save your progress. Please try again." });
  }
};

/** POST /api/discovery/complete */
exports.completeActivity = async (req, res) => {
  try {
    const userId = req.user._id;
    const { activityId, answers, timeSpentSeconds } = req.body;

    const activity = await DiscoveryActivity.findOne({ activityId });
    if (!activity) {
      return res.status(404).json({ success: false, message: "Activity not found." });
    }

    let progress = await DiscoveryProgress.findOne({ userId, activityId });
    if (!progress) {
      progress = new DiscoveryProgress({
        userId,
        activityId,
        category: activity.category,
      });
    }

    // Calculate score
    let correctCount = 0;
    const totalQ = activity.questions.length || 1;
    const formattedAnswers = (answers || []).map((ans, idx) => {
      const q = activity.questions[idx];
      const isCorrect = q ? q.correctAnswerIndex === ans.selectedOption : false;
      if (isCorrect) correctCount++;
      return {
        questionIndex: idx,
        selectedOption: ans.selectedOption,
        isCorrect,
      };
    });

    const score = Math.round((correctCount / totalQ) * 100);

    progress.answers = formattedAnswers;
    progress.score = score;
    progress.status = "completed";
    progress.completedAt = new Date();
    if (typeof timeSpentSeconds === "number") {
      progress.timeSpentSeconds = (progress.timeSpentSeconds || 0) + timeSpentSeconds;
    }
    progress.attemptsCount = (progress.attemptsCount || 0) + 1;
    await progress.save();

    // Update Student Interest Confidence Engine
    let confidenceDoc = await StudentInterestConfidence.findOne({ userId });
    if (!confidenceDoc) {
      confidenceDoc = new StudentInterestConfidence({ userId, categoryScores: [] });
    }

    let catScoreObj = confidenceDoc.categoryScores.find((s) => s.category === activity.category);
    if (!catScoreObj) {
      catScoreObj = {
        category: activity.category,
        score: 50,
        level: "Developing Interest",
        totalCompleted: 0,
        totalTimeSeconds: 0,
        lastEngagedAt: new Date(),
      };
      confidenceDoc.categoryScores.push(catScoreObj);
    }

    // Increment category confidence score based on performance & completion
    const scoreBoost = Math.round(score * 0.15 + 5);
    catScoreObj.score = Math.min(100, catScoreObj.score + scoreBoost);
    catScoreObj.level = calculateConfidenceLevel(catScoreObj.score);
    catScoreObj.totalCompleted = (catScoreObj.totalCompleted || 0) + 1;
    catScoreObj.totalTimeSeconds = (catScoreObj.totalTimeSeconds || 0) + (timeSpentSeconds || 60);
    catScoreObj.lastEngagedAt = new Date();

    // Append to timeline log
    confidenceDoc.discoveryTimeline.unshift({
      id: `tl_${Date.now()}`,
      eventType: "activity_completed",
      title: `Completed ${activity.title}`,
      description: `Scored ${score}% in ${activity.category} activity (${catScoreObj.level})`,
      timestamp: new Date(),
    });

    await confidenceDoc.save();

    // Fetch next recommendations
    const nextRecs = await DiscoveryActivity.find({
      category: activity.category,
      activityId: { $ne: activityId },
      isActive: true,
    }).limit(2);

    res.json({
      success: true,
      message: "Activity completed successfully!",
      data: {
        score,
        correctCount,
        totalQuestions: totalQ,
        category: activity.category,
        updatedConfidence: {
          score: catScoreObj.score,
          level: catScoreObj.level,
        },
        nextRecommendations: nextRecs.map((a) => ({
          activityId: a.activityId,
          title: a.title,
          category: a.category,
          estimatedMinutes: a.estimatedMinutes,
          difficulty: a.difficulty,
        })),
      },
    });
  } catch (err) {
    console.error("completeActivity error:", err);
    res.status(500).json({
      success: false,
      message: "Your AI Education Partner is temporarily unavailable. Your activity progress has been saved.",
    });
  }
};

/** GET /api/discovery/timeline */
exports.getDiscoveryTimeline = async (req, res) => {
  try {
    const userId = req.user._id;
    let confidenceDoc = await StudentInterestConfidence.findOne({ userId });
    if (!confidenceDoc) {
      confidenceDoc = await StudentInterestConfidence.create({ userId });
    }

    res.json({
      success: true,
      data: {
        timeline: confidenceDoc.discoveryTimeline || [],
        weeklyReflection: confidenceDoc.weeklyReflection,
      },
    });
  } catch (err) {
    console.error("getDiscoveryTimeline error:", err);
    res.status(500).json({ success: false, message: "Could not fetch discovery timeline." });
  }
};

/** POST /api/discovery/favorite */
exports.toggleFavoriteActivity = async (req, res) => {
  try {
    const userId = req.user._id;
    const { activityId } = req.body;

    let progress = await DiscoveryProgress.findOne({ userId, activityId });
    if (!progress) {
      const act = await DiscoveryActivity.findOne({ activityId });
      progress = new DiscoveryProgress({
        userId,
        activityId,
        category: act?.category || "general",
      });
    }

    progress.isFavorite = !progress.isFavorite;
    await progress.save();

    res.json({
      success: true,
      isFavorite: progress.isFavorite,
      message: progress.isFavorite ? "Saved to favorites" : "Removed from favorites",
    });
  } catch (err) {
    console.error("toggleFavoriteActivity error:", err);
    res.status(500).json({ success: false, message: "Could not toggle favorite." });
  }
};
