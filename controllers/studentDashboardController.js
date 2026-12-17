const StudentDashboardProfile = require("../models/StudentDashboardProfile");
const User = require("../models/User");
const College = require("../models/College");
const { activeInterestOptions, interestLookup, cleanInterestIds } = require("../services/careerInterestService");

/** Helper: resolve greeting based on local hour */
function getTimeGreeting() {
  const hr = new Date().getHours();
  if (hr < 12) return "Good Morning";
  if (hr < 17) return "Good Afternoon";
  return "Good Evening";
}

/** Helper: format relative update time */
function formatRelativeTime(date) {
  if (!date) return "Recently";
  const diffDays = Math.floor(
    (Date.now() - new Date(date).getTime()) / (1000 * 60 * 60 * 24)
  );
  if (diffDays <= 0) return "Today";
  if (diffDays === 1) return "1 Day Ago";
  if (diffDays < 7) return `${diffDays} Days Ago`;
  const weeks = Math.floor(diffDays / 7);
  return `${weeks} ${weeks === 1 ? "Week" : "Weeks"} Ago`;
}

/** GET /api/student-dashboard/home */
exports.getStudentDashboard = async (req, res) => {
  try {
    const userId = req.user._id;

    let profile = await StudentDashboardProfile.findOne({ userId });
    if (!profile) {
      profile = await StudentDashboardProfile.create({
        userId,
        academicLevel: "Class 10",
        careerDirection: "Software Engineer",
        aiConfidenceScore: 84,
        interests: ["AI & Robotics", "Coding", "Mathematics"],
        skills: ["Python", "Problem Solving", "Web Development"],
        unfinishedActivities: [
          {
            activityId: "act_self_discovery_1",
            title: "Continue Self Discovery Assessment",
            subtitle: "Personality & Learning Style Module",
            progressPercent: 65,
            type: "self_discovery",
            route: "/(student)/discover",
          },
          {
            activityId: "act_college_compare_1",
            title: "Resume College Comparison",
            subtitle: "IIT Bombay vs BITS Pilani CS Programs",
            progressPercent: 40,
            type: "college_compare",
            route: "/(student)/colleges",
          },
          {
            activityId: "act_skill_roadmap_1",
            title: "Continue Skill Roadmap",
            subtitle: "Python & Data Structures Track",
            progressPercent: 80,
            type: "skill_roadmap",
            route: "/(student)/skills",
          },
        ],
      });
    }

    const studentUser = await User.findById(userId).select("name email city state");
    const studentName = studentUser?.name || req.user.name || "Student";

    // Dynamic colleges from DB + curated defaults
    const dbColleges = await College.find({ verificationStatus: "Approved" })
      .limit(3)
      .select("name city state officialEmail phone");

    const collegesNetwork = dbColleges.map((c) => ({
      id: c._id.toString(),
      name: c.name,
      location: `${c.city || "India"}, ${c.state || ""}`,
      tag: "Verified Institution",
      matchScore: "96% Match",
    }));

    if (collegesNetwork.length < 3) {
      collegesNetwork.push(
        {
          id: "col_default_1",
          name: "Indian Institute of Technology (IIT) Bombay",
          location: "Mumbai, Maharashtra",
          tag: "Computer Science & AI",
          matchScore: "98% Match",
        },
        {
          id: "col_default_2",
          name: "Birla Institute of Technology and Science (BITS)",
          location: "Pilani, Rajasthan",
          tag: "Software Engineering",
          matchScore: "94% Match",
        }
      );
    }

    const dashboardData = {
      onboarding: {
        completed: !!profile.onboardingCompleted,
        skipped: !!profile.onboardingSkipped,
        currentStep: profile.onboardingCurrentStep || 0,
        curiosityAreas: profile.curiosityAreas || [],
        currentGoals: profile.currentGoals || [],
      },

      hero: {
        greeting: getTimeGreeting(),
        studentName,
        academicLevel: profile.academicLevel,
        motivationalMessage:
          "I'm your AI Education Partner. Today I have 4 personalized recommendations to help you move closer to your goals.",
        dailyGuidance:
          "Daily AI Tip: Spend 20 minutes practicing algorithmic logic today to boost your Software Engineering AI Confidence Score by +3%.",
        recommendationsCount: 4,
      },

      journey: {
        academicLevel: profile.academicLevel,
        careerDirection: profile.careerDirection,
        aiConfidenceScore: profile.aiConfidenceScore,
        lastUpdated: formatRelativeTime(profile.lastEvaluatedAt),
        recommendReevaluation: profile.aiConfidenceScore < 70,
      },

      unfinishedActivities: profile.unfinishedActivities.map((act) => ({
        id: act.activityId,
        title: act.title,
        subtitle: act.subtitle,
        progressPercent: act.progressPercent,
        type: act.type,
        route: act.route || "/(student)/discover",
      })),

      recommendations: [
        {
          id: "rec_1",
          category: "Self Discovery",
          title: "Complete Aptitude & Cognitive Strengths Test",
          description: "Discover your top technical problem-solving capabilities.",
          badgeText: "High Priority",
          actionRoute: "/(student)/discover",
        },
        {
          id: "rec_2",
          category: "Career Exploration",
          title: "Explore Cloud Architecture & AI Engineering",
          description: "Learn career roadmaps, salary expectations, and required skills.",
          badgeText: "Recommended for You",
          actionRoute: "/(student)/career-explorer",
        },
        {
          id: "rec_3",
          category: "Course",
          title: "Full-Stack Python & Data Structures Track",
          description: "Interactive coding modules designed for high school learners.",
          badgeText: "Free Access",
          actionRoute: "/(student)/courses",
        },
        {
          id: "rec_4",
          category: "Scholarship",
          title: "Utthan National AI Innovators Grant 2026",
          description: "Get up to ₹1,00,000 for STEM & AI projects.",
          badgeText: "Closes in 10 Days",
          actionRoute: "/(student)/scholarships",
        },
      ],

      quickAccess: [
        { id: "qa_1", title: "Discover Yourself", icon: "compass", route: "/(student)/discover" },
        { id: "qa_2", title: "Career Explorer", icon: "compass-rose", route: "/(student)/career-explorer" },
        { id: "qa_3", title: "College Finder", icon: "office-building", route: "/(student)/colleges" },
        { id: "qa_4", title: "Industry Experts", icon: "briefcase", route: "/(student)/experts" },
        { id: "qa_5", title: "Counsellors", icon: "account-supervisor", route: "/(student)/counsellors" },
        { id: "qa_6", title: "Goals", icon: "target", route: "/(student)/goals" },
        { id: "qa_7", title: "Saved Items", icon: "bookmark", route: "/(student)/saved" },
        { id: "qa_8", title: "AI Partner Chat", icon: "robot", route: "/(student)/ai-chat" },
      ],

      growthSummary: profile.growthSummary,

      opportunities: [
        {
          id: "opp_1",
          type: "Scholarship",
          title: "Utthan Young Innovators Scholarship 2026",
          organizer: "UtthanAI Foundation",
          deadline: "Mar 15, 2026",
          badge: "₹1,00,000 Support",
        },
        {
          id: "opp_2",
          type: "Hackathon",
          title: "National High School AI Hackathon",
          organizer: "India Tech Forum",
          deadline: "Apr 02, 2026",
          badge: "Virtual Event",
        },
        {
          id: "opp_3",
          type: "Webinar",
          title: "Roadmap to AI & Robotics Engineering",
          organizer: "Industry Experts Network",
          deadline: "Saturday 4 PM",
          badge: "Live Interactive",
        },
      ],

      network: {
        colleges: collegesNetwork,
        industryExperts: [
          {
            id: "exp_1",
            name: "Dr. Rajesh Sharma",
            role: "Principal AI Researcher @ Google DeepMind",
            expertise: "Artificial Intelligence & Neural Networks",
          },
          {
            id: "exp_2",
            name: "Ananya Deshmukh",
            role: "Senior Lead Engineer @ Microsoft",
            expertise: "Cloud Systems & DevOps",
          },
        ],
        counsellors: [
          {
            id: "coun_1",
            name: "Priya Verma",
            role: "Senior Higher Education Consultant",
            experience: "12+ Years Experience",
          },
        ],
      },

      aiInsights: {
        weeklyInsight: profile.aiInsights.weeklyInsight,
        monthlyInsight: profile.aiInsights.monthlyInsight,
      },

      notifications: [
        {
          id: "notif_1",
          title: "Scholarship Deadline Reminder",
          message: "Utthan Young Innovators Scholarship closes in 10 days. Submit application early!",
          type: "deadline",
        },
        {
          id: "notif_2",
          title: "Live Q&A Session",
          message: "Industry Expert Dr. Rajesh Sharma live session this Saturday at 4 PM.",
          type: "session",
        },
      ],
    };

    res.json({ success: true, data: dashboardData });
  } catch (err) {
    console.error("getStudentDashboard error:", err);
    res.status(500).json({
      success: false,
      message: "Your personalized recommendations are temporarily unavailable. Please try again later.",
    });
  }
};

/** POST /api/student-dashboard/reevaluate */
exports.reevaluateCareerDirection = async (req, res) => {
  try {
    const userId = req.user._id;
    const { newCareerDirection } = req.body;

    let profile = await StudentDashboardProfile.findOne({ userId });
    if (!profile) {
      profile = new StudentDashboardProfile({ userId });
    }

    if (newCareerDirection) {
      profile.careerDirection = newCareerDirection.trim();
    }

    profile.aiConfidenceScore = Math.floor(75 + Math.random() * 20);
    profile.lastEvaluatedAt = new Date();
    await profile.save();

    res.json({
      success: true,
      message: "Career direction re-evaluated successfully!",
      careerDirection: profile.careerDirection,
      aiConfidenceScore: profile.aiConfidenceScore,
    });
  } catch (err) {
    console.error("reevaluateCareerDirection error:", err);
    res.status(500).json({ success: false, message: "Could not re-evaluate career direction." });
  }
};

/** GET /api/student-dashboard/search?q=query */
exports.globalSearch = async (req, res) => {
  try {
    const query = String(req.query.q || "").trim().toLowerCase();
    if (!query) {
      return res.json({ success: true, data: [] });
    }

    const items = [
      { id: "s1", category: "Career", title: "Software Engineer", subtitle: "High demand tech career path", route: "/(student)/career-explorer" },
      { id: "s2", category: "Career", title: "AI & Machine Learning Researcher", subtitle: "Advanced algorithms & data science", route: "/(student)/career-explorer" },
      { id: "s3", category: "College", title: "Indian Institute of Technology (IIT) Bombay", subtitle: "Mumbai, Maharashtra", route: "/(student)/colleges" },
      { id: "s4", category: "Course", title: "Full-Stack Python Specialization", subtitle: "Data structures & web development", route: "/(student)/courses" },
      { id: "s5", category: "Expert", title: "Dr. Rajesh Sharma (Google DeepMind)", subtitle: "AI Research Specialist", route: "/(student)/experts" },
      { id: "s6", category: "Scholarship", title: "Utthan Young Innovators Grant 2026", subtitle: "Up to ₹1,00,000 STEM Support", route: "/(student)/scholarships" },
    ];

    const results = items.filter(
      (item) =>
        item.title.toLowerCase().includes(query) ||
        item.subtitle.toLowerCase().includes(query) ||
        item.category.toLowerCase().includes(query)
    );

    res.json({ success: true, count: results.length, data: results });
  } catch (err) {
    console.error("globalSearch error:", err);
    res.status(500).json({ success: false, message: "Search error occurred." });
  }
};

/* ------------------------------------------------------------------ *
 * First-login onboarding: the student must pick at least one career   *
 * interest. Interests drive the careers suggested on the dashboard.   *
 * ------------------------------------------------------------------ */

const ONBOARDING_MSG = {
  minOne: "Please choose at least one interest to continue.",
  saveFailed: "Unable to save your interests. Please try again.",
};

async function loadDashboardProfile(userId) {
  let profile = await StudentDashboardProfile.findOne({ userId });
  if (!profile) profile = await StudentDashboardProfile.create({ userId });
  return profile;
}

/** GET /api/student-dashboard/onboarding/interests — the interests a student can choose from */
exports.getCareerInterestOptions = async (req, res) => {
  try {
    res.json({ success: true, data: await activeInterestOptions(), minSelection: 1 });
  } catch (err) {
    console.error("getCareerInterestOptions error:", err);
    res.status(500).json({ success: false, message: "Could not load interests." });
  }
};

/** GET /api/student-dashboard/onboarding */
exports.getStudentOnboarding = async (req, res) => {
  try {
    const [profile, { byId }, options] = await Promise.all([
      loadDashboardProfile(req.user._id || req.user.id),
      interestLookup(),
      activeInterestOptions(),
    ]);
    res.json({
      success: true,
      data: {
        interests: cleanInterestIds(profile.curiosityAreas, byId),
        onboardingCompleted: !!profile.onboardingCompleted && (await User.findById(req.user._id || req.user.id).select("isOnboarded").lean())?.isOnboarded === true,
        options,
        minSelection: 1,
      },
    });
  } catch (err) {
    console.error("getStudentOnboarding error:", err);
    res.status(500).json({ success: false, message: "Could not fetch onboarding data." });
  }
};

/**
 * POST /api/student-dashboard/onboarding { interests: string[] }
 * Saves the student's interests (min 1) and completes onboarding. Also used later to update interests.
 */
exports.saveStudentOnboarding = async (req, res) => {
  try {
    const userId = (req.user._id || req.user.id);
    const raw = Array.isArray(req.body?.interests) ? req.body.interests : req.body?.curiosityAreas;
    const { byId, activeIds } = await interestLookup();
    const interests = cleanInterestIds(raw, activeIds);
    if (interests.length === 0) return res.status(400).json({ success: false, message: ONBOARDING_MSG.minOne });

    const profile = await loadDashboardProfile(userId);
    profile.curiosityAreas = interests;
    profile.interests = interests.map((id) => byId[id].label);
    profile.onboardingCompleted = true;
    profile.onboardingSkipped = false;
    profile.onboardingCurrentStep = 2;
    await profile.save();
    await User.updateOne({ _id: userId }, { $set: { isOnboarded: true } });

    res.json({
      success: true,
      message: "Your interests are saved. Let's explore careers that match them!",
      data: { interests, onboardingCompleted: true },
    });
  } catch (err) {
    console.error("saveStudentOnboarding error:", err);
    res.status(500).json({ success: false, message: ONBOARDING_MSG.saveFailed });
  }
};

/** POST /api/student-dashboard/onboarding/skip — interests are required, so onboarding cannot be skipped */
exports.skipStudentOnboarding = async (req, res) => {
  res.status(400).json({ success: false, message: ONBOARDING_MSG.minOne });
};
