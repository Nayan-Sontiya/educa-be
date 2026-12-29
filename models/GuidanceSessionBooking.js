// models/GuidanceSessionBooking.js — a student's guidance session with an industry expert or counsellor.
// Pending → Accepted → Completed; or Rejected / Cancelled / Expired. Each session has a price; online payment
// comes later, so new bookings stay "payment pending" (older free bookings have no price).
const mongoose = require("mongoose");

const STATUSES = ["Pending", "Accepted", "Rejected", "Cancelled", "Expired", "Completed"];
const PAYMENT_STATUSES = ["Pending", "Paid", "Refunded"];
/** Statuses that hold the time slot. */
const ACTIVE_STATUSES = ["Pending", "Accepted"];

const guidanceSessionBookingSchema = new mongoose.Schema(
  {
    studentId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    professionalType: { type: String, enum: ["industry_expert", "counsellor"], required: true },
    /** IndustryExpert / Counsellor document id */
    professionalId: { type: mongoose.Schema.Types.ObjectId, required: true, index: true },
    /** The professional's User id (ownership checks). */
    professionalUserId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },

    startAt: { type: Date, required: true, index: true },
    durationMin: { type: Number, required: true },
    /** Session price in whole rupees when it was requested. Missing on older free bookings. */
    priceInr: { type: Number, min: 0 },
    /** Set with priceInr. Stays Pending until online payment is built. */
    paymentStatus: { type: String, enum: PAYMENT_STATUSES },
    topic: { type: String, required: true, trim: true, maxlength: 100 },
    message: { type: String, required: true, trim: true, maxlength: 1000 },

    status: { type: String, enum: STATUSES, default: "Pending", index: true },
    /** Pending requests turn Expired after this. */
    expiresAt: { type: Date },
    respondedAt: { type: Date },
    responseNote: { type: String, trim: true, maxlength: 500 },
    /** Video call link the professional shares when accepting. */
    meetingLink: { type: String, trim: true },
    /** Google Calendar event behind meetingLink, created automatically on accept (deleted if cancelled). */
    meetEventId: { type: String, default: "" },
    cancelledBy: { type: String, enum: ["student", "professional"] },
    cancelReason: { type: String, trim: true, maxlength: 500 },
    cancelledAt: { type: Date },
    completedAt: { type: Date },

    /** "<professionalId>|<ISO start>" while the booking holds its slot; unset otherwise. Stops double booking. */
    slotLock: { type: String },
  },
  { timestamps: true }
);

guidanceSessionBookingSchema.index({ slotLock: 1 }, { unique: true, partialFilterExpression: { slotLock: { $type: "string" } } });

const GuidanceSessionBooking = mongoose.model("GuidanceSessionBooking", guidanceSessionBookingSchema);
GuidanceSessionBooking.STATUSES = STATUSES;
GuidanceSessionBooking.ACTIVE_STATUSES = ACTIVE_STATUSES;
GuidanceSessionBooking.PAYMENT_STATUSES = PAYMENT_STATUSES;
module.exports = GuidanceSessionBooking;
