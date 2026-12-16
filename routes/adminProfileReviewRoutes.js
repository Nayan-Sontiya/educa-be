// routes/adminProfileReviewRoutes.js — super admin: reviews of industry experts and counsellors
const express = require("express");
const router = express.Router();
const protect = require("../middleware/authMiddleware");
const roleCheck = require("../middleware/roleMiddleware");
const c = require("../controllers/admin/profileReviewsController");

router.use(protect, roleCheck(["admin"]));
router.get("/", c.listReviews);
router.put("/:reviewId/status", c.setStatus);

module.exports = router;
