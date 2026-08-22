// models/CollegePost.js
const mongoose = require("mongoose");

const collegePostSchema = new mongoose.Schema(
  {
    collegeId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "College",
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
      required: [true, "Post Category is required"],
      enum: [
        "Event",
        "Admission Update",
        "Achievement",
        "Scholarship",
        "Placement",
        "Workshop",
        "Seminar",
        "Cultural Activity",
        "Sports",
        "Campus Update",
        "General Announcement",
      ],
      default: "General Announcement",
      index: true,
    },
    status: {
      type: String,
      enum: ["published", "draft"],
      default: "published",
      index: true,
    },
    images: [{ type: String }],
    videoUrl: { type: String, trim: true },

    viewsCount: { type: Number, default: 0 },
    likesCount: { type: Number, default: 0 },
    savesCount: { type: Number, default: 0 },

    likedUserIds: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }],
    savedUserIds: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }],

    publishedAt: {
      type: Date,
      default: Date.now,
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model("CollegePost", collegePostSchema);
