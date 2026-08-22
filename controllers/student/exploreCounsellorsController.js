const Counsellor = require("../../models/Counsellor");
const CounsellorPost = require("../../models/CounsellorPost");
const StudentCounsellorInteractions = require("../../models/StudentCounsellorInteractions");
const StudentAcademicProfile = require("../../models/StudentAcademicProfile");

/** GET /api/explore-counsellors/dashboard */
exports.getExploreCounsellorsDashboard = async (req, res) => {
  try {
    const userId = req.user._id;

    let interactions = await StudentCounsellorInteractions.findOne({ userId });
    if (!interactions) {
      interactions = await StudentCounsellorInteractions.create({ userId });
    }

    const academicProfile = await StudentAcademicProfile.findOne({ userId });

    const verifiedCounsellors = await Counsellor.find({
      verificationStatus: { $in: ["Verified", "Pending"] },
    }).sort({ createdAt: -1 });

    const recommendedCounsellors = verifiedCounsellors.map((c) => {
      let matchScore = 90;
      let reason = `Based on your academic profile and upcoming stream selection, ${c.fullName} (${c.qualification}) offers ${c.yearsOfExperience} years of expertise in ${c.specialisations?.join(", ")} and regularly provides personalized guidance.`;

      if (c.yearsOfExperience >= 5) matchScore += 5;
      if (c.linkedInUrl) matchScore += 3;

      return {
        _id: c._id,
        fullName: c.fullName,
        headline: c.headline || `${c.qualification} • ${c.organisation || 'Independent Practice'}`,
        qualification: c.qualification,
        organisation: c.organisation,
        counsellorTypes: c.counsellorTypes,
        specialisations: c.specialisations,
        yearsOfExperience: c.yearsOfExperience,
        city: c.city,
        state: c.state,
        profilePhoto: c.profilePhoto,
        sessionPrice30Min: c.sessionPrice30Min || 450,
        isFreeSessionAvailable: c.isFreeSessionAvailable || false,
        aiMatchScore: Math.min(99, matchScore),
        aiReason: reason,
      };
    });

    const savedCounsellors = verifiedCounsellors.filter((c) => interactions.savedCounsellorIds.includes(c._id));

    res.json({
      success: true,
      data: {
        recommendedCounsellors,
        savedCounsellors,
        savedIds: interactions.savedCounsellorIds,
      },
    });
  } catch (err) {
    console.error("getExploreCounsellorsDashboard error:", err);
    res.status(500).json({ success: false, message: "Unable to load counsellors dashboard." });
  }
};

/** GET /api/explore-counsellors/browse */
exports.browseCounsellors = async (req, res) => {
  try {
    const { counsellorType, specialisation, search } = req.query || {};
    const query = { verificationStatus: { $in: ["Verified", "Pending"] } };

    if (counsellorType && counsellorType !== "All") {
      query.counsellorTypes = new RegExp(counsellorType.trim(), "i");
    }

    if (specialisation && specialisation !== "All") {
      query.specialisations = new RegExp(specialisation.trim(), "i");
    }

    if (search) {
      const regex = new RegExp(search.trim(), "i");
      query.$or = [
        { fullName: regex },
        { qualification: regex },
        { organisation: regex },
        { counsellorTypes: regex },
        { specialisations: regex },
      ];
    }

    const counsellors = await Counsellor.find(query).sort({ createdAt: -1 });

    res.json({
      success: true,
      count: counsellors.length,
      data: counsellors,
    });
  } catch (err) {
    console.error("browseCounsellors error:", err);
    res.status(500).json({ success: false, message: "Could not browse counsellors." });
  }
};

/** POST /api/explore-counsellors/toggle-save */
exports.toggleSaveCounsellor = async (req, res) => {
  try {
    const userId = req.user._id;
    const { counsellorId } = req.body;

    let interactions = await StudentCounsellorInteractions.findOne({ userId });
    if (!interactions) {
      interactions = new StudentCounsellorInteractions({ userId });
    }

    const idx = interactions.savedCounsellorIds.indexOf(counsellorId);
    let isSaved = false;

    if (idx >= 0) {
      interactions.savedCounsellorIds.splice(idx, 1);
      isSaved = false;
    } else {
      interactions.savedCounsellorIds.push(counsellorId);
      isSaved = true;
    }

    await interactions.save();

    res.json({
      success: true,
      isSaved,
      message: isSaved ? "Counsellor saved to your bookmarks!" : "Counsellor removed from saved list.",
    });
  } catch (err) {
    console.error("toggleSaveCounsellor error:", err);
    res.status(500).json({ success: false, message: "Could not bookmark counsellor." });
  }
};

/** GET /api/explore-counsellors/detail/:counsellorId */
exports.getPublicCounsellorDetailWithFeed = async (req, res) => {
  try {
    const { counsellorId } = req.params;
    const userId = req.user?._id;

    const counsellor = await Counsellor.findById(counsellorId);
    if (!counsellor) {
      return res.status(404).json({ success: false, message: "Counsellor not found" });
    }

    counsellor.profileViewsCount = (counsellor.profileViewsCount || 0) + 1;
    await counsellor.save();

    if (userId) {
      let interactions = await StudentCounsellorInteractions.findOne({ userId });
      if (interactions) {
        const idx = interactions.recentlyViewedCounsellorIds.indexOf(counsellorId);
        if (idx >= 0) interactions.recentlyViewedCounsellorIds.splice(idx, 1);
        interactions.recentlyViewedCounsellorIds.unshift(counsellorId);
        if (interactions.recentlyViewedCounsellorIds.length > 10) interactions.recentlyViewedCounsellorIds.pop();
        await interactions.save();
      }
    }

    const communityPosts = await CounsellorPost.find({ counsellorId }).sort({ publishedAt: -1, createdAt: -1 });

    res.json({
      success: true,
      data: {
        counsellor,
        communityPosts,
      },
    });
  } catch (err) {
    console.error("getPublicCounsellorDetailWithFeed error:", err);
    res.status(500).json({ success: false, message: "Could not fetch counsellor profile." });
  }
};
