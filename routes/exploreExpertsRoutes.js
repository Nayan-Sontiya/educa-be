// routes/exploreExpertsRoutes.js — Meet Industry Experts (student app)
const express = require("express");
const router = express.Router();
const protect = require("../middleware/authMiddleware");
const roleCheck = require("../middleware/roleMiddleware");
const c = require("../controllers/student/exploreExpertsController");

router.use(protect, roleCheck(["student"]));

router.get("/suggested", c.getSuggested);
router.get("/search", c.searchExperts);
router.get("/filters", c.getFilters);
router.put("/posts/:postId/reaction", c.reactToPost);
router.get("/:expertId", c.getExpertDetail);
router.get("/:expertId/reviews", c.getExpertReviews);
router.put("/:expertId/review", c.saveExpertReview);
router.delete("/:expertId/review", c.deleteExpertReview);
router.get("/:expertId/posts", c.getExpertPosts);

module.exports = router;
