// models/AcademicPathwayCatalog.js
// Streams Info for one career: which stream fits, the routes to reach it, entrance exams,
// future options and what to do now. Edited by super admin (career editor → Streams & Path).
const mongoose = require("mongoose");
const { STREAM_IDS } = require("../utils/streams");
const { COURSE_IDS } = require("../utils/courses");

const streamFitSchema = new mongoose.Schema(
  {
    streamId: { type: String, enum: STREAM_IDS, required: true },
    fit: { type: String, enum: ["best", "possible", "difficult"], required: true },
    reason: { type: String, required: true, trim: true },
  },
  { _id: false }
);

const stepSchema = new mongoose.Schema(
  { title: { type: String, required: true, trim: true }, detail: { type: String, default: "", trim: true } },
  { _id: false }
);

const routeSchema = new mongoose.Schema(
  {
    /** Permanent: students save a route as "My path" by this id. */
    routeId: { type: String, required: true },
    title: { type: String, required: true, trim: true },
    summary: { type: String, default: "", trim: true },
    duration: { type: String, default: "", trim: true },
    startsAfter: { type: String, enum: ["class_10", "class_12"], default: "class_12" },
    /** Streams that can normally take this route. */
    openTo: [{ type: String, enum: STREAM_IDS }],
    isPopular: { type: Boolean, default: false },
    steps: [stepSchema],
    examIds: [{ type: String }],
    /** Courses (utils/courses.js) that lead here; Explore Colleges suggests colleges offering them. */
    courseIds: [{ type: String, enum: COURSE_IDS }],
    pros: [{ type: String }],
    challenges: [{ type: String }],
  },
  { _id: false }
);

const examSchema = new mongoose.Schema(
  {
    examId: { type: String, required: true },
    name: { type: String, required: true, trim: true },
    purpose: { type: String, required: true, trim: true },
    eligibility: { type: String, default: "", trim: true },
    prepareFrom: { type: String, default: "", trim: true },
    website: { type: String, default: "", trim: true },
  },
  { _id: false }
);

const academicPathwayCatalogSchema = new mongoose.Schema(
  {
    careerId: { type: String, required: true, unique: true, index: true },
    keySubjects: [{ type: String }],
    streams: [streamFitSchema],
    routes: [routeSchema],
    exams: [examSchema],
    jobRoles: [stepSchema],
    higherStudies: [{ type: String }],
    nextSteps: {
      early: [{ type: String }],
      class_10: [{ type: String }],
      senior: [{ type: String }],
      after_12: [{ type: String }],
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model("AcademicPathwayCatalog", academicPathwayCatalogSchema);
