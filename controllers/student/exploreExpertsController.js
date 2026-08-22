const IndustryExpert = require("../../models/IndustryExpert");
const ExpertPost = require("../../models/ExpertPost");
const StudentExpertInteractions = require("../../models/StudentExpertInteractions");
const StudentAcademicProfile = require("../../models/StudentAcademicProfile");

/** GET /api/explore-experts/dashboard */
exports.getExploreExpertsDashboard = async (req, res) => {
  try {
    const userId = req.user._id;

    let interactions = await StudentExpertInteractions.findOne({ userId });
    if (!interactions) {
      interactions = await StudentExpertInteractions.create({ userId });
    }

    const academicProfile = await StudentAcademicProfile.findOne({ userId });

    // Fetch verified experts
    const verifiedExperts = await IndustryExpert.find({
      verificationStatus: { $in: ["Verified", "Pending"] }, // Include verified and pending fallback
    }).sort({ createdAt: -1 });

    const recommendedExperts = verifiedExperts.map((e) => {
      let matchScore = 88;
      let reason = `Based on your goal of pursuing ${e.primaryExpertise || e.industry}, ${e.fullName} offers ${e.yearsOfExperience} years of hands-on industry experience at ${e.company} and regularly shares career guidance.`;

      if (e.yearsOfExperience >= 8) matchScore += 6;
      if (e.linkedInUrl) matchScore += 3;

      return {
        _id: e._id,
        fullName: e.fullName,
        headline: e.headline || `${e.jobTitle} at ${e.company}`,
        company: e.company,
        jobTitle: e.jobTitle,
        industry: e.industry,
        primaryExpertise: e.primaryExpertise,
        yearsOfExperience: e.yearsOfExperience,
        city: e.city,
        state: e.state,
        profilePhoto: e.profilePhoto,
        sessionPrice30Min: e.sessionPrice30Min || 500,
        isFreeSessionAvailable: e.isFreeSessionAvailable || false,
        aiMatchScore: Math.min(99, matchScore),
        aiReason: reason,
      };
    });

    const savedExperts = verifiedExperts.filter((e) => interactions.savedExpertIds.includes(e._id));

    res.json({
      success: true,
      data: {
        recommendedExperts,
        savedExperts,
        savedIds: interactions.savedExpertIds,
      },
    });
  } catch (err) {
    console.error("getExploreExpertsDashboard error:", err);
    res.status(500).json({ success: false, message: "Unable to load experts dashboard." });
  }
};

/** GET /api/explore-experts/browse */
exports.browseExperts = async (req, res) => {
  try {
    const { industry, expertise, search } = req.query || {};
    const query = { verificationStatus: { $in: ["Verified", "Pending"] } };

    if (industry && industry !== "All") query.industry = new RegExp(industry.trim(), "i");
    if (expertise && expertise !== "All") query.primaryExpertise = new RegExp(expertise.trim(), "i");

    if (search) {
      const regex = new RegExp(search.trim(), "i");
      query.$or = [
        { fullName: regex },
        { jobTitle: regex },
        { company: regex },
        { industry: regex },
        { primaryExpertise: regex },
      ];
    }

    const experts = await IndustryExpert.find(query).sort({ createdAt: -1 });

    res.json({
      success: true,
      count: experts.length,
      data: experts,
    });
  } catch (err) {
    console.error("browseExperts error:", err);
    res.status(500).json({ success: false, message: "Could not browse experts." });
  }
};

/** POST /api/explore-experts/toggle-save */
exports.toggleSaveExpert = async (req, res) => {
  try {
    const userId = req.user._id;
    const { expertId } = req.body;

    let interactions = await StudentExpertInteractions.findOne({ userId });
    if (!interactions) {
      interactions = new StudentExpertInteractions({ userId });
    }

    const idx = interactions.savedExpertIds.indexOf(expertId);
    let isSaved = false;

    if (idx >= 0) {
      interactions.savedExpertIds.splice(idx, 1);
      isSaved = false;
    } else {
      interactions.savedExpertIds.push(expertId);
      isSaved = true;
    }

    await interactions.save();

    res.json({
      success: true,
      isSaved,
      message: isSaved ? "Industry Expert saved to your bookmarks!" : "Industry Expert removed from saved list.",
    });
  } catch (err) {
    console.error("toggleSaveExpert error:", err);
    res.status(500).json({ success: false, message: "Could not bookmark expert." });
  }
};

/** GET /api/explore-experts/detail/:expertId */
exports.getPublicExpertDetailWithFeed = async (req, res) => {
  try {
    const { expertId } = req.params;
    const userId = req.user?._id;

    const expert = await IndustryExpert.findById(expertId);
    if (!expert) {
      return res.status(404).json({ success: false, message: "Expert not found" });
    }

    // Increment profile views count
    expert.profileViewsCount = (expert.profileViewsCount || 0) + 1;
    await expert.save();

    // Record recently viewed for student
    if (userId) {
      let interactions = await StudentExpertInteractions.findOne({ userId });
      if (interactions) {
        const idx = interactions.recentlyViewedExpertIds.indexOf(expertId);
        if (idx >= 0) interactions.recentlyViewedExpertIds.splice(idx, 1);
        interactions.recentlyViewedExpertIds.unshift(expertId);
        if (interactions.recentlyViewedExpertIds.length > 10) interactions.recentlyViewedExpertIds.pop();
        await interactions.save();
      }
    }

    // Fetch published community posts by this expert
    const communityPosts = await ExpertPost.find({ expertId }).sort({ publishedAt: -1, createdAt: -1 });

    res.json({
      success: true,
      data: {
        expert,
        communityPosts,
      },
    });
  } catch (err) {
    console.error("getPublicExpertDetailWithFeed error:", err);
    res.status(500).json({ success: false, message: "Could not fetch expert profile." });
  }
};
