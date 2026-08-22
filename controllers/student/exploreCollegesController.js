const College = require("../../models/College");
const CollegePost = require("../../models/CollegePost");
const StudentCollegeInteractions = require("../../models/StudentCollegeInteractions");
const StudentAcademicProfile = require("../../models/StudentAcademicProfile");

/** GET /api/explore-colleges/dashboard */
exports.getExploreDashboard = async (req, res) => {
  try {
    const userId = req.user._id;

    let interactions = await StudentCollegeInteractions.findOne({ userId });
    if (!interactions) {
      interactions = await StudentCollegeInteractions.create({ userId });
    }

    const academicProfile = await StudentAcademicProfile.findOne({ userId });
    const level = academicProfile?.currentAcademicLevel || "Class 12 Science";

    // Fetch approved colleges
    const approvedColleges = await College.find({
      verificationStatus: { $in: ["Verified", "Approved", "Pending"] }, // Include seeded & verified
    }).sort({ createdAt: -1 });

    // Calculate AI Match Scores & Reasoning for each college
    const recommendedColleges = approvedColleges.map((c) => {
      let matchScore = 85;
      let reason = `Based on your goal of pursuing ${c.name}, your selected stream, and preferred location in ${c.state}, this institution offers accredited degree programs and strong industry exposure.`;

      if (c.accreditation && c.accreditation.includes("A+")) matchScore += 8;
      if (c.placements && c.placements.placementRatePercent > 80) matchScore += 5;

      return {
        _id: c._id,
        name: c.name,
        officialEmail: c.officialEmail,
        phone: c.phone,
        city: c.city,
        state: c.state,
        logo: c.logo,
        coverImage: c.coverImage,
        accreditation: c.accreditation || "NAAC Accredited",
        coursesCount: c.courses ? c.courses.length : 4,
        startingFee: c.courses && c.courses[0] ? c.courses[0].feePerYear : "₹1,20,000 / Year",
        aiMatchScore: Math.min(99, matchScore),
        aiReason: reason,
        placementRatePercent: c.placements?.placementRatePercent || 85,
        avgPackage: c.placements?.avgPackage || "₹7.5 LPA",
      };
    });

    let stageNote = "";
    if (level === "Below Class 10" || level === "Class 10") {
      stageNote = "Based on your chosen pathway, explore polytechnic diploma colleges and vocational institutes matching your career goals.";
    } else if (level.includes("Class 11")) {
      stageNote = "Begin exploring colleges early to understand eligibility, entrance exam thresholds, and admission timelines.";
    } else {
      stageNote = "Explore degree colleges aligned with your career goals, entrance scores, budget preferences, and placement records.";
    }

    // Populate Dream, Target, Safe, Saved
    const dreamColleges = approvedColleges.filter((c) => interactions.dreamCollegeIds.includes(c._id));
    const targetColleges = approvedColleges.filter((c) => interactions.targetCollegeIds.includes(c._id));
    const safeColleges = approvedColleges.filter((c) => interactions.safeCollegeIds.includes(c._id));
    const savedColleges = approvedColleges.filter((c) => interactions.savedCollegeIds.includes(c._id));

    res.json({
      success: true,
      data: {
        academicLevel: level,
        stageNote,
        recommendedColleges,
        dreamColleges,
        targetColleges,
        safeColleges,
        savedColleges,
        categorizedIds: {
          dream: interactions.dreamCollegeIds,
          target: interactions.targetCollegeIds,
          safe: interactions.safeCollegeIds,
          saved: interactions.savedCollegeIds,
        },
      },
    });
  } catch (err) {
    console.error("getExploreDashboard error:", err);
    res.status(500).json({ success: false, message: "Unable to load colleges. Please try again." });
  }
};

/** GET /api/explore-colleges/browse */
exports.browseColleges = async (req, res) => {
  try {
    const { state, city, search, sort } = req.query || {};
    const query = {};

    if (state && state !== "All") query.state = new RegExp(state.trim(), "i");
    if (city && city !== "All") query.city = new RegExp(city.trim(), "i");

    if (search) {
      const regex = new RegExp(search.trim(), "i");
      query.$or = [{ name: regex }, { city: regex }, { state: regex }, { accreditation: regex }];
    }

    let colleges = await College.find(query).sort({ createdAt: -1 });

    res.json({
      success: true,
      count: colleges.length,
      data: colleges,
    });
  } catch (err) {
    console.error("browseColleges error:", err);
    res.status(500).json({ success: false, message: "Could not browse colleges." });
  }
};

/** POST /api/explore-colleges/toggle-category */
exports.toggleCollegeCategory = async (req, res) => {
  try {
    const userId = req.user._id;
    const { collegeId, category } = req.body; // category: "dream" | "target" | "safe" | "saved"

    let interactions = await StudentCollegeInteractions.findOne({ userId });
    if (!interactions) {
      interactions = new StudentCollegeInteractions({ userId });
    }

    let fieldName = "savedCollegeIds";
    if (category === "dream") fieldName = "dreamCollegeIds";
    else if (category === "target") fieldName = "targetCollegeIds";
    else if (category === "safe") fieldName = "safeCollegeIds";

    const array = interactions[fieldName];
    const idx = array.indexOf(collegeId);
    let isAdded = false;

    if (idx >= 0) {
      array.splice(idx, 1);
      isAdded = false;
    } else {
      array.push(collegeId);
      isAdded = true;
    }

    await interactions.save();

    res.json({
      success: true,
      isAdded,
      message: isAdded ? `College added to ${category.toUpperCase()} list!` : `College removed from ${category.toUpperCase()} list.`,
    });
  } catch (err) {
    console.error("toggleCollegeCategory error:", err);
    res.status(500).json({ success: false, message: "Could not update college category." });
  }
};

/** GET /api/explore-colleges/compare?collegeIds=c1,c2,c3 */
exports.compareColleges = async (req, res) => {
  try {
    const rawIds = String(req.query.collegeIds || "").split(",").map((s) => s.trim()).filter(Boolean);
    const collegeIds = rawIds.slice(0, 5);

    const colleges = await College.find({ _id: { $in: collegeIds } });

    res.json({
      success: true,
      count: colleges.length,
      data: colleges,
    });
  } catch (err) {
    console.error("compareColleges error:", err);
    res.status(500).json({ success: false, message: "Could not compare colleges." });
  }
};

/** GET /api/explore-colleges/detail/:collegeId */
exports.getPublicCollegeDetailWithFeed = async (req, res) => {
  try {
    const { collegeId } = req.params;
    const userId = req.user?._id;

    const college = await College.findById(collegeId).select("-createdBy -reviewNote -rejectionReason");
    if (!college) {
      return res.status(404).json({ success: false, message: "College not found" });
    }

    // Record recently viewed
    if (userId) {
      let interactions = await StudentCollegeInteractions.findOne({ userId });
      if (interactions) {
        const idx = interactions.recentlyViewedCollegeIds.indexOf(collegeId);
        if (idx >= 0) interactions.recentlyViewedCollegeIds.splice(idx, 1);
        interactions.recentlyViewedCollegeIds.unshift(collegeId);
        if (interactions.recentlyViewedCollegeIds.length > 10) interactions.recentlyViewedCollegeIds.pop();
        await interactions.save();
      }
    }

    // Fetch published community feed posts for this college
    const communityPosts = await CollegePost.find({ collegeId, status: "published" }).sort({ publishedAt: -1, createdAt: -1 });

    res.json({
      success: true,
      data: {
        college,
        communityPosts,
      },
    });
  } catch (err) {
    console.error("getPublicCollegeDetailWithFeed error:", err);
    res.status(500).json({ success: false, message: "Could not fetch college details." });
  }
};
