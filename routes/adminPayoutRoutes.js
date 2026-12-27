// routes/adminPayoutRoutes.js — super admin: experts' and counsellors' payout status, and UtthanAI's commission.
const express = require("express");
const router = express.Router();
const protect = require("../middleware/authMiddleware");
const roleCheck = require("../middleware/roleMiddleware");
const c = require("../controllers/payoutController");

router.use(protect, roleCheck(["admin"]));
router.get("/", c.adminList);
router.get("/settings", c.getSettings);
router.put("/settings", c.saveSettings);
router.post("/:userId/refresh", c.adminRefresh);

module.exports = router;
