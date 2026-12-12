// routes/careerJourneyRoutes.js — student Career Journey (mounted at /api/career-journey)
const express = require("express");
const router = express.Router();
const protect = require("../middleware/authMiddleware");
const roleCheck = require("../middleware/roleMiddleware");
const c = require("../controllers/student/careerJourneyController");

router.use(protect, roleCheck(["student"]));

router.get("/dashboard", c.getJourneyDashboard);
router.get("/items/:missionId", c.getJourneyItem);
router.post("/items/:missionId/answers", c.submitJourneyAnswers);
router.post("/items/:missionId/complete", c.completeJourneyTask);
router.post("/items/:missionId/submit", c.submitJourneyProject);

router.get("/updates", c.getJourneyUpdates);
router.get("/updates/:postId", c.getJourneyUpdate);

module.exports = router;
