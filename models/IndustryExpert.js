// models/IndustryExpert.js
const mongoose = require("mongoose");

const industryExpertSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      unique: true,
      index: true,
    },
    fullName: {
      type: String,
      required: [true, "Full Name is required"],
      trim: true,
      maxlength: [100, "Full Name cannot exceed 100 characters"],
    },
    email: {
      type: String,
      required: [true, "Email Address is required"],
      unique: true,
      lowercase: true,
      trim: true,
      index: true,
    },
    phone: {
      type: String,
      required: [true, "Mobile Number is required"],
      trim: true,
    },
    city: {
      type: String,
      required: [true, "City is required"],
      trim: true,
    },
    state: {
      type: String,
      required: [true, "State is required"],
      trim: true,
    },
    country: {
      type: String,
      default: "India",
      trim: true,
    },
    profilePhoto: {
      type: String,
      trim: true,
    },

    // Professional Information
    jobTitle: {
      type: String,
      required: [true, "Current Job Title is required"],
      trim: true,
    },
    company: {
      type: String,
      required: [true, "Current Company is required"],
      trim: true,
    },
    /** Profession picked from the super-admin list (Profession.professionId). Links the expert's posts to careers. */
    professionId: {
      type: String,
      trim: true,
      index: true,
    },
    /** Display text; set to the profession name when professionId is chosen. */
    industry: {
      type: String,
      required: [true, "Industry is required"],
      trim: true,
    },
    primaryExpertise: {
      type: String,
      required: [true, "Primary Expertise is required"],
      trim: true,
    },
    yearsOfExperience: {
      type: Number,
      required: [true, "Years of Experience is required"],
      min: [1, "Years of Experience must be at least 1 year"],
    },
    bio: {
      type: String,
      required: [true, "Professional Bio is required"],
      trim: true,
      maxlength: [1000, "Professional Bio cannot exceed 1000 characters"],
    },
    linkedInUrl: {
      type: String,
      trim: true,
    },
    websiteUrl: {
      type: String,
      trim: true,
    },

    verificationStatus: {
      type: String,
      enum: ["Pending", "Verified", "Rejected", "Suspended"],
      default: "Pending",
      index: true,
    },
    rejectionReason: { type: String, trim: true },
    reviewNote: { type: String, trim: true },

    // Onboarding & Guidance Configuration
    headline: { type: String, trim: true, default: "Industry Expert & Student Mentor" },
    coverPhoto: { type: String, trim: true },
    skills: [{ type: String }],
    education: { type: String, trim: true },
    certifications: [{ type: String }],
    portfolioUrl: { type: String, trim: true },

    languages: [{ type: String }],
    availableDays: [{ type: String }],
    availableHours: { type: String, default: "6:00 PM - 9:00 PM" },
    sessionPrice30Min: { type: Number, default: 500 },
    sessionPrice60Min: { type: Number, default: 900 },
    breakDurationMin: { type: Number, default: 15 },
    isFreeSessionAvailable: { type: Boolean, default: false },

    profileViewsCount: { type: Number, default: 0 },
    /** Kept in step with visible ProfileReview documents (utils/profileReviews.js). */
    ratingAverage: { type: Number, default: 0 },
    ratingCount: { type: Number, default: 0 },
    profileCompletionPercent: { type: Number, default: 85 },
    isOnboarded: { type: Boolean, default: false },
  },
  { timestamps: true }
);

module.exports = mongoose.model("IndustryExpert", industryExpertSchema);
