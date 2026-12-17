// routes/bookingRoutes.js — guidance sessions. Students book; industry experts and counsellors reply.
const express = require("express");
const router = express.Router();
const protect = require("../middleware/authMiddleware");
const roleCheck = require("../middleware/roleMiddleware");
const c = require("../controllers/bookingController");

const student = [protect, roleCheck(["student"])];
const professional = [protect, roleCheck(["industry_expert", "counsellor"])];

router.get("/slots/:kind/:id", ...student, c.getSlots);
router.get("/mine", ...student, c.getMine);
router.post("/", ...student, c.createBooking);
router.put("/:id/cancel", ...student, c.cancelMine);

router.get("/professional", ...professional, c.getProfessional);
router.put("/:id/respond", ...professional, c.respond);
router.put("/:id/cancel-session", ...professional, c.cancelByProfessional);
router.put("/:id/complete", ...professional, c.complete);

module.exports = router;
