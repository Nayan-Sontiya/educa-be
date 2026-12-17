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
} = require("../controllers/counsellorDashboardController");

router.get("/overview", protect, roleCheck(["counsellor"]), getCounsellorDashboardOverview);
router.put("/profile", protect, roleCheck(["counsellor"]), updateCounsellorProfileFull);

router.get("/posts", protect, roleCheck(["counsellor"]), getCounsellorPosts);
router.post("/posts", protect, roleCheck(["counsellor"]), createCounsellorPost);
router.delete("/posts/:id", protect, roleCheck(["counsellor"]), deleteCounsellorPost);



module.exports = router;
