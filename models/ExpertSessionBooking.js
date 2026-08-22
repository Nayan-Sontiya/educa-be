// models/ExpertSessionBooking.js
const mongoose = require("mongoose");

const expertSessionBookingSchema = new mongoose.Schema(
  {
    expertId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "IndustryExpert",
      required: true,
      index: true,
    },
    studentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    studentName: { type: String, required: true },
    academicLevel: { type: String, default: "Class 12 Science" },
    careerGoal: { type: String, default: "Software Engineer" },
    bookingReason: { type: String, required: true },

    requestedDate: { type: Date, required: true },
    requestedTime: { type: String, required: true }, // e.g. "6:30 PM - 7:00 PM"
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
  "ExpertSessionBooking",
  expertSessionBookingSchema
);
