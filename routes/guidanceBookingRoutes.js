const express = require("express");
const router = express.Router();
const protect = require("../middleware/authMiddleware");
const roleCheck = require("../middleware/roleMiddleware");
const {
  createBookingRequest,
  getStudentBookings,
  getProfessionalBookings,
  respondToBookingRequest,
  cancelBooking,
} = require("../controllers/guidanceBookingController");

router.post("/request", protect, roleCheck(["student"]), createBookingRequest);
router.get("/student", protect, roleCheck(["student"]), getStudentBookings);
router.get("/professional", protect, roleCheck(["industry_expert", "counsellor"]), getProfessionalBookings);
router.put("/:id/respond", protect, roleCheck(["industry_expert", "counsellor"]), respondToBookingRequest);
router.put("/:id/cancel", protect, cancelBooking);

module.exports = router;
