const express = require("express");
const router = express.Router();
const protect = require("../middleware/authMiddleware");
const roleCheck = require("../middleware/roleMiddleware");
const {
  registerExpert,
  getAllExpertsAdmin,
  updateExpertStatusAdmin,
  updateExpertProfessionAdmin,
  getExpertMeProfile,
  updateExpertOnboarding,
  forgotPasswordExpert,
} = require("../controllers/expertController");

// Public expert endpoints
router.post("/register", registerExpert);
router.post("/forgot-password", forgotPasswordExpert);

// Logged-in Expert endpoints
router.get("/me", protect, roleCheck(["industry_expert"]), getExpertMeProfile);
router.put("/me/onboarding", protect, roleCheck(["industry_expert"]), updateExpertOnboarding);

// Super Admin management endpoints
router.get("/admin", protect, roleCheck(["admin"]), getAllExpertsAdmin);
router.put("/admin/:id/status", protect, roleCheck(["admin"]), updateExpertStatusAdmin);
router.put("/admin/:id/profession", protect, roleCheck(["admin"]), updateExpertProfessionAdmin);

module.exports = router;
