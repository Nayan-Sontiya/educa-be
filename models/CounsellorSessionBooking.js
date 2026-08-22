// models/CounsellorSessionBooking.js
const mongoose = require("mongoose");

const counsellorSessionBookingSchema = new mongoose.Schema(
  {
    counsellorId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Counsellor",
      required: true,
      index: true,
    },
    studentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    studentName: { type: String, required: true },
    academicLevel: { type: String, default: "Class 11 CBSE" },
    careerGoal: { type: String, default: "Engineering / Technology" },
    bookingReason: { type: String, required: true },

    requestedDate: { type: Date, required: true },
    requestedTime: { type: String, required: true },
    durationMin: { type: Number, default: 30 },
    amount: { type: Number, required: true },

    status: {
      type: String,
      enum: ["pending", "accepted", "rejected", "completed", "cancelled"],
      default: "pending",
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
  "CounsellorSessionBooking",
  counsellorSessionBookingSchema
);
