// models/AccountDeletionRequest.js
// A parent or teacher asked to delete their account in the app. Their school records (children's
// attendance, leaves, parent–teacher messages, teacher attendance) belong to the school, so the school
// admin (or the super admin) finishes the request: "completed" wipes the login and personal details and
// keeps the school records; "declined" gives the account back. The account is locked while pending.
const mongoose = require("mongoose");

const STATUSES = ["pending", "completed", "declined"];

const accountDeletionRequestSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    role: { type: String, enum: ["parent", "teacher"], required: true },
    /** Snapshot taken when asked, so the request still reads well after the details are wiped. */
    name: { type: String, required: true, trim: true },
    contact: { type: String, default: "", trim: true },
    /** The school that decides; null when the account isn't linked to a school (super admin decides). */
    schoolId: { type: mongoose.Schema.Types.ObjectId, ref: "School", default: null, index: true },
    reason: { type: String, default: "", trim: true, maxlength: 500 },
    status: { type: String, enum: STATUSES, default: "pending", index: true },
    decidedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    decidedAt: { type: Date },
    /** Why the school kept the account (for the record; the school tells the person). */
    declineReason: { type: String, default: "", trim: true, maxlength: 500 },
  },
  { timestamps: true }
);

accountDeletionRequestSchema.index({ userId: 1, status: 1 });
accountDeletionRequestSchema.statics.STATUSES = STATUSES;

module.exports = mongoose.model("AccountDeletionRequest", accountDeletionRequestSchema);
