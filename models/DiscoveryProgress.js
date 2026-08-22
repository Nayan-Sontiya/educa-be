// models/DiscoveryProgress.js
const mongoose = require("mongoose");

const answerSchema = new mongoose.Schema(
  {
    questionIndex: { type: Number, required: true },
    selectedOption: { type: Number, required: true },
    isCorrect: { type: Boolean, default: false },
  },
  { _id: false }
);

const discoveryProgressSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    activityId: {
      type: String,
      required: true,
      index: true,
    },
    category: {
      type: String,
      required: true,
      index: true,
    },
    status: {
      type: String,
      enum: ["in_progress", "completed"],
      default: "in_progress",
    },
    currentStep: {
      type: Number,
      default: 0,
    },
    answers: [answerSchema],
    score: {
      type: Number,
      default: 0,
      min: 0,
      max: 100,
    },
    timeSpentSeconds: {
      type: Number,
      default: 0,
    },
    attemptsCount: {
      type: Number,
      default: 1,
    },
    isFavorite: {
      type: Boolean,
      default: false,
    },
    completedAt: {
      type: Date,
    },
  },
  { timestamps: true }
);

discoveryProgressSchema.index({ userId: 1, activityId: 1 }, { unique: true });

module.exports = mongoose.model("DiscoveryProgress", discoveryProgressSchema);
