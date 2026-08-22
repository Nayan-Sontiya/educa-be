const CareerCatalog = require("../../models/CareerCatalog");
const StudentCareerProfile = require("../../models/StudentCareerProfile");
const StudentInterestConfidence = require("../../models/StudentInterestConfidence");
const DiscoveryProgress = require("../../models/DiscoveryProgress");

/** Helper: Generate AI recommendation reason based on behavioral data */
function generateRecommendationReason(career, confidenceDoc) {
  const catScore = confidenceDoc?.categoryScores?.find(
    (s) => s.category === career.category
  );
  if (catScore && catScore.level === "High Confidence") {
    return `You consistently enjoy ${career.category} logic, problem-solving, and high-performance activities (${catScore.score}% confidence). Exploring this career will help you test your long-term aspirations.`;
  }
  if (catScore && catScore.level === "Medium Confidence") {
    return `Your recent behavioral evidence shows solid performance and growing curiosity in ${career.category} (${catScore.score}% confidence).`;
  }
  return `Based on your academic profile and exploration patterns, this career offers strong alignment with your problem-solving capabilities.`;
}

/** GET /api/career-fit/dashboard */
exports.getCareerFitDashboard = async (req, res) => {
  try {
    const userId = req.user._id;

    let careerProfile = await StudentCareerProfile.findOne({ userId });
    if (!careerProfile) {
      careerProfile = await StudentCareerProfile.create({ userId });
    }

    const confidenceDoc = await StudentInterestConfidence.findOne({ userId });
    const userProgresses = await DiscoveryProgress.find({ userId, status: "completed" });

    // Check if user has sufficient data (at least 1 activity completed or initialized score)
    const hasData = userProgresses.length > 0 || (confidenceDoc && confidenceDoc.categoryScores.length > 0);

    const allCareers = await CareerCatalog.find({ isActive: true });

    // Format AI Recommended Careers
    const aiRecommended = allCareers.slice(0, 4).map((c) => ({
      careerId: c.careerId,
      title: c.title,
      category: c.category,
      shortDescription: c.shortDescription,
      streamRequirements: c.streamRequirements,
      aiRecommendationReason: generateRecommendationReason(c, confidenceDoc),
      recommendedNextStep: "Try the 5-min Career Experience Preview",
      isShortlisted: careerProfile.shortlistedCareerIds.includes(c.careerId),
      hasStartedJourney: careerProfile.startedCareerJourneys.includes(c.careerId),
    }));

    // Careers based on Interests
    const interestBased = allCareers
      .filter((c) => ["technology", "business", "design"].includes(c.category))
      .slice(0, 3)
      .map((c) => ({
        careerId: c.careerId,
        title: c.title,
        category: c.category,
        shortDescription: c.shortDescription,
        streamRequirements: c.streamRequirements,
        isShortlisted: careerProfile.shortlistedCareerIds.includes(c.careerId),
      }));

    // Careers based on Strengths
    const strengthBased = allCareers
      .filter((c) => ["science", "mathematics", "communication"].includes(c.category))
      .slice(0, 3)
      .map((c) => ({
        careerId: c.careerId,
        title: c.title,
        category: c.category,
        shortDescription: c.shortDescription,
        streamRequirements: c.streamRequirements,
        isShortlisted: careerProfile.shortlistedCareerIds.includes(c.careerId),
      }));

    // Shortlisted Careers
    const shortlisted = allCareers
      .filter((c) => careerProfile.shortlistedCareerIds.includes(c.careerId))
      .map((c) => ({
        careerId: c.careerId,
        title: c.title,
        category: c.category,
        shortDescription: c.shortDescription,
        streamRequirements: c.streamRequirements,
        hasStartedJourney: careerProfile.startedCareerJourneys.includes(c.careerId),
      }));

    // Recently Explored
    const recentlyExplored = allCareers
      .filter((c) => careerProfile.recentlyExploredCareerIds.includes(c.careerId))
      .slice(0, 3)
      .map((c) => ({
        careerId: c.careerId,
        title: c.title,
        category: c.category,
        shortDescription: c.shortDescription,
      }));

    res.json({
      success: true,
      hasSufficientData: hasData,
      data: {
        aiRecommended,
        interestBased,
        strengthBased,
        shortlisted,
        recentlyExplored,
        aiCareerInsights: careerProfile.aiCareerInsights,
        startedJourneys: careerProfile.startedCareerJourneys,
      },
    });
  } catch (err) {
    console.error("getCareerFitDashboard error:", err);
    res.status(500).json({
      success: false,
      message: "Unable to load career recommendations. Please try again.",
    });
  }
};

/** GET /api/career-fit/detail/:careerId */
exports.getCareerDetail = async (req, res) => {
  try {
    const { careerId } = req.params;
    const userId = req.user._id;

    const career = await CareerCatalog.findOne({ careerId });
    if (!career) {
      return res.status(404).json({ success: false, message: "Career path not found." });
    }

    let careerProfile = await StudentCareerProfile.findOne({ userId });
    if (!careerProfile) {
      careerProfile = new StudentCareerProfile({ userId });
    }

    // Add to recently explored if not present
    if (!careerProfile.recentlyExploredCareerIds.includes(careerId)) {
      careerProfile.recentlyExploredCareerIds.unshift(careerId);
      if (careerProfile.recentlyExploredCareerIds.length > 10) {
        careerProfile.recentlyExploredCareerIds.pop();
      }
      await careerProfile.save();
    }

    // Fetch related careers
    const relatedCareers = await CareerCatalog.find({
      careerId: { $in: career.relatedCareerIds || [] },
    }).select("careerId title category shortDescription");

    res.json({
      success: true,
      data: {
        career,
        relatedCareers,
        isShortlisted: careerProfile.shortlistedCareerIds.includes(careerId),
        hasStartedJourney: careerProfile.startedCareerJourneys.includes(careerId),
        hasCompletedPreview: careerProfile.previewAttempts.some(
          (p) => p.careerId === careerId
        ),
      },
    });
  } catch (err) {
    console.error("getCareerDetail error:", err);
    res.status(500).json({ success: false, message: "Could not fetch career details." });
  }
};

/** POST /api/career-fit/shortlist */
exports.toggleShortlistCareer = async (req, res) => {
  try {
    const userId = req.user._id;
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

/** POST /api/career-fit/preview/complete */
exports.completeCareerPreview = async (req, res) => {
  try {
    const userId = req.user._id;
    const { careerId, answers } = req.body;

    const career = await CareerCatalog.findOne({ careerId });
    if (!career || !career.previewChallenge) {
      return res.status(404).json({ success: false, message: "Preview challenge not found." });
    }

    const questions = career.previewChallenge.questions || [];
    let correctCount = 0;
    (answers || []).forEach((ans, idx) => {
      if (questions[idx] && questions[idx].correctAnswerIndex === ans.selectedOption) {
        correctCount++;
      }
    });

    const score = Math.round((correctCount / (questions.length || 1)) * 100);

    let careerProfile = await StudentCareerProfile.findOne({ userId });
    if (!careerProfile) {
      careerProfile = new StudentCareerProfile({ userId });
    }

    careerProfile.previewAttempts.push({
      careerId,
      score,
      completedAt: new Date(),
    });

    await careerProfile.save();

    res.json({
      success: true,
      message: "Career preview completed successfully!",
      data: {
        score,
        correctCount,
        totalQuestions: questions.length,
        feedback:
          score >= 70
            ? "Excellent problem-solving alignment! You demonstrated high potential for this career."
            : "Good effort! Further exploration will help refine your understanding of this field.",
      },
    });
  } catch (err) {
    console.error("completeCareerPreview error:", err);
    res.status(500).json({ success: false, message: "Could not complete preview challenge." });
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
    const userId = req.user._id;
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
