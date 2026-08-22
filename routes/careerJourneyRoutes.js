const express = require("express");
const router = express.Router();
const protect = require("../middleware/authMiddleware");
const roleCheck = require("../middleware/roleMiddleware");
const {
  getJourneyDashboard,
  getMissionDetail,
  completeMission,
  toggleDailyTask,
  pauseResumeJourney,
  getStudentPortfolios,
} = require("../controllers/student/careerJourneyController");

router.get("/dashboard", protect, roleCheck(["student"]), getJourneyDashboard);
router.get("/mission/:missionId", protect, roleCheck(["student"]), getMissionDetail);
router.post("/complete-mission", protect, roleCheck(["student"]), completeMission);
router.post("/toggle-daily-task", protect, roleCheck(["student"]), toggleDailyTask);
router.post("/pause-resume", protect, roleCheck(["student"]), pauseResumeJourney);
router.get("/portfolio", protect, roleCheck(["student"]), getStudentPortfolios);

module.exports = router;
