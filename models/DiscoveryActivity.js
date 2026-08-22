// models/DiscoveryActivity.js
const mongoose = require("mongoose");

const questionSchema = new mongoose.Schema(
  {
    questionIndex: { type: Number, required: true },
    questionText: { type: String, required: true },
    options: [{ type: String, required: true }],
    correctAnswerIndex: { type: Number, required: true },
    explanation: { type: String },
  },
  { _id: false }
);

const discoveryActivitySchema = new mongoose.Schema(
  {
    activityId: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },
    category: {
      type: String,
      enum: [
        "technology",
        "business",
        "science",
        "design",
        "communication",
        "mathematics",
        "arts",
        "social_impact",
      ],
      required: true,
      index: true,
    },
    title: {
      type: String,
      required: true,
      trim: true,
    },
    description: {
      type: String,
      required: true,
    },
    estimatedMinutes: {
      type: Number,
      default: 10,
      min: 5,
      max: 30,
    },
    difficulty: {
      type: String,
      enum: ["beginner", "intermediate", "advanced"],
      default: "beginner",
    },
    learningObjective: {
      type: String,
      required: true,
    },
    questions: [questionSchema],
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model("DiscoveryActivity", discoveryActivitySchema);
