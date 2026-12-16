// models/CounsellorPost.js
const mongoose = require("mongoose");

const counsellorPostSchema = new mongoose.Schema(
  {
    counsellorId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Counsellor",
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
        "Career Counselling",
        "Academic Planning",
        "Stream Selection",
        "College Preparation",
        "Study Strategies",
        "Time Management",
        "Exam Preparation",
        "Motivation",
        "Mental Wellbeing",
        "Stress Management",
        "Scholarship Guidance",
        "General Student Guidance",
      ],
      default: "Academic Planning",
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

module.exports = mongoose.model("CounsellorPost", counsellorPostSchema);
