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

/** Per-career exploration tasks: read the career info, take the knowledge check, rate interest. */
const careerTaskSchema = new mongoose.Schema(
  {
    careerId: { type: String, required: true },
    infoReadAt: { type: Date },
    quizBestScore: { type: Number },
    quizAttempts: { type: Number, default: 0 },
    lastQuizAt: { type: Date },
    interestRating: { type: Number, min: 1, max: 5 },
    ratedAt: { type: Date },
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
    careerTasks: [careerTaskSchema],
    /** The career the student chose to commit to after exploring it. */
    lockedCareerId: { type: String, trim: true },
    lockedAt: { type: Date },
  },
  { timestamps: true }
);

module.exports = mongoose.model("StudentCareerProfile", studentCareerProfileSchema);
