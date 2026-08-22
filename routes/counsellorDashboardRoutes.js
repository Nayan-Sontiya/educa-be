const express = require("express");
const router = express.Router();
const protect = require("../middleware/authMiddleware");
const roleCheck = require("../middleware/roleMiddleware");
const {
  getCounsellorDashboardOverview,
  updateCounsellorProfileFull,
  getCounsellorPosts,
  createCounsellorPost,
  deleteCounsellorPost,
  getSessionBookings,
  updateBookingStatus,
  getCounsellorEarnings,
} = require("../controllers/counsellorDashboardController");

router.get("/overview", protect, roleCheck(["counsellor"]), getCounsellorDashboardOverview);
router.put("/profile", protect, roleCheck(["counsellor"]), updateCounsellorProfileFull);

router.get("/posts", protect, roleCheck(["counsellor"]), getCounsellorPosts);
router.post("/posts", protect, roleCheck(["counsellor"]), createCounsellorPost);
router.delete("/posts/:id", protect, roleCheck(["counsellor"]), deleteCounsellorPost);

router.get("/sessions", protect, roleCheck(["counsellor"]), getSessionBookings);
router.put("/sessions/:id/status", protect, roleCheck(["counsellor"]), updateBookingStatus);

router.get("/earnings", protect, roleCheck(["counsellor"]), getCounsellorEarnings);

module.exports = router;
