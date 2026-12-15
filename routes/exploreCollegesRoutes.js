// routes/exploreCollegesRoutes.js — student Explore Colleges (mounted at /api/explore-colleges)
const express = require("express");
const router = express.Router();
const protect = require("../middleware/authMiddleware");
const roleCheck = require("../middleware/roleMiddleware");
const c = require("../controllers/student/exploreCollegesController");

router.use(protect, roleCheck(["student"]));
router.get("/suggested", c.getSuggested);
router.get("/search", c.searchColleges);
router.get("/filters", c.getFilters);
router.get("/:collegeId", c.getCollegeDetail);

module.exports = router;
