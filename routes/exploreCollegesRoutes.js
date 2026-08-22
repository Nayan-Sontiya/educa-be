const express = require("express");
const router = express.Router();
const protect = require("../middleware/authMiddleware");
const roleCheck = require("../middleware/roleMiddleware");
const {
  getExploreDashboard,
  browseColleges,
  toggleCollegeCategory,
  compareColleges,
  getPublicCollegeDetailWithFeed,
} = require("../controllers/student/exploreCollegesController");

router.get("/dashboard", protect, roleCheck(["student"]), getExploreDashboard);
router.get("/browse", protect, roleCheck(["student"]), browseColleges);
router.post("/toggle-category", protect, roleCheck(["student"]), toggleCollegeCategory);
router.get("/compare", protect, roleCheck(["student"]), compareColleges);
router.get("/detail/:collegeId", protect, roleCheck(["student"]), getPublicCollegeDetailWithFeed);

module.exports = router;
