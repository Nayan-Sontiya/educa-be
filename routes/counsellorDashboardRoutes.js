const express = require("express");
const router = express.Router();
const protect = require("../middleware/authMiddleware");
const roleCheck = require("../middleware/roleMiddleware");
const c = require("../controllers/counsellorDashboardController");

const only = [protect, roleCheck(["counsellor"])];

router.get("/overview", only, c.getCounsellorDashboardOverview);
router.put("/profile", only, c.updateCounsellorProfileFull);
router.post("/photo", only, c.uploadCounsellorPhoto);
router.get("/reviews", only, c.getCounsellorReviews);

router.get("/posts", only, c.getCounsellorPosts);
router.post("/posts", only, c.createCounsellorPost);
router.put("/posts/:id", only, c.updateCounsellorPost);
router.delete("/posts/:id", only, c.deleteCounsellorPost);

module.exports = router;
