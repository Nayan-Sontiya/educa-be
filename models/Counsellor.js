// models/Counsellor.js
const mongoose = require("mongoose");

const counsellorSchema = new mongoose.Schema(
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
    counsellorTypes: [{ type: String, required: true }],
    organisation: {
      type: String,
      trim: true,
    },
    yearsOfExperience: {
      type: Number,
      required: [true, "Years of Experience is required"],
      min: [1, "Years of Experience must be at least 1 year"],
    },
    specialisations: [{ type: String, required: true }],
    bio: {
      type: String,
      required: [true, "Professional Bio is required"],
      trim: true,
      maxlength: [1000, "Professional Bio cannot exceed 1000 characters"],
    },
    languages: [{ type: String }],
    qualification: {
      type: String,
      required: [true, "Highest Qualification is required"],
      trim: true,
    },
    linkedInUrl: { type: String, trim: true },
    websiteUrl: { type: String, trim: true },

    verificationStatus: {
      type: String,
      enum: ["Pending", "Verified", "Rejected", "Suspended"],
      default: "Pending",
      index: true,
    },
    rejectionReason: { type: String, trim: true },
    reviewNote: { type: String, trim: true },

    // What students see besides the registration details. Session times: ProfessionalAvailability.
    headline: { type: String, trim: true, maxlength: 120, default: "" },
    coverPhoto: { type: String, trim: true },

    profileViewsCount: { type: Number, default: 0 },
    /** Kept in step with visible ProfileReview documents (utils/profileReviews.js). */
    ratingAverage: { type: Number, default: 0 },
    ratingCount: { type: Number, default: 0 },
    profileCompletionPercent: { type: Number, default: 0 },
    isOnboarded: { type: Boolean, default: false },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Counsellor", counsellorSchema);
