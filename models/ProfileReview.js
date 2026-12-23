// models/ProfileReview.js
// A student's star rating and review of an industry expert, a counsellor or a college.
// One review per student per person (the student can edit or delete it). The super admin can hide a review.
const mongoose = require("mongoose");

const TARGET_TYPES = ["expert", "counsellor", "college"];

const profileReviewSchema = new mongoose.Schema(
  {
    targetType: { type: String, enum: TARGET_TYPES, required: true },
    /** IndustryExpert._id, Counsellor._id or College._id */
    targetId: { type: mongoose.Schema.Types.ObjectId, required: true },
    /** The student who wrote it. Empty only for sample reviews added by a seed script. */
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    /** Shown instead of the full name, e.g. "Aarav S." — set from the student's name when saved. */
    reviewerName: { type: String, required: true, trim: true, maxlength: 60 },
    /** e.g. "Class 11" */
    reviewerClass: { type: String, default: "", trim: true, maxlength: 40 },
    rating: { type: Number, required: true, min: 1, max: 5 },
    text: { type: String, default: "", trim: true, maxlength: 1000 },
    status: { type: String, enum: ["visible", "hidden"], default: "visible" },
    hiddenAt: { type: Date },
    hiddenBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    /** Added by a seed script so profiles have ratings before real students review. Never shown as such. */
    isSample: { type: Boolean, default: false },
  },
  { timestamps: true }
);

profileReviewSchema.index({ targetType: 1, targetId: 1, status: 1, createdAt: -1 });
profileReviewSchema.index(
  { targetType: 1, targetId: 1, userId: 1 },
  { unique: true, partialFilterExpression: { userId: { $type: "objectId" } } }
);

profileReviewSchema.statics.TARGET_TYPES = TARGET_TYPES;

module.exports = mongoose.model("ProfileReview", profileReviewSchema);
