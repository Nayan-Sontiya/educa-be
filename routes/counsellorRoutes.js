const express = require("express");
const router = express.Router();
const protect = require("../middleware/authMiddleware");
const roleCheck = require("../middleware/roleMiddleware");
const {
  registerCounsellor,
  getAllCounsellorsAdmin,
  updateCounsellorStatusAdmin,
  getCounsellorMeProfile,
  updateCounsellorOnboarding,
  forgotPasswordCounsellor,
} = require("../controllers/counsellorController");

// Public endpoints
router.post("/register", registerCounsellor);
router.post("/forgot-password", forgotPasswordCounsellor);

// Authenticated counsellor endpoints
router.get("/me", protect, roleCheck(["counsellor"]), getCounsellorMeProfile);
router.put("/me/onboarding", protect, roleCheck(["counsellor"]), updateCounsellorOnboarding);

// Super Admin management endpoints
router.get("/admin", protect, roleCheck(["admin"]), getAllCounsellorsAdmin);
router.put("/admin/:id/status", protect, roleCheck(["admin"]), updateCounsellorStatusAdmin);

module.exports = router;
