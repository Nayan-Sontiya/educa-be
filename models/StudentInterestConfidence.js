// models/StudentInterestConfidence.js
const mongoose = require("mongoose");

const categoryScoreSchema = new mongoose.Schema(
  {
    category: { type: String, required: true },
    score: { type: Number, default: 50, min: 0, max: 100 },
    level: {
      type: String,
      enum: ["High Confidence", "Medium Confidence", "Developing Interest"],
      default: "Developing Interest",
    },
    totalCompleted: { type: Number, default: 0 },
    totalTimeSeconds: { type: Number, default: 0 },
    lastEngagedAt: { type: Date, default: Date.now },
  },
  { _id: false }
);

const timelineEventSchema = new mongoose.Schema(
  {
    id: { type: String, required: true },
    eventType: {
      type: String,
      enum: ["activity_completed", "interest_discovered", "skill_demonstrated", "milestone_achieved"],
      default: "activity_completed",
    },
    title: { type: String, required: true },
    description: { type: String },
    timestamp: { type: Date, default: Date.now },
  },
  { _id: false }
);

const studentInterestConfidenceSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      unique: true,
      index: true,
    },
    categoryScores: [categoryScoreSchema],
    discoveryTimeline: [timelineEventSchema],
    weeklyReflection: {
      text: {
        type: String,
        default:
          "You explored coding, robotics, and logical reasoning this week. You completed every technology activity and voluntarily explored additional coding challenges. Based on your engagement, your confidence in Technology has increased. Next week, I recommend trying a beginner software design challenge and exploring Artificial Intelligence.",
      },
      lastGeneratedAt: { type: Date, default: Date.now },
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model(
  "StudentInterestConfidence",
  studentInterestConfidenceSchema
);
