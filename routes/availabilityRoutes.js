const express = require("express");
const router = express.Router();
const protect = require("../middleware/authMiddleware");
const roleCheck = require("../middleware/roleMiddleware");
const {
  getAvailabilityConfig,
  updateWeeklySchedule,
  updateVacationMode,
  manageCustomSlot,
  getPublicBookableSlots,
} = require("../controllers/availabilityController");

// Professional management endpoints (Industry Experts & Counsellors)
router.get("/config", protect, roleCheck(["industry_expert", "counsellor"]), getAvailabilityConfig);
router.put("/weekly-schedule", protect, roleCheck(["industry_expert", "counsellor"]), updateWeeklySchedule);
router.put("/vacation-mode", protect, roleCheck(["industry_expert", "counsellor"]), updateVacationMode);
router.post("/custom-slot", protect, roleCheck(["industry_expert", "counsellor"]), manageCustomSlot);

// Student public endpoint
router.get("/public-slots/:professionalId", protect, getPublicBookableSlots);

module.exports = router;
