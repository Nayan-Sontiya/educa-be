// utils/postReactions.js
// Like / dislike on industry expert and counsellor posts. A student has at most one reaction per post;
// the post's likesCount / dislikesCount are recounted after every change so they never drift.
const mongoose = require("mongoose");
const PostReaction = require("../models/PostReaction");
const ExpertPost = require("../models/ExpertPost");
const CounsellorPost = require("../models/CounsellorPost");

const POST_MODELS = { expert: ExpertPost, counsellor: CounsellorPost };

async function recount(postType, postId) {
  const rows = await PostReaction.aggregate([
    { $match: { postType, postId: new mongoose.Types.ObjectId(String(postId)) } },
    { $group: { _id: "$value", n: { $sum: 1 } } },
  ]);
  const likesCount = rows.find((r) => r._id === 1)?.n || 0;
  const dislikesCount = rows.find((r) => r._id === -1)?.n || 0;
  await POST_MODELS[postType].updateOne({ _id: postId }, { $set: { likesCount, dislikesCount } }, { timestamps: false });
  return { likesCount, dislikesCount };
}

/** value: 1 = like, -1 = dislike, 0 = remove. Returns the new counts and the student's reaction. */
async function react(postType, postId, userId, value) {
  if (value === 0) await PostReaction.deleteOne({ postType, postId, userId });
  else await PostReaction.updateOne({ postType, postId, userId }, { $set: { value } }, { upsert: true });
  const counts = await recount(postType, postId);
  return { postId, ...counts, myReaction: value };
}

/** { postId: 1 | -1 } for the given posts. */
async function myReactions(postType, postIds, userId) {
  if (!postIds.length) return {};
  const rows = await PostReaction.find({ postType, userId, postId: { $in: postIds } }).select("postId value").lean();
  return Object.fromEntries(rows.map((r) => [String(r.postId), r.value]));
}

/** Parse the request body's reaction: "like" | "dislike" | "none" (or 1 / -1 / 0). */
function parseReaction(v) {
  if (v === "like" || v === 1) return 1;
  if (v === "dislike" || v === -1) return -1;
  if (v === "none" || v === 0 || v === null) return 0;
  return undefined;
}

module.exports = { POST_MODELS, react, myReactions, parseReaction, recount };
