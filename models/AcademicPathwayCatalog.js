const mongoose = require("mongoose");
// models/AcademicPathwayCatalog.js

const streamSchema = new mongoose.Schema(
  {
    streamName: { type: String, required: true },
    isPrimary: { type: Boolean, default: true },
    reason: { type: String, required: true },
  },
  { _id: false }
);

const pathwayOptionSchema = new mongoose.Schema(
  {
    pathwayId: { type: String, required: true },
    title: { type: String, required: true },
    overview: { type: String, required: true },
    advantages: [{ type: String }],
    challenges: [{ type: String }],
    timeCommitment: { type: String },
    costRange: { type: String },
    idealStudentProfile: { type: String },
    suitableLearningStyle: { type: String },
    difficulty: { type: String, default: "Moderate" },
  },
  { _id: false }
);

const entranceExamSchema = new mongoose.Schema(
  {
    examId: { type: String, required: true },
    examName: { type: String, required: true },
    purpose: { type: String, required: true },
    eligibility: { type: String, required: true },
    prepStage: { type: String, required: true },
  },
  { _id: false }
);

const timelineStepSchema = new mongoose.Schema(
  {
    stage: { type: String, required: true },
    title: { type: String, required: true },
    description: { type: String, required: true },
  },
  { _id: false }
);

const academicPathwayCatalogSchema = new mongoose.Schema(
  {
    careerId: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },
    careerTitle: {
      type: String,
      required: true,
    },
    recommendedStreams: [streamSchema],
    pathways: [pathwayOptionSchema],
    entranceExams: [entranceExamSchema],
    timeline: [timelineStepSchema],
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model(
  "AcademicPathwayCatalog",
  academicPathwayCatalogSchema
);
