// routes/adminCareerContentRoutes.js — super admin career content (mounted at /api/admin/career-content)
const express = require("express");
const router = express.Router();
const protect = require("../middleware/authMiddleware");
const roleCheck = require("../middleware/roleMiddleware");
const c = require("../controllers/admin/careerContentController");

router.use(protect, roleCheck(["admin"]));

router.get("/interests", c.listInterests);
router.post("/interests", c.createInterest);
router.put("/interests/:interestId", c.updateInterest);

router.get("/professions", c.listProfessions);
router.post("/professions", c.createProfession);
router.put("/professions/:professionId", c.updateProfession);

router.get("/careers", c.listCareers);
router.post("/careers", c.createCareer);
router.get("/careers/:careerId", c.getCareer);
router.put("/careers/:careerId", c.updateCareer);
router.put("/careers/:careerId/explore-questions", c.updateExploreQuestions);
router.put("/careers/:careerId/path", c.updateCareerPath);
router.get("/careers/:careerId/journey", c.listJourneyItems);
router.post("/careers/:careerId/journey", c.createJourneyItem);

router.put("/journey/:missionId", c.updateJourneyItem);
router.delete("/journey/:missionId", c.deleteJourneyItem);

module.exports = router;
