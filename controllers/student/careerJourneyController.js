const CareerJourneyMission = require("../../models/CareerJourneyMission");
const StudentCareerJourney = require("../../models/StudentCareerJourney");
const CareerCatalog = require("../../models/CareerCatalog");

const DEFAULT_STAGES = [
  "Foundation",
  "Programming Logic",
  "HTML & Web Basics",
  "CSS & Styling",
  "JavaScript Core",
  "React Framework",
  "Backend & APIs",
  "Databases",
  "Projects",
  "AI Portfolio",
  "Interview Prep",
  "Career Readiness",
];

/** GET /api/career-journey/dashboard?careerId=xyz */
exports.getJourneyDashboard = async (req, res) => {
  try {
    const userId = req.user._id;
    let careerId = req.query.careerId || "software_engineer";

    let journey = await StudentCareerJourney.findOne({ userId, careerId });
    if (!journey) {
      // Find first mission for this career
      const firstMission = await CareerJourneyMission.findOne({ careerId }).sort({ order: 1 });

      journey = await StudentCareerJourney.create({
        userId,
        careerId,
        currentMissionId: firstMission ? firstMission.missionId : "se_mission_1",
        completedMissionIds: [],
        skillsProgress: [
          { skillName: "Problem Solving", level: "Developing", points: 45 },
          { skillName: "Algorithm Logic", level: "Beginner", points: 30 },
          { skillName: "Web Foundations", level: "Beginner", points: 20 },
        ],
        weeklyGoals: [
          { title: "Complete two missions", isCompleted: false },
          { title: "Improve one core skill", isCompleted: false },
          { title: "Publish one project milestone", isCompleted: false },
        ],
        milestones: [
          { id: "m_1", title: "Started Career Journey", description: "Enrolled in AI Career Mission", unlockedAt: new Date() },
        ],
      });
    }

    const career = await CareerCatalog.findOne({ careerId });
    const allMissions = await CareerJourneyMission.find({ careerId, isActive: true }).sort({ order: 1 });

    let currentMission = allMissions.find((m) => m.missionId === journey.currentMissionId);
    if (!currentMission && allMissions.length > 0) {
      currentMission = allMissions[0];
    }

    // Format roadmap stepper
    const roadmap = allMissions.map((m) => ({
      missionId: m.missionId,
      order: m.order,
      stage: m.stage,
      missionName: m.missionName,
      isCompleted: journey.completedMissionIds.includes(m.missionId),
      isCurrent: m.missionId === journey.currentMissionId,
    }));

    res.json({
      success: true,
      data: {
        journeyId: journey._id,
        careerId: journey.careerId,
        careerTitle: career?.title || "Software Engineer",
        status: journey.status,
        journeyProgressPercent: journey.journeyProgressPercent,
        currentMission: currentMission
          ? {
              missionId: currentMission.missionId,
              stage: currentMission.stage,
              missionName: currentMission.missionName,
              objective: currentMission.objective,
              whyItMatters: currentMission.whyItMatters,
              estimatedMinutes: currentMission.estimatedMinutes,
              difficulty: currentMission.difficulty,
              skillsDeveloped: currentMission.skillsDeveloped,
              rewardBadge: currentMission.rewardBadge,
            }
          : null,
        roadmap,
        dailyTask: journey.dailyTask,
        weeklyGoals: journey.weeklyGoals,
        skillsProgress: journey.skillsProgress,
        earnedBadges: journey.earnedBadges,
        portfolioProjects: journey.portfolioProjects,
        milestones: journey.milestones,
        weeklyReflection: journey.weeklyReflection,
        aiCoachMessage: journey.aiCoachMessage,
      },
    });
  } catch (err) {
    console.error("getJourneyDashboard error:", err);
    res.status(500).json({
      success: false,
      message: "Unable to load your Career Journey. Please try again.",
    });
  }
};

/** GET /api/career-journey/mission/:missionId */
exports.getMissionDetail = async (req, res) => {
  try {
    const { missionId } = req.params;
    const mission = await CareerJourneyMission.findOne({ missionId });
    if (!mission) {
      return res.status(404).json({ success: false, message: "Mission not found." });
    }

    res.json({
      success: true,
      data: mission,
    });
  } catch (err) {
    console.error("getMissionDetail error:", err);
    res.status(500).json({ success: false, message: "Could not fetch mission details." });
  }
};

/** POST /api/career-journey/complete-mission */
exports.completeMission = async (req, res) => {
  try {
    const userId = req.user._id;
    const { missionId, answers } = req.body;

    const mission = await CareerJourneyMission.findOne({ missionId });
    if (!mission) {
      return res.status(404).json({ success: false, message: "Mission not found." });
    }

    let journey = await StudentCareerJourney.findOne({ userId, careerId: mission.careerId });
    if (!journey) {
      journey = new StudentCareerJourney({ userId, careerId: mission.careerId });
    }

    // Evaluate answers
    let correctCount = 0;
    const questions = mission.questions || [];
    (answers || []).forEach((ans, idx) => {
      if (questions[idx] && questions[idx].correctAnswerIndex === ans.selectedOption) {
        correctCount++;
      }
    });
    const score = Math.round((correctCount / (questions.length || 1)) * 100);

    // Add to completed missions
    if (!journey.completedMissionIds.includes(missionId)) {
      journey.completedMissionIds.push(missionId);
    }

    // Unlock Reward Badge
    if (mission.rewardBadge && mission.rewardBadge.name) {
      const exists = journey.earnedBadges.some((b) => b.badgeId === mission.rewardBadge.badgeId);
      if (!exists) {
        journey.earnedBadges.push({
          badgeId: mission.rewardBadge.badgeId || `badge_${Date.now()}`,
          name: mission.rewardBadge.name,
          icon: mission.rewardBadge.icon || "medal",
          unlockedAt: new Date(),
        });
      }
    }

    // Add Portfolio Project if artifact exists
    if (mission.projectArtifact && mission.projectArtifact.title) {
      const projExists = journey.portfolioProjects.some((p) => p.title === mission.projectArtifact.title);
      if (!projExists) {
        journey.portfolioProjects.push({
          projectId: `proj_${Date.now()}`,
          title: mission.projectArtifact.title,
          description: mission.projectArtifact.description,
          projectType: mission.projectArtifact.projectType || "Portfolio Project",
          completedAt: new Date(),
        });
      }
    }

    // Find next mission in order
    const nextMission = await CareerJourneyMission.findOne({
      careerId: mission.careerId,
      order: { $gt: mission.order },
      isActive: true,
    }).sort({ order: 1 });

    if (nextMission) {
      journey.currentMissionId = nextMission.missionId;
    } else {
      journey.status = "completed";
    }

    // Update progress percentage
    const allMissionsCount = await CareerJourneyMission.countDocuments({ careerId: mission.careerId, isActive: true });
    journey.journeyProgressPercent = Math.min(100, Math.round((journey.completedMissionIds.length / (allMissionsCount || 1)) * 100));

    // Update AI Coach Message
    journey.aiCoachMessage = `Awesome work completing mission '${mission.missionName}'! You earned the ${mission.rewardBadge?.name || "achievement badge"} and added a project to your AI Portfolio.`;

    await journey.save();

    res.json({
      success: true,
      message: "Mission completed successfully!",
      data: {
        score,
        unlockedBadge: mission.rewardBadge,
        projectPublished: mission.projectArtifact,
        nextMissionId: journey.currentMissionId,
        journeyProgressPercent: journey.journeyProgressPercent,
      },
    });
  } catch (err) {
    console.error("completeMission error:", err);
    res.status(500).json({ success: false, message: "Could not complete mission." });
  }
};

/** POST /api/career-journey/toggle-daily-task */
exports.toggleDailyTask = async (req, res) => {
  try {
    const userId = req.user._id;
    const { careerId } = req.body;

    let journey = await StudentCareerJourney.findOne({ userId, careerId });
    if (journey && journey.dailyTask) {
      journey.dailyTask.isCompleted = !journey.dailyTask.isCompleted;
      await journey.save();
    }

    res.json({ success: true, isCompleted: journey?.dailyTask?.isCompleted });
  } catch (err) {
    console.error("toggleDailyTask error:", err);
    res.status(500).json({ success: false, message: "Could not update daily task." });
  }
};

/** POST /api/career-journey/pause-resume */
exports.pauseResumeJourney = async (req, res) => {
  try {
    const userId = req.user._id;
    const { careerId, action } = req.body; // action: "pause" | "resume"

    let journey = await StudentCareerJourney.findOne({ userId, careerId });
    if (journey) {
      journey.status = action === "pause" ? "paused" : "active";
      await journey.save();
    }

    res.json({ success: true, status: journey?.status, message: `Journey ${journey?.status}` });
  } catch (err) {
    console.error("pauseResumeJourney error:", err);
    res.status(500).json({ success: false, message: "Could not update journey status." });
  }
};

/** GET /api/career-journey/portfolio */
exports.getStudentPortfolios = async (req, res) => {
  try {
    const userId = req.user._id;

    const journeys = await StudentCareerJourney.find({ userId });
    let allProjects = [];
    let allBadges = [];

    journeys.forEach((j) => {
      allProjects = [...allProjects, ...(j.portfolioProjects || [])];
      allBadges = [...allBadges, ...(j.earnedBadges || [])];
    });

    res.json({
      success: true,
      data: {
        projects: allProjects,
        badges: allBadges,
      },
    });
  } catch (err) {
    console.error("getStudentPortfolios error:", err);
    res.status(500).json({ success: false, message: "Could not fetch student portfolio." });
  }
};
