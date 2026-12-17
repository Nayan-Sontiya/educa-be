// routes/availabilityRoutes.js — an industry expert's / counsellor's session times.
const express = require("express");
const router = express.Router();
const protect = require("../middleware/authMiddleware");
const roleCheck = require("../middleware/roleMiddleware");
const { getAvailability, saveAvailability } = require("../controllers/availabilityController");

router.get("/", protect, roleCheck(["industry_expert", "counsellor"]), getAvailability);
router.put("/", protect, roleCheck(["industry_expert", "counsellor"]), saveAvailability);

module.exports = router;
