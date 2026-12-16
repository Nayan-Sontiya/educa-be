// models/PostReaction.js
// A student's like (1) or dislike (-1) on an industry expert's or counsellor's post. One per student per post.
// The post keeps likesCount / dislikesCount in step (see utils/postReactions.js).
const mongoose = require("mongoose");

const postReactionSchema = new mongoose.Schema(
  {
    postType: { type: String, enum: ["expert", "counsellor"], required: true },
    postId: { type: mongoose.Schema.Types.ObjectId, required: true },
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    value: { type: Number, enum: [1, -1], required: true },
  },
  { timestamps: true }
);

postReactionSchema.index({ postType: 1, postId: 1, userId: 1 }, { unique: true });
postReactionSchema.index({ userId: 1, postType: 1 });

module.exports = mongoose.model("PostReaction", postReactionSchema);
