const AcademicPathwayCatalog = require("../../models/AcademicPathwayCatalog");
const StudentAcademicProfile = require("../../models/StudentAcademicProfile");
const CareerCatalog = require("../../models/CareerCatalog");

/** GET /api/academic-path/dashboard?careerId=xyz */
exports.getAcademicPathDashboard = async (req, res) => {
  try {
    const userId = req.user._id;
    let targetCareerId = req.query.careerId;

    let academicProfile = await StudentAcademicProfile.findOne({ userId });
    if (!academicProfile) {
      academicProfile = await StudentAcademicProfile.create({ userId });
    }

    if (!targetCareerId) {
      targetCareerId = academicProfile.targetCareerId || "software_engineer";
    } else {
      academicProfile.targetCareerId = targetCareerId;
      await academicProfile.save();
    }

    let catalog = await AcademicPathwayCatalog.findOne({ careerId: targetCareerId });
    if (!catalog) {
      // Fallback to software_engineer if specific catalog item not seeded
      catalog = await AcademicPathwayCatalog.findOne({ careerId: "software_engineer" });
    }

    const career = await CareerCatalog.findOne({ careerId: targetCareerId });
    const allCareers = await CareerCatalog.find({ isActive: true }).select("careerId title category");

    // Adapt timeline based on grade
    const level = academicProfile.currentAcademicLevel;
    let stageNote = "";
    if (level === "Below Class 10") {
      stageNote = "You don't need to choose your academic pathway yet. Continue exploring your interests and developing your skills. I'll help you when the time is right.";
    } else if (level.includes("Class 11") || level.includes("Class 12")) {
      stageNote = `You are currently in ${level}. We have tailored preparation pathways and bridge recommendations to maximize your entrance readiness.`;
    } else if (level === "College Student") {
      stageNote = "As a college student, focus on specialized skill certifications, open-source projects, hackathons, and high-impact internships.";
    }

    res.json({
      success: true,
      data: {
        academicLevel: level,
        stageNote,
        selectedCareer: {
          careerId: targetCareerId,
          title: career?.title || catalog?.careerTitle || "Software Engineer",
          category: career?.category || "technology",
        },
        availableCareers: allCareers,
        recommendedStreams: catalog?.recommendedStreams || [],
        pathways: catalog?.pathways || [],
        entranceExams: catalog?.entranceExams || [],
        timeline: catalog?.timeline || [],
        savedPathwayIds: academicProfile.savedPathwayIds || [],
        confirmedPathwayId: academicProfile.confirmedPathwayId || null,
        aiAcademicGuidance: academicProfile.aiAcademicGuidance,
      },
    });
  } catch (err) {
    console.error("getAcademicPathDashboard error:", err);
    res.status(500).json({
      success: false,
      message: "Unable to load your academic pathway recommendations. Please try again.",
    });
  }
};

/** POST /api/academic-path/save-pathway */
exports.saveAcademicPathway = async (req, res) => {
  try {
    const userId = req.user._id;
    const { pathwayId } = req.body;

    let profile = await StudentAcademicProfile.findOne({ userId });
    if (!profile) {
      profile = new StudentAcademicProfile({ userId });
    }

    const idx = profile.savedPathwayIds.indexOf(pathwayId);
    let isSaved = false;
    if (idx >= 0) {
      profile.savedPathwayIds.splice(idx, 1);
      isSaved = false;
    } else {
      profile.savedPathwayIds.push(pathwayId);
      isSaved = true;
    }

    await profile.save();

    res.json({
      success: true,
      isSaved,
      message: isSaved ? "Pathway saved to your profile!" : "Pathway removed from saved list.",
    });
  } catch (err) {
    console.error("saveAcademicPathway error:", err);
    res.status(500).json({ success: false, message: "Could not save pathway." });
  }
};

/** POST /api/academic-path/confirm-pathway */
exports.confirmAcademicPathway = async (req, res) => {
  try {
    const userId = req.user._id;
    const { pathwayId, careerId } = req.body;

    let profile = await StudentAcademicProfile.findOne({ userId });
    if (!profile) {
      profile = new StudentAcademicProfile({ userId });
    }

    profile.confirmedPathwayId = pathwayId;
    if (careerId) profile.targetCareerId = careerId;
    profile.confirmedAt = new Date();
    await profile.save();

    res.json({
      success: true,
      message: "Academic pathway confirmed! Personalized Career Journey activated.",
      data: {
        confirmedPathwayId: profile.confirmedPathwayId,
        targetCareerId: profile.targetCareerId,
      },
    });
  } catch (err) {
    console.error("confirmAcademicPathway error:", err);
    res.status(500).json({ success: false, message: "Could not confirm pathway." });
  }
};

/** GET /api/academic-path/compare?pathwayIds=p1,p2 */
exports.comparePathways = async (req, res) => {
  try {
    const rawIds = String(req.query.pathwayIds || "").split(",").map((s) => s.trim()).filter(Boolean);
    const pathwayIds = rawIds.slice(0, 4);

    const catalogs = await AcademicPathwayCatalog.find({ isActive: true });
    let matchedPathways = [];

    catalogs.forEach((cat) => {
      cat.pathways.forEach((p) => {
        if (pathwayIds.includes(p.pathwayId)) {
          matchedPathways.push({
            ...p.toObject(),
            careerTitle: cat.careerTitle,
            primaryStream: cat.recommendedStreams[0]?.streamName || "Science",
          });
        }
      });
    });

    res.json({ success: true, count: matchedPathways.length, data: matchedPathways });
  } catch (err) {
    console.error("comparePathways error:", err);
    res.status(500).json({ success: false, message: "Could not compare pathways." });
  }
};

/** POST /api/academic-path/update-level */
exports.updateAcademicLevel = async (req, res) => {
  try {
    const userId = req.user._id;
    const { academicLevel } = req.body;

    let profile = await StudentAcademicProfile.findOne({ userId });
    if (!profile) {
      profile = new StudentAcademicProfile({ userId });
    }

    profile.currentAcademicLevel = academicLevel;
    await profile.save();

    res.json({
      success: true,
      message: "Academic level updated successfully!",
      data: { currentAcademicLevel: profile.currentAcademicLevel },
    });
  } catch (err) {
    console.error("updateAcademicLevel error:", err);
    res.status(500).json({ success: false, message: "Could not update academic level." });
  }
};
