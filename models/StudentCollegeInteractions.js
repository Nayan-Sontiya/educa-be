// models/StudentCollegeInteractions.js
const mongoose = require("mongoose");

const studentCollegeInteractionsSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      unique: true,
      index: true,
    },
    dreamCollegeIds: [{ type: mongoose.Schema.Types.ObjectId, ref: "College" }],
    targetCollegeIds: [{ type: mongoose.Schema.Types.ObjectId, ref: "College" }],
    safeCollegeIds: [{ type: mongoose.Schema.Types.ObjectId, ref: "College" }],
    savedCollegeIds: [{ type: mongoose.Schema.Types.ObjectId, ref: "College" }],
    recentlyViewedCollegeIds: [{ type: mongoose.Schema.Types.ObjectId, ref: "College" }],
  },
  { timestamps: true }
);

module.exports = mongoose.model(
  "StudentCollegeInteractions",
  studentCollegeInteractionsSchema
);
