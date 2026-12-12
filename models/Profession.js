// models/Profession.js
// Professions an industry expert picks at registration (managed by super admin).
// Careers link professions (CareerCatalog.professionIds) so expert posts reach students of those careers.
const mongoose = require("mongoose");

const professionSchema = new mongoose.Schema(
  {
    professionId: { type: String, required: true, unique: true, trim: true, lowercase: true, match: /^[a-z0-9_]+$/ },
    name: { type: String, required: true, trim: true, maxlength: 80 },
    description: { type: String, default: "", trim: true, maxlength: 200 },
    order: { type: Number, default: 0 },
    isActive: { type: Boolean, default: true, index: true },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Profession", professionSchema);
