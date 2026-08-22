const express = require("express");
const router = express.Router();
const protect = require("../middleware/authMiddleware");
const roleCheck = require("../middleware/roleMiddleware");
const {
  createPaymentOrder,
  verifyPayment,
  getStudentPaymentHistory,
  getProfessionalEarningsLedger,
} = require("../controllers/paymentsController");

router.post("/create-order", protect, roleCheck(["student"]), createPaymentOrder);
router.post("/verify", protect, roleCheck(["student"]), verifyPayment);
router.get("/student-history", protect, roleCheck(["student"]), getStudentPaymentHistory);
router.get("/professional-earnings", protect, roleCheck(["industry_expert", "counsellor"]), getProfessionalEarningsLedger);

module.exports = router;
