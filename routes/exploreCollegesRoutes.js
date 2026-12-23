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
router.put("/posts/:postId/reaction", c.reactToPost);
router.get("/:collegeId", c.getCollegeDetail);
router.get("/:collegeId/reviews", c.getReviews);
router.put("/:collegeId/review", c.saveReview);
router.delete("/:collegeId/review", c.deleteReview);
router.get("/:collegeId/posts", c.getPosts);

module.exports = router;
