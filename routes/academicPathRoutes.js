const express = require("express");
const router = express.Router();
const protect = require("../middleware/authMiddleware");
const roleCheck = require("../middleware/roleMiddleware");
const {
  getAcademicPathDashboard,
  saveAcademicPathway,
  confirmAcademicPathway,
  comparePathways,
  updateAcademicLevel,
} = require("../controllers/student/academicPathController");

router.get("/dashboard", protect, roleCheck(["student"]), getAcademicPathDashboard);
router.post("/save-pathway", protect, roleCheck(["student"]), saveAcademicPathway);
router.post("/confirm-pathway", protect, roleCheck(["student"]), confirmAcademicPathway);
router.get("/compare", protect, roleCheck(["student"]), comparePathways);
router.post("/update-level", protect, roleCheck(["student"]), updateAcademicLevel);

module.exports = router;
