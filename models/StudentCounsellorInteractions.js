// models/StudentCounsellorInteractions.js
const mongoose = require("mongoose");

const studentCounsellorInteractionsSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      unique: true,
      index: true,
    },
    savedCounsellorIds: [{ type: mongoose.Schema.Types.ObjectId, ref: "Counsellor" }],
    recentlyViewedCounsellorIds: [{ type: mongoose.Schema.Types.ObjectId, ref: "Counsellor" }],
  },
  { timestamps: true }
);

module.exports = mongoose.model(
  "StudentCounsellorInteractions",
  studentCounsellorInteractionsSchema
);
