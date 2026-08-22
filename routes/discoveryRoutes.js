const express = require("express");
const router = express.Router();
const protect = require("../middleware/authMiddleware");
const roleCheck = require("../middleware/roleMiddleware");
const {
  getDiscoveryHome,
  getCategoryActivities,
  getActivityDetail,
  saveActivityProgress,
  completeActivity,
  getDiscoveryTimeline,
  toggleFavoriteActivity,
} = require("../controllers/student/discoveryController");

router.get("/home", protect, roleCheck(["student"]), getDiscoveryHome);
router.get("/category/:categoryId", protect, roleCheck(["student"]), getCategoryActivities);
router.get("/activity/:activityId", protect, roleCheck(["student"]), getActivityDetail);
router.post("/progress", protect, roleCheck(["student"]), saveActivityProgress);
router.post("/complete", protect, roleCheck(["student"]), completeActivity);
router.get("/timeline", protect, roleCheck(["student"]), getDiscoveryTimeline);
router.post("/favorite", protect, roleCheck(["student"]), toggleFavoriteActivity);

module.exports = router;
