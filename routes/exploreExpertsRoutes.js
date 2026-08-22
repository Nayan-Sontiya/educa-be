const express = require("express");
const router = express.Router();
const protect = require("../middleware/authMiddleware");
const roleCheck = require("../middleware/roleMiddleware");
const {
  getExploreExpertsDashboard,
  browseExperts,
  toggleSaveExpert,
  getPublicExpertDetailWithFeed,
} = require("../controllers/student/exploreExpertsController");

router.get("/dashboard", protect, roleCheck(["student"]), getExploreExpertsDashboard);
router.get("/browse", protect, roleCheck(["student"]), browseExperts);
router.post("/toggle-save", protect, roleCheck(["student"]), toggleSaveExpert);
router.get("/detail/:expertId", protect, roleCheck(["student"]), getPublicExpertDetailWithFeed);

module.exports = router;
