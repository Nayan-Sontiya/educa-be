// routes/collegeRoutes.js
const express = require("express");
const router = express.Router();
const { registerCollege, getAllColleges, getCollegeById, updateCollegeStatus } = require("../controllers/collegeController");
const account = require("../controllers/collegeAccountController");
const protect = require("../middleware/authMiddleware");
const roleCheck = require("../middleware/roleMiddleware");

const adminOnly = [protect, roleCheck(["admin"])];
const collegeOnly = [protect, roleCheck(["college_admin"])];

// Public college registration endpoint
router.post("/register", registerCollege);

// The logged-in college admin's own college (app workspace)
router.get("/me", collegeOnly, account.getMyCollege);
router.put("/me/profile", collegeOnly, account.updateMyCollege);
router.post("/me/photo", collegeOnly, account.uploadMyCollegePhoto);
router.post("/me/photo/remove", collegeOnly, account.removeMyCollegePhoto);

// Super Admin endpoints (students see colleges through /api/explore-colleges)
router.get("/admin", adminOnly, getAllColleges);
router.patch("/:id/status", adminOnly, updateCollegeStatus);
router.get("/:id", adminOnly, getCollegeById);

module.exports = router;
