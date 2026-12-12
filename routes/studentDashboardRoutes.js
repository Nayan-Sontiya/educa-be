const express = require("express");
const router = express.Router();
const protect = require("../middleware/authMiddleware");
const roleCheck = require("../middleware/roleMiddleware");
const {
  getStudentDashboard,
  reevaluateCareerDirection,
  globalSearch,
  saveStudentOnboarding,
  skipStudentOnboarding,
  getStudentOnboarding,
  getCareerInterestOptions,
} = require("../controllers/studentDashboardController");

router.get("/home", protect, roleCheck(["student"]), getStudentDashboard);
router.post("/reevaluate", protect, roleCheck(["student"]), reevaluateCareerDirection);
router.get("/search", protect, roleCheck(["student"]), globalSearch);

router.get("/onboarding/interests", protect, roleCheck(["student"]), getCareerInterestOptions);
router.get("/onboarding", protect, roleCheck(["student"]), getStudentOnboarding);
router.post("/onboarding", protect, roleCheck(["student"]), saveStudentOnboarding);
router.post("/onboarding/skip", protect, roleCheck(["student"]), skipStudentOnboarding);

module.exports = router;
