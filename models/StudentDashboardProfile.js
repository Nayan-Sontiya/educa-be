// models/StudentDashboardProfile.js
const mongoose = require("mongoose");

const unfinishedActivitySchema = new mongoose.Schema(
  {
    activityId: { type: String, required: true },
    title: { type: String, required: true },
    subtitle: { type: String },
    progressPercent: { type: Number, default: 0, min: 0, max: 100 },
    type: {
      type: String,
      enum: [
        "self_discovery",
        "career_assessment",
        "college_compare",
        "goal_resume",
        "skill_roadmap",
        "general",
      ],
      default: "general",
    },
    route: { type: String },
    updatedAt: { type: Date, default: Date.now },
  },
  { _id: false }
);

const studentDashboardProfileSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      unique: true,
      index: true,
    },
    academicLevel: {
      type: String,
      default: "Class 10",
      trim: true,
    },
    careerDirection: {
      type: String,
      default: "Software Engineer",
      trim: true,
    },
    aiConfidenceScore: {
      type: Number,
      default: 84,
      min: 0,
      max: 100,
    },
    lastEvaluatedAt: {
      type: Date,
      default: Date.now,
    },
    interests: [{ type: String, trim: true }],
    skills: [{ type: String, trim: true }],
    curiosityAreas: [{ type: String, trim: true }],
    currentGoals: [{ type: String, trim: true }],
    onboardingCompleted: { type: Boolean, default: false },
    onboardingSkipped: { type: Boolean, default: false },
    onboardingCurrentStep: { type: Number, default: 0 },
    growthSummary: {
      interestsDiscovered: { type: Number, default: 6 },
      skillsDeveloped: { type: Number, default: 12 },
      goalsCompleted: { type: Number, default: 8 },
      projectsAdded: { type: Number, default: 4 },
      certificatesEarned: { type: Number, default: 3 },
      competitionsParticipated: { type: Number, default: 5 },
      learningStreakDays: { type: Number, default: 7 },
    },
    unfinishedActivities: [unfinishedActivitySchema],
    aiInsights: {
      weeklyInsight: {
        type: String,
        default:
          "Over the past week, you explored Artificial Intelligence and Robotics, completed two coding challenges, and showed increasing interest in Software Engineering. Based on your activity, I recommend exploring engineering colleges with strong AI programs and connecting with an industry expert.",
      },
      monthlyInsight: {
        type: String,
        default:
          "This month, you completed 8 core goals in mathematics and programming while building a strong foundation in problem-solving. Your AI Partner recommends preparing for national coding competitions.",
      },
      lastGeneratedAt: {
        type: Date,
        default: Date.now,
      },
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model(
  "StudentDashboardProfile",
  studentDashboardProfileSchema
);
