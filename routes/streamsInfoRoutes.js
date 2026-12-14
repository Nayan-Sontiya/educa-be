// routes/streamsInfoRoutes.js — student Streams Info (mounted at /api/streams-info)
const express = require("express");
const router = express.Router();
const protect = require("../middleware/authMiddleware");
const roleCheck = require("../middleware/roleMiddleware");
const c = require("../controllers/student/streamsInfoController");

router.use(protect, roleCheck(["student"]));
router.get("/", c.getStreamsInfo);
router.put("/profile", c.saveAcademicProfile);
router.put("/my-route", c.saveMyRoute);

module.exports = router;
