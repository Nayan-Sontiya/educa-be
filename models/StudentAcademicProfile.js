// models/StudentAcademicProfile.js
// The student's class and stream (asked once in Streams Info) and the route they chose per career.
const mongoose = require("mongoose");
const { CLASS_LEVELS, STUDENT_STREAM_IDS } = require("../utils/streams");

const studentAcademicProfileSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, unique: true, index: true },
    classLevel: { type: String, enum: CLASS_LEVELS.map((c) => c.id) },
    /** Set only for Class 11 and above. */
    stream: { type: String, enum: STUDENT_STREAM_IDS },
    /** "My path": one chosen route per career, kept when the student locks another career. */
    myRoutes: [
      {
        _id: false,
        careerId: { type: String, required: true },
        routeId: { type: String, required: true },
        chosenAt: { type: Date, default: Date.now },
      },
    ],
    /** Text version of class + stream, read by the colleges, counsellors and experts screens. */
    currentAcademicLevel: { type: String },
  },
  { timestamps: true }
);

module.exports = mongoose.model("StudentAcademicProfile", studentAcademicProfileSchema);
