const express = require("express");
const router = express.Router();
const protect = require("../middleware/authMiddleware");
const roleCheck = require("../middleware/roleMiddleware");
const {
  getExpertDashboardOverview,
  updateExpertProfileFull,
  getExpertPosts,
  createExpertPost,
  deleteExpertPost,
  getSessionBookings,
  updateBookingStatus,
  getExpertEarnings,
} = require("../controllers/expertDashboardController");

router.get("/overview", protect, roleCheck(["industry_expert"]), getExpertDashboardOverview);
router.put("/profile", protect, roleCheck(["industry_expert"]), updateExpertProfileFull);

router.get("/posts", protect, roleCheck(["industry_expert"]), getExpertPosts);
router.post("/posts", protect, roleCheck(["industry_expert"]), createExpertPost);
router.delete("/posts/:id", protect, roleCheck(["industry_expert"]), deleteExpertPost);

router.get("/sessions", protect, roleCheck(["industry_expert"]), getSessionBookings);
router.put("/sessions/:id/status", protect, roleCheck(["industry_expert"]), updateBookingStatus);

router.get("/earnings", protect, roleCheck(["industry_expert"]), getExpertEarnings);

module.exports = router;
