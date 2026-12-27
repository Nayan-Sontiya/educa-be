// models/ProfessionalPayout.js — where an industry expert's or counsellor's session earnings are paid.
// The full PAN and bank account number go to Razorpay (a Route "linked account") and are never kept
// here: we keep only the last 4 digits so people can recognise what they entered. No record = not added.
const mongoose = require("mongoose");

const STATUSES = ["being_verified", "verified", "needs_fix"];

const issueSchema = new mongoose.Schema(
  {
    field: { type: String, default: "" },
    message: { type: String, default: "" },
  },
  { _id: false }
);

const professionalPayoutSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, unique: true },
    role: { type: String, enum: ["industry_expert", "counsellor"], required: true },
    status: { type: String, enum: STATUSES, required: true },
    holderName: { type: String, trim: true, default: "" },
    panLast4: { type: String, default: "" },
    accountLast4: { type: String, default: "" },
    ifsc: { type: String, default: "" },
    beneficiaryName: { type: String, trim: true, default: "" },
    address: {
      line: { type: String, default: "" },
      city: { type: String, default: "" },
      state: { type: String, default: "" },
      postalCode: { type: String, default: "" },
    },
    razorpay: {
      accountId: { type: String, default: "" },
      stakeholderId: { type: String, default: "" },
      productId: { type: String, default: "" },
      activationStatus: { type: String, default: "" },
    },
    /** What Razorpay asked to fix (status needs_fix). */
    issues: { type: [issueSchema], default: [] },
    submittedAt: { type: Date, default: null },
    verifiedAt: { type: Date, default: null },
    checkedAt: { type: Date, default: null },
  },
  { timestamps: true }
);

professionalPayoutSchema.index({ "razorpay.accountId": 1 });
professionalPayoutSchema.statics.STATUSES = STATUSES;

module.exports = mongoose.models.ProfessionalPayout || mongoose.model("ProfessionalPayout", professionalPayoutSchema);
