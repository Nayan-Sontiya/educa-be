const express = require("express");
const router = express.Router();
const protect = require("../middleware/authMiddleware");
const roleCheck = require("../middleware/roleMiddleware");
const {
  getExploreCounsellorsDashboard,
  browseCounsellors,
  toggleSaveCounsellor,
  getPublicCounsellorDetailWithFeed,
} = require("../controllers/student/exploreCounsellorsController");

router.get("/dashboard", protect, roleCheck(["student"]), getExploreCounsellorsDashboard);
router.get("/browse", protect, roleCheck(["student"]), browseCounsellors);
router.post("/toggle-save", protect, roleCheck(["student"]), toggleSaveCounsellor);
router.get("/detail/:counsellorId", protect, roleCheck(["student"]), getPublicCounsellorDetailWithFeed);

module.exports = router;
