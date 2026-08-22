// models/StudentCareerProfile.js
const mongoose = require("mongoose");

const previewAttemptSchema = new mongoose.Schema(
  {
    careerId: { type: String, required: true },
    score: { type: Number, default: 0 },
    completedAt: { type: Date, default: Date.now },
  },
  { _id: false }
);

const studentCareerProfileSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      unique: true,
      index: true,
    },
    shortlistedCareerIds: [{ type: String, trim: true }],
    recentlyExploredCareerIds: [{ type: String, trim: true }],
    startedCareerJourneys: [{ type: String, trim: true }],
    previewAttempts: [previewAttemptSchema],
    aiCareerInsights: {
      text: {
        type: String,
        default:
          "You have consistently demonstrated strong analytical thinking and enjoy solving technical challenges. Your recent activities suggest that careers involving technology and problem-solving may align well with your strengths.",
      },
      lastGeneratedAt: { type: Date, default: Date.now },
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model("StudentCareerProfile", studentCareerProfileSchema);
