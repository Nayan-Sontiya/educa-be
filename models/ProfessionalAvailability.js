// models/ProfessionalAvailability.js — when an industry expert or counsellor takes guidance sessions.
// Slots are worked out from this in utils/bookingTime.js (India Standard Time).
const mongoose = require("mongoose");

const timePeriodSchema = new mongoose.Schema(
  {
    startTime: { type: String, required: true }, // "17:00" (older documents: "05:00 PM")
    endTime: { type: String, required: true },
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

const professionalAvailabilitySchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, unique: true, index: true },
    userRole: { type: String, enum: ["industry_expert", "counsellor"], required: true },

    sessionDurationMin: { type: Number, enum: [30, 45, 60], default: 30 },
    /** Gap kept free after each session. */
    bufferTimeMin: { type: Number, enum: [0, 10, 15, 30], default: 15 },
    maxSessionsPerDay: { type: Number, min: 1, max: 12, default: 4 },
    /** Price of one session in whole rupees. Students can't book until it is set (no free sessions). */
    sessionPriceInr: { type: Number, min: 50, max: 20000, default: null },

    weeklySchedule: [dayScheduleSchema],
    /** Off = students see no free times (existing sessions stay). */
    acceptingBookings: { type: Boolean, default: true },
    /** Whole days off, "YYYY-MM-DD" (IST). */
    blockedDates: [{ type: String }],
  },
  { timestamps: true }
);

module.exports = mongoose.model("ProfessionalAvailability", professionalAvailabilitySchema);
