// models/SessionPaymentSettings.js — one platform-wide document the super admin edits:
// UtthanAI's share of each paid guidance session. A booking keeps the rate in force when it is paid,
// so changing it never touches sessions that are already paid for.
const mongoose = require("mongoose");

const sessionPaymentSettingsSchema = new mongoose.Schema(
  {
    _id: { type: String, default: "global" },
    commissionPercent: { type: Number, default: 15, min: 0, max: 50 },
    updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
  },
  { timestamps: true }
);

module.exports =
  mongoose.models.SessionPaymentSettings || mongoose.model("SessionPaymentSettings", sessionPaymentSettingsSchema);
