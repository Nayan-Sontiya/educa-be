// models/StudentCareerJourney.js
const mongoose = require("mongoose");

const skillProgressSchema = new mongoose.Schema(
  {
    skillName: { type: String, required: true },
    level: {
      type: String,
      enum: ["Beginner", "Developing", "Proficient", "Advanced"],
      default: "Beginner",
    },
    points: { type: Number, default: 10 },
  },
  { _id: false }
);

const badgeSchema = new mongoose.Schema(
  {
    badgeId: { type: String, required: true },
    name: { type: String, required: true },
    icon: { type: String, default: "medal" },
    unlockedAt: { type: Date, default: Date.now },
  },
  { _id: false }
);

const portfolioProjectSchema = new mongoose.Schema(
  {
    projectId: { type: String, required: true },
    title: { type: String, required: true },
    description: { type: String },
    projectType: { type: String, default: "Portfolio Project" },
    completedAt: { type: Date, default: Date.now },
  },
  { _id: false }
);

const milestoneSchema = new mongoose.Schema(
  {
    id: { type: String, required: true },
    title: { type: String, required: true },
    description: { type: String },
    unlockedAt: { type: Date, default: Date.now },
  },
  { _id: false }
);

const studentCareerJourneySchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    careerId: {
      type: String,
      required: true,
      index: true,
    },
    status: {
      type: String,
      enum: ["active", "paused", "completed"],
      default: "active",
    },
    currentMissionId: {
      type: String,
      default: "se_mission_1",
    },
    completedMissionIds: [{ type: String }],
    journeyProgressPercent: {
      type: Number,
      default: 0,
      min: 0,
      max: 100,
    },
    dailyTask: {
      title: { type: String, default: "Complete today's 15-minute logic challenge." },
      isCompleted: { type: Boolean, default: false },
      date: { type: String },
    },
    weeklyGoals: [
      {
        title: { type: String, required: true },
        isCompleted: { type: Boolean, default: false },
      },
    ],
    skillsProgress: [skillProgressSchema],
    earnedBadges: [badgeSchema],
    portfolioProjects: [portfolioProjectSchema],
    milestones: [milestoneSchema],
    weeklyReflection: {
      text: {
        type: String,
        default:
          "This week you completed three missions and strengthened your problem-solving skills. You also showed excellent persistence by improving your project after receiving feedback. Next week, let's build your first interactive application.",
      },
      lastGeneratedAt: { type: Date, default: Date.now },
    },
    aiCoachMessage: {
      type: String,
      default:
        "Great work starting your journey! Focus on solving one challenge at a time. Remember, consistency matters far more than speed.",
    },
  },
  { timestamps: true }
);

studentCareerJourneySchema.index({ userId: 1, careerId: 1 }, { unique: true });

module.exports = mongoose.model(
  "StudentCareerJourney",
  studentCareerJourneySchema
);
