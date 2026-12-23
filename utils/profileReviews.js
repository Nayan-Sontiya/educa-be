// utils/profileReviews.js
// Star ratings and reviews that students give industry experts, counsellors and colleges (shared by all three).
const mongoose = require("mongoose");
const ProfileReview = require("../models/ProfileReview");
const IndustryExpert = require("../models/IndustryExpert");
const Counsellor = require("../models/Counsellor");
const College = require("../models/College");
const User = require("../models/User");
const StudentAcademicProfile = require("../models/StudentAcademicProfile");

const TARGET_MODELS = { expert: IndustryExpert, counsellor: Counsellor, college: College };
const MAX_TEXT = 1000;
const CLASS_TEXT = {
  class_8: "Class 8",
  class_9: "Class 9",
  class_10: "Class 10",
  class_11: "Class 11",
  class_12: "Class 12",
  after_12: "Completed Class 12",
};

class ReviewError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

const oid = (v) => new mongoose.Types.ObjectId(String(v));

/** "Riya Sharma" → "Riya S." — students are minors, so reviews never show the full name. */
function shortName(name) {
  const parts = String(name || "").trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return "Student";
  if (parts.length === 1) return parts[0];
  return `${parts[0]} ${parts[parts.length - 1][0].toUpperCase()}.`;
}

async function reviewerIdentity(userId) {
  const [user, academic] = await Promise.all([
    User.findById(userId).select("name").lean(),
    StudentAcademicProfile.findOne({ userId }).select("classLevel").lean(),
  ]);
  return { reviewerName: shortName(user?.name), reviewerClass: CLASS_TEXT[academic?.classLevel] || "" };
}

/** Recalculate the average and count kept on the expert / counsellor / college. */
async function refreshRating(targetType, targetId) {
  const [r] = await ProfileReview.aggregate([
    { $match: { targetType, targetId: oid(targetId), status: "visible" } },
    { $group: { _id: null, avg: { $avg: "$rating" }, count: { $sum: 1 } } },
  ]);
  const ratingAverage = r ? Math.round(r.avg * 10) / 10 : 0;
  const ratingCount = r ? r.count : 0;
  await TARGET_MODELS[targetType].updateOne({ _id: targetId }, { $set: { ratingAverage, ratingCount } });
  return { ratingAverage, ratingCount };
}

async function ratingSummary(targetType, targetId) {
  const rows = await ProfileReview.aggregate([
    { $match: { targetType, targetId: oid(targetId), status: "visible" } },
    { $group: { _id: "$rating", n: { $sum: 1 } } },
  ]);
  const distribution = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
  let total = 0;
  let sum = 0;
  for (const row of rows) {
    distribution[row._id] = row.n;
    total += row.n;
    sum += row._id * row.n;
  }
  return { average: total ? Math.round((sum / total) * 10) / 10 : 0, count: total, distribution };
}

function shapeReview(r, userId) {
  return {
    reviewId: r._id,
    reviewerName: r.reviewerName,
    reviewerClass: r.reviewerClass || "",
    rating: r.rating,
    text: r.text || "",
    createdAt: r.createdAt,
    updatedAt: r.updatedAt,
    isEdited: r.updatedAt && r.createdAt && r.updatedAt - r.createdAt > 60 * 1000,
    isMine: Boolean(userId && r.userId && String(r.userId) === String(userId)),
  };
}

async function listReviews(targetType, targetId, userId, { page = 1, limit = 10 } = {}) {
  const query = { targetType, targetId, status: "visible" };
  const [docs, total] = await Promise.all([
    ProfileReview.find(query).sort({ createdAt: -1, _id: -1 }).skip((page - 1) * limit).limit(limit).lean(),
    ProfileReview.countDocuments(query),
  ]);
  return { reviews: docs.map((r) => shapeReview(r, userId)), page, total, hasMore: page * limit < total };
}

/** The student's own review (also when the super admin has hidden it). */
async function myReview(targetType, targetId, userId) {
  const r = await ProfileReview.findOne({ targetType, targetId, userId }).lean();
  return r ? { ...shapeReview(r, userId), isHidden: r.status === "hidden" } : null;
}

async function saveReview(targetType, targetId, userId, body = {}) {
  const rating = Number(body.rating);
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) throw new ReviewError(400, "Choose a rating from 1 to 5 stars.");
  const text = typeof body.text === "string" ? body.text.trim() : "";
  if (text.length > MAX_TEXT) throw new ReviewError(400, `Keep your review under ${MAX_TEXT} characters.`);
  const identity = await reviewerIdentity(userId);
  await ProfileReview.findOneAndUpdate(
    { targetType, targetId, userId },
    { $set: { rating, text, ...identity }, $setOnInsert: { targetType, targetId, userId } },
    { upsert: true, new: true, runValidators: true }
  );
  await refreshRating(targetType, targetId);
  return myReview(targetType, targetId, userId);
}

async function deleteReview(targetType, targetId, userId) {
  const r = await ProfileReview.findOneAndDelete({ targetType, targetId, userId });
  if (!r) throw new ReviewError(404, "You haven't reviewed yet.");
  await refreshRating(targetType, targetId);
}

/** Super admin: hide or show again. */
async function setReviewStatus(reviewId, status, adminUserId) {
  if (!["visible", "hidden"].includes(status)) throw new ReviewError(400, "Status must be visible or hidden.");
  if (!mongoose.isValidObjectId(reviewId)) throw new ReviewError(404, "Review not found.");
  const update =
    status === "hidden"
      ? { $set: { status, hiddenAt: new Date(), hiddenBy: adminUserId } }
      : { $set: { status }, $unset: { hiddenAt: 1, hiddenBy: 1 } };
  const r = await ProfileReview.findByIdAndUpdate(reviewId, update, { new: true, timestamps: false }).lean();
  if (!r) throw new ReviewError(404, "Review not found.");
  await refreshRating(r.targetType, r.targetId);
  return r;
}

module.exports = {
  ReviewError,
  TARGET_MODELS,
  CLASS_TEXT,
  shortName,
  refreshRating,
  ratingSummary,
  listReviews,
  myReview,
  saveReview,
  deleteReview,
  setReviewStatus,
};

/** When a user account is deleted: remove their reviews and post reactions, and fix the counts they were part of. */
async function removeUserFeedback(userId) {
  const PostReaction = require("../models/PostReaction");
  const { recount } = require("./postReactions");
  const [userReviews, userReactions] = await Promise.all([
    ProfileReview.find({ userId }).select("targetType targetId").lean(),
    PostReaction.find({ userId }).select("postType postId").lean(),
  ]);
  await Promise.all([ProfileReview.deleteMany({ userId }), PostReaction.deleteMany({ userId })]);
  for (const r of userReviews) await refreshRating(r.targetType, r.targetId);
  for (const r of userReactions) await recount(r.postType, r.postId);
}

module.exports.removeUserFeedback = removeUserFeedback;
