// models/StudentAcademicProfile.js
const mongoose = require("mongoose");

const studentAcademicProfileSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      unique: true,
      index: true,
    },
    currentAcademicLevel: {
      type: String,
      default: "Class 10",
      enum: ["Below Class 10", "Class 10", "Class 11 Science", "Class 11 Commerce", "Class 11 Arts", "Class 12 Science", "Class 12 Commerce", "Class 12 Arts", "College Student"],
    },
    targetCareerId: {
      type: String,
      default: "software_engineer",
    },
    savedPathwayIds: [{ type: String, trim: true }],
    confirmedPathwayId: {
      type: String,
    },
    confirmedAt: {
      type: Date,
    },
    aiAcademicGuidance: {
      text: {
        type: String,
        default:
          "Based on your interest in software development, strong logical reasoning, and preference for practical learning, Science (PCM) with JEE preparation is one strong pathway. However, if you prefer a more application-oriented route, a diploma followed by lateral entry into engineering is another option worth considering.",
      },
      lastGeneratedAt: { type: Date, default: Date.now },
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model(
  "StudentAcademicProfile",
  studentAcademicProfileSchema
);
