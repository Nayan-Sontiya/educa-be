// models/ProfessionalAvailability.js
const mongoose = require("mongoose");

const timePeriodSchema = new mongoose.Schema(
  {
    startTime: { type: String, required: true }, // e.g. "09:00 AM"
    endTime: { type: String, required: true }, // e.g. "12:00 PM"
  },
  { _id: false }
);

const dayScheduleSchema = new mongoose.Schema(
  {
    day: {
      type: String,
      required: true,
      enum: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"],
    },
    isAvailable: { type: Boolean, default: true },
    periods: [timePeriodSchema],
  },
  { _id: false }
);

const customSlotSchema = new mongoose.Schema(
  {
    date: { type: Date, required: true },
    timeSlot: { type: String, required: true }, // e.g. "06:00 PM - 06:30 PM"
    status: {
      type: String,
      enum: ["available", "booked", "blocked"],
      default: "available",
    },
    isOverride: { type: Boolean, default: true },
  },
  { _id: false }
);

const professionalAvailabilitySchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      unique: true,
      index: true,
    },
    userRole: {
      type: String,
      enum: ["industry_expert", "counsellor"],
      required: true,
    },

    // Session Configuration
    sessionDurationMin: {
      type: Number,
      enum: [30, 45, 60, 90],
      default: 30,
    },
    bufferTimeMin: {
      type: Number,
      default: 15,
      min: 0,
    },
    maxSessionsPerDay: {
      type: Number,
      default: 6,
      min: 1,
    },

    // Weekly Working Schedule
    weeklySchedule: [dayScheduleSchema],

    // Vacation Mode
    isVacationMode: { type: Boolean, default: false },
    vacationStartDate: { type: Date },
    vacationEndDate: { type: Date },
    vacationReason: { type: String, trim: true },

    // Manual Custom Slots & Overrides
    customSlots: [customSlotSchema],
  },
  { timestamps: true }
);

module.exports = mongoose.model(
  "ProfessionalAvailability",
  professionalAvailabilitySchema
);
