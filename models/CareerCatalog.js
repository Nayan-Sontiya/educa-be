// models/CareerCatalog.js
const mongoose = require("mongoose");

const previewQuestionSchema = new mongoose.Schema(
  {
    questionIndex: { type: Number, required: true },
    questionText: { type: String, required: true },
    options: [{ type: String, required: true }],
    correctAnswerIndex: { type: Number, required: true },
    explanation: { type: String },
  },
  { _id: false }
);

const careerCatalogSchema = new mongoose.Schema(
  {
    careerId: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },
    title: {
      type: String,
      required: true,
      trim: true,
    },
    category: {
      type: String,
      required: true,
      index: true,
    },
    shortDescription: {
      type: String,
      required: true,
    },
    overview: {
      type: String,
      required: true,
    },
    dailyResponsibilities: [{ type: String }],
    requiredSkills: [{ type: String }],
    recommendedSubjects: [{ type: String }],
    streamRequirements: {
      type: String,
      default: "Science (PCM)",
    },
    degreeOptions: [{ type: String }],
    careerGrowth: {
      type: String,
      required: true,
    },
    futureDemand: {
      type: String,
      required: true,
    },
    workEnvironment: {
      type: String,
      required: true,
    },
    industries: [{ type: String }],
    /** CareerInterest ids this career is suggested for. */
    interestTags: { type: [String], default: [], index: true },
    /** Profession ids linked to this career: posts by experts in these professions reach its students. */
    professionIds: { type: [String], default: [], index: true },
    relatedCareerIds: [{ type: String }],
    previewChallenge: {
      title: { type: String },
      description: { type: String },
      questions: [previewQuestionSchema],
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model("CareerCatalog", careerCatalogSchema);
