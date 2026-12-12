// models/StudentCareerJourney.js
// A student's progress through the Career Journey of one career (the career they locked).
// Locking another career starts or resumes that career's journey; this one is kept.
const mongoose = require("mongoose");

const itemProgressSchema = new mongoose.Schema(
  {
    missionId: { type: String, required: true },
    type: { type: String, enum: ["questions", "task", "project"], required: true },
    /** done = passed quiz / task marked done / project submitted */
    status: { type: String, enum: ["in_progress", "done"], default: "in_progress" },
    attempts: { type: Number, default: 0 },
    bestScore: { type: Number, min: 0, max: 100 },
    lastScore: { type: Number, min: 0, max: 100 },
    /** Task: what the student did or learned. */
    note: { type: String, trim: true, maxlength: 2000 },
    /** Project: link and/or description. Experts can review submissions later. */
    submission: {
      link: { type: String, trim: true, maxlength: 500 },
      text: { type: String, trim: true, maxlength: 4000 },
      submittedAt: { type: Date },
      reviewStatus: { type: String, enum: ["not_reviewed", "reviewed"], default: "not_reviewed" },
    },
    pointsEarned: { type: Number, default: 0 },
    completedAt: { type: Date },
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

const studentCareerJourneySchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    careerId: { type: String, required: true, index: true },
    startedAt: { type: Date, default: Date.now },
    lastActivityAt: { type: Date, default: Date.now },
    items: { type: [itemProgressSchema], default: [] },
    totalPoints: { type: Number, default: 0 },
    earnedBadges: { type: [badgeSchema], default: [] },
  },
  { timestamps: true }
);

studentCareerJourneySchema.index({ userId: 1, careerId: 1 }, { unique: true });

module.exports = mongoose.model("StudentCareerJourney", studentCareerJourneySchema);
