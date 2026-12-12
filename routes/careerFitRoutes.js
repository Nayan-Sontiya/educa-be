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
  markCareerInfoRead,
  rateCareerInterest,
  lockCareer,
  unlockCareer,
} = require("../controllers/student/careerFitController");

router.get("/dashboard", protect, roleCheck(["student"]), getCareerFitDashboard);
router.get("/detail/:careerId", protect, roleCheck(["student"]), getCareerDetail);
router.post("/shortlist", protect, roleCheck(["student"]), toggleShortlistCareer);
router.post("/preview/complete", protect, roleCheck(["student"]), completeCareerPreview);
router.get("/compare", protect, roleCheck(["student"]), compareCareers);
router.post("/start-journey", protect, roleCheck(["student"]), startCareerJourney);
router.post("/lock", protect, roleCheck(["student"]), lockCareer);
router.post("/unlock", protect, roleCheck(["student"]), unlockCareer);
router.post("/:careerId/read", protect, roleCheck(["student"]), markCareerInfoRead);
router.post("/:careerId/rate", protect, roleCheck(["student"]), rateCareerInterest);

module.exports = router;
