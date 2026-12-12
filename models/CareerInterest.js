// models/CareerInterest.js
// Interests a student picks on first login (managed by super admin).
// interestId is permanent: careers and students link by it, so it is never edited.
const mongoose = require("mongoose");

const careerInterestSchema = new mongoose.Schema(
  {
    interestId: { type: String, required: true, unique: true, trim: true, lowercase: true, match: /^[a-z0-9_]+$/ },
    label: { type: String, required: true, trim: true, maxlength: 60 },
    icon: { type: String, default: "star-outline", trim: true },
    description: { type: String, default: "", trim: true, maxlength: 200 },
    order: { type: Number, default: 0 },
    isActive: { type: Boolean, default: true, index: true },
  },
  { timestamps: true }
);

module.exports = mongoose.model("CareerInterest", careerInterestSchema);
