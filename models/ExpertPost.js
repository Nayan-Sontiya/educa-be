// models/ExpertPost.js
const mongoose = require("mongoose");

const expertPostSchema = new mongoose.Schema(
  {
    expertId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "IndustryExpert",
      required: true,
      index: true,
    },
    title: {
      type: String,
      required: [true, "Post Title is required"],
      trim: true,
      maxlength: [150, "Post Title cannot exceed 150 characters"],
    },
    description: {
      type: String,
      required: [true, "Post Description is required"],
      trim: true,
      maxlength: [5000, "Post Description cannot exceed 5000 characters"],
    },
    category: {
      type: String,
      required: [true, "Category is required"],
      enum: [
        "Industry News",
        "Career Guidance",
        "Market Trends",
        "Skill Development",
        "Learning Resources",
        "Projects",
        "Case Studies",
        "Internship Opportunities",
        "Hiring Insights",
        "Events",
        "General Knowledge",
      ],
      default: "Career Guidance",
      index: true,
    },
    images: [{ type: String }],
    videoUrl: { type: String, trim: true },

    viewsCount: { type: Number, default: 0 },
    likesCount: { type: Number, default: 0 },
    dislikesCount: { type: Number, default: 0 },
    savesCount: { type: Number, default: 0 },

    publishedAt: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

module.exports = mongoose.model("ExpertPost", expertPostSchema);
