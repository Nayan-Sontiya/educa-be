// models/College.js
const mongoose = require("mongoose");
const { COURSE_IDS } = require("../utils/courses");

const courseSchema = new mongoose.Schema(
  {
    /** From the fixed course list (utils/courses.js); links the college to careers. */
    courseId: { type: String, enum: [...COURSE_IDS, null], default: null },
    name: { type: String, required: true },
    department: { type: String },
    duration: { type: String, default: "" },
    eligibility: { type: String },
    admissionProcess: { type: String },
    intakeCapacity: { type: Number, default: null },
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

    collegeType: { type: String, enum: ["Government", "Private", "Deemed University", "Autonomous", null], default: null },
    /** Dummy colleges for demos (scripts/seedDemoColleges.js --remove deletes them). */
    isDemo: { type: Boolean, default: false },

    // Expanded Profile Management Fields
    logo: { type: String },
    coverImage: { type: String },
    about: { type: String },
    vision: { type: String },
    mission: { type: String },
    yearEstablished: { type: String },
    accreditation: { type: String, default: "" },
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
      placementRatePercent: { type: Number, default: null, min: 0, max: 100 },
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

    /** Admissions tag students see: "open" | "closed"; null = the college hasn't said. */
    admissionStatus: { type: String, enum: ["open", "closed", null], default: null },
    /** e.g. "Apply by 30 June for B.Tech" */
    admissionNote: { type: String, default: "", trim: true, maxlength: 200 },

    /** Kept in step with visible ProfileReview rows (targetType "college"). */
    ratingAverage: { type: Number, default: 0 },
    ratingCount: { type: Number, default: 0 },

    profileCompletionPercent: {
      type: Number,
      default: 0,
      min: 0,
      max: 100,
    },
  },
  { timestamps: true }
);

collegeSchema.index({ verificationStatus: 1, "courses.courseId": 1 });

module.exports = mongoose.model("College", collegeSchema);
