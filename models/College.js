// models/College.js
const mongoose = require("mongoose");

const courseSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    department: { type: String },
    duration: { type: String, default: "4 Years" },
    eligibility: { type: String },
    admissionProcess: { type: String },
    intakeCapacity: { type: Number, default: 60 },
    feePerYear: { type: String },
  },
  { _id: true }
);

const collegeSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      maxlength: [150, "College name cannot exceed 150 characters"],
    },
    officialEmail: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    phone: {
      type: String,
      required: true,
      trim: true,
    },
    city: {
      type: String,
      required: true,
      trim: true,
    },
    state: {
      type: String,
      required: true,
      trim: true,
    },
    representative: {
      name: {
        type: String,
        required: true,
        trim: true,
      },
      designation: {
        type: String,
        required: true,
        trim: true,
      },
    },
    verificationStatus: {
      type: String,
      enum: ["Pending", "Verified", "Rejected", "Suspended", "Blocked"],
      default: "Pending",
    },
    rejectionReason: {
      type: String,
      trim: true,
    },
    reviewNote: {
      type: String,
      trim: true,
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
    },

    // Expanded Profile Management Fields
    logo: { type: String },
    coverImage: { type: String },
    about: { type: String },
    vision: { type: String },
    mission: { type: String },
    yearEstablished: { type: String },
    accreditation: { type: String, default: "NAAC Accredited / AICTE Approved" },
    website: { type: String },
    address: { type: String },

    courses: [courseSchema],

    feeDetails: {
      hostelFeePerYear: { type: String },
      scholarshipInfo: { type: String },
      otherCharges: { type: String },
    },

    campusInfo: {
      libraryInfo: { type: String },
      labsInfo: { type: String },
      hostelInfo: { type: String },
      sportsFacilities: { type: String },
      facilities: [{ type: String }],
      campusPhotos: [{ type: String }],
    },

    placements: {
      placementRatePercent: { type: Number, default: 85 },
      topRecruiters: [{ type: String }],
      avgPackage: { type: String },
      highestPackage: { type: String },
      internshipDetails: { type: String },
    },

    media: {
      galleryPhotos: [{ type: String }],
      videoUrls: [{ type: String }],
      brochurePdfUrl: { type: String },
    },

    profileCompletionPercent: {
      type: Number,
      default: 25,
      min: 0,
      max: 100,
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model("College", collegeSchema);
