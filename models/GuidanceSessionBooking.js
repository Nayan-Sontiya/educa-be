// models/GuidanceSessionBooking.js
const mongoose = require("mongoose");

const guidanceSessionBookingSchema = new mongoose.Schema(
  {
    studentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    professionalId: {
      type: mongoose.Schema.Types.ObjectId,
      required: true,
      index: true,
    },
    professionalType: {
      type: String,
      enum: ["industry_expert", "counsellor"],
      required: true,
    },
    professionalName: { type: String, required: true },
    professionalHeadline: { type: String },
    professionalPhoto: { type: String },

    studentName: { type: String, required: true },
    academicLevel: { type: String, default: "Class 12 / Undergraduate" },
    careerGoal: { type: String, default: "Academic & Career Growth" },

    subject: { type: String, required: true, trim: true },
    bookingReason: { type: String, required: true, trim: true },
    category: {
      type: String,
      default: "Career Guidance",
    },

    requestedDate: { type: Date, required: true },
    requestedTime: { type: String, required: true },
    durationMin: { type: Number, default: 30 },
    amount: { type: Number, required: true },

    status: {
      type: String,
      enum: [
        "Pending Approval",
        "Accepted",
        "Rejected",
        "Awaiting Payment",
        "Confirmed",
        "Cancelled",
        "Completed",
      ],
      default: "Pending Approval",
      index: true,
    },
    paymentStatus: {
      type: String,
      enum: ["unpaid", "paid"],
      default: "unpaid",
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model(
  "GuidanceSessionBooking",
  guidanceSessionBookingSchema
);
