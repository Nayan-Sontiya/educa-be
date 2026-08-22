// routes/collegeRoutes.js
const express = require("express");
const router = express.Router();
const {
  registerCollege,
  getAllColleges,
  getCollegeById,
  updateCollegeStatus,
  getCollegeMe,
  updateCollegeProfile,
  getPublicCollegeDetail,
} = require("../controllers/collegeController");
const protect = require("../middleware/authMiddleware");
const roleCheck = require("../middleware/roleMiddleware");

const adminOnly = roleCheck(["admin"]);

// Public college registration endpoint
router.post("/register", registerCollege);
router.get("/public/:id", getPublicCollegeDetail);

// Super Admin endpoints
router.get("/admin", protect, adminOnly, getAllColleges);
router.patch("/:id/status", protect, adminOnly, updateCollegeStatus);

// College Admin profile endpoints
router.get("/me", protect, getCollegeMe);
router.put("/me/profile", protect, roleCheck(["college_admin"]), updateCollegeProfile);

// Single college detail endpoint
router.get("/:id", protect, getCollegeById);

module.exports = router;
