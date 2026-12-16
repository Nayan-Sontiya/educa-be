// routes/exploreCounsellorsRoutes.js — Counsellors (student app)
const express = require("express");
const router = express.Router();
const protect = require("../middleware/authMiddleware");
const roleCheck = require("../middleware/roleMiddleware");
const c = require("../controllers/student/exploreCounsellorsController");

router.use(protect, roleCheck(["student"]));

router.get("/search", c.searchCounsellors);
router.get("/filters", c.getFilters);
router.put("/posts/:postId/reaction", c.reactToPost);
router.get("/:counsellorId", c.getCounsellorDetail);
router.get("/:counsellorId/reviews", c.getReviews);
router.put("/:counsellorId/review", c.saveReview);
router.delete("/:counsellorId/review", c.deleteReview);
router.get("/:counsellorId/posts", c.getPosts);

module.exports = router;
