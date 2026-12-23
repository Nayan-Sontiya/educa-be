// utils/postReactions.js
// Likes on industry expert, counsellor and college posts (there is no dislike). A student likes a post at most once;
// the post's likesCount is recounted after every change so it never drifts.
const mongoose = require("mongoose");
const PostReaction = require("../models/PostReaction");
const ExpertPost = require("../models/ExpertPost");
const CounsellorPost = require("../models/CounsellorPost");
const CollegePost = require("../models/CollegePost");

const POST_MODELS = { expert: ExpertPost, counsellor: CounsellorPost, college: CollegePost };

async function recount(postType, postId) {
  const likesCount = await PostReaction.countDocuments({ postType, postId: new mongoose.Types.ObjectId(String(postId)), value: 1 });
  await POST_MODELS[postType].updateOne({ _id: postId }, { $set: { likesCount } }, { timestamps: false });
  return { likesCount };
}

/** value: 1 = like, 0 = remove the like. Returns the new count and the student's reaction. */
async function react(postType, postId, userId, value) {
  if (value === 0) await PostReaction.deleteOne({ postType, postId, userId });
  else await PostReaction.updateOne({ postType, postId, userId }, { $set: { value } }, { upsert: true });
  const counts = await recount(postType, postId);
  return { postId, ...counts, myReaction: value };
}

/** { postId: 1 } for the posts the student liked. */
async function myReactions(postType, postIds, userId) {
  if (!postIds.length) return {};
  const rows = await PostReaction.find({ postType, userId, postId: { $in: postIds } }).select("postId value").lean();
  return Object.fromEntries(rows.map((r) => [String(r.postId), r.value]));
}

/** Parse the request body's reaction: "like" | "none" (or 1 / 0). */
function parseReaction(v) {
  if (v === "like" || v === 1) return 1;
  if (v === "none" || v === 0 || v === null) return 0;
  return undefined;
}

module.exports = { POST_MODELS, react, myReactions, parseReaction, recount };
