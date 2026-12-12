// models/CareerJourneyMission.js
const mongoose = require("mongoose");

const missionQuestionSchema = new mongoose.Schema(
  {
    questionIndex: { type: Number, required: true },
    questionText: { type: String, required: true },
    options: [{ type: String, required: true }],
    correctAnswerIndex: { type: Number, required: true },
    explanation: { type: String },
  },
  { _id: false }
);

const careerJourneyMissionSchema = new mongoose.Schema(
  {
    careerId: {
      type: String,
      required: true,
      index: true,
    },
    missionId: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },
    order: {
      type: Number,
      required: true,
      default: 1,
    },
    /** questions = auto-checked quiz, task = student marks done with a note, project = student submits a link/text. */
    type: {
      type: String,
      enum: ["questions", "task", "project"],
      default: "questions",
      index: true,
    },
    stage: {
      type: String,
      enum: ["Foundation", "Explorer", "Builder"],
      required: true,
      default: "Foundation",
    },
    missionName: {
      type: String,
      required: true,
      trim: true,
    },
    objective: {
      type: String,
      required: true,
    },
    whyItMatters: {
      type: String,
      default: "",
    },
    /** Steps for a task or project (one per line in the admin form). */
    instructions: [{ type: String }],
    points: { type: Number, default: 20, min: 0 },
    estimatedMinutes: {
      type: Number,
      default: 30,
    },
    difficulty: {
      type: String,
      enum: ["Beginner", "Developing", "Proficient", "Advanced"],
      default: "Beginner",
    },
    skillsDeveloped: [{ type: String }],
    rewardBadge: {
      badgeId: { type: String },
      name: { type: String },
      icon: { type: String, default: "medal" },
    },
    questions: [missionQuestionSchema],
    projectArtifact: {
      title: { type: String },
      description: { type: String },
      projectType: { type: String, default: "Small Project" },
    },
    /** Who wrote it: UtthanAI (super admin / seed) now, industry experts later. */
    createdBy: {
      kind: { type: String, enum: ["platform", "expert"], default: "platform" },
      userId: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model(
  "CareerJourneyMission",
  careerJourneyMissionSchema
);
