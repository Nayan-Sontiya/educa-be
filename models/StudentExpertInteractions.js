// models/StudentExpertInteractions.js
const mongoose = require("mongoose");

const studentExpertInteractionsSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      unique: true,
      index: true,
    },
    savedExpertIds: [{ type: mongoose.Schema.Types.ObjectId, ref: "IndustryExpert" }],
    recentlyViewedExpertIds: [{ type: mongoose.Schema.Types.ObjectId, ref: "IndustryExpert" }],
  },
  { timestamps: true }
);

module.exports = mongoose.model(
  "StudentExpertInteractions",
  studentExpertInteractionsSchema
);
