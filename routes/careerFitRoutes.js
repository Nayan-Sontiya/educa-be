const express = require("express");
const router = express.Router();
const protect = require("../middleware/authMiddleware");
const roleCheck = require("../middleware/roleMiddleware");
const {
  getCareerFitDashboard,
  getCareerDetail,
  toggleShortlistCareer,
  completeCareerPreview,
  compareCareers,
  startCareerJourney,
} = require("../controllers/student/careerFitController");

router.get("/dashboard", protect, roleCheck(["student"]), getCareerFitDashboard);
router.get("/detail/:careerId", protect, roleCheck(["student"]), getCareerDetail);
router.post("/shortlist", protect, roleCheck(["student"]), toggleShortlistCareer);
router.post("/preview/complete", protect, roleCheck(["student"]), completeCareerPreview);
router.get("/compare", protect, roleCheck(["student"]), compareCareers);
router.post("/start-journey", protect, roleCheck(["student"]), startCareerJourney);

module.exports = router;
