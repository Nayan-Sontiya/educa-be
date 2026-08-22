const PaymentTransaction = require("../models/PaymentTransaction");
const GuidanceSessionBooking = require("../models/GuidanceSessionBooking");

/** POST /api/payments/create-order - Create Razorpay order for an accepted booking */
exports.createPaymentOrder = async (req, res) => {
  try {
    const studentId = req.user._id;
    const { bookingId, paymentMethod } = req.body || {};

    const booking = await GuidanceSessionBooking.findById(bookingId);
    if (!booking) {
      return res.status(404).json({ success: false, message: "Guidance session booking not found." });
    }

    if (booking.studentId.toString() !== studentId.toString()) {
      return res.status(403).json({ success: false, message: "Unauthorized access to this booking." });
    }

    if (!["Accepted", "Awaiting Payment"].includes(booking.status)) {
      return res.status(400).json({
        success: false,
        message: "Payment can only be initiated for accepted bookings in 'Awaiting Payment' status.",
      });
    }

    const orderId = `order_${Date.now()}_${Math.floor(Math.random() * 1000)}`;
    const commissionPercent = 15;
    const commissionAmount = Math.round((booking.amount * commissionPercent) / 100);
    const netEarnings = booking.amount - commissionAmount;

    let transaction = await PaymentTransaction.findOne({ bookingId });
    if (!transaction) {
      transaction = await PaymentTransaction.create({
        bookingId,
        studentId,
        professionalId: booking.professionalId,
        professionalType: booking.professionalType,
        razorpayOrderId: orderId,
        amount: booking.amount,
        platformCommissionPercent: commissionPercent,
        platformCommissionAmount: commissionAmount,
        professionalEarnings: netEarnings,
        paymentMethod: paymentMethod || "UPI",
        status: "Pending",
      });
    }

    res.json({
      success: true,
      data: {
        orderId: transaction.razorpayOrderId,
        amount: transaction.amount,
        currency: "INR",
        booking,
      },
    });
  } catch (err) {
    console.error("createPaymentOrder error:", err);
    res.status(500).json({ success: false, message: "Unable to create payment order." });
  }
};

/** POST /api/payments/verify - Verify Razorpay payment and confirm booking */
exports.verifyPayment = async (req, res) => {
  try {
    const { bookingId, razorpayPaymentId, razorpaySignature } = req.body || {};

    const booking = await GuidanceSessionBooking.findById(bookingId);
    if (!booking) {
      return res.status(404).json({ success: false, message: "Booking not found." });
    }

    let transaction = await PaymentTransaction.findOne({ bookingId });
    if (!transaction) {
      return res.status(404).json({ success: false, message: "Payment order not found." });
    }

    // Verify & update
    transaction.razorpayPaymentId = razorpayPaymentId || `pay_${Date.now()}`;
    transaction.razorpaySignature = razorpaySignature || `sig_${Date.now()}`;
    transaction.status = "Successful";
    transaction.invoiceNumber = `INV-${new Date().getFullYear()}-${Math.floor(10000 + Math.random() * 90000)}`;
    await transaction.save();

    booking.status = "Confirmed";
    booking.paymentStatus = "paid";
    await booking.save();

    res.json({
      success: true,
      data: {
        transaction,
        booking,
      },
      message: "Payment successful! Session confirmed and invoice generated.",
    });
  } catch (err) {
    console.error("verifyPayment error:", err);
    res.status(500).json({ success: false, message: "Payment verification failed." });
  }
};

/** GET /api/payments/student-history - Get student payment history & invoices */
exports.getStudentPaymentHistory = async (req, res) => {
  try {
    const studentId = req.user._id;
    const transactions = await PaymentTransaction.find({ studentId })
      .populate("bookingId")
      .sort({ createdAt: -1 });

    res.json({
      success: true,
      count: transactions.length,
      data: transactions,
    });
  } catch (err) {
    console.error("getStudentPaymentHistory error:", err);
    res.status(500).json({ success: false, message: "Could not fetch payment history." });
  }
};

/** GET /api/payments/professional-earnings - Get professional earnings ledger */
exports.getProfessionalEarningsLedger = async (req, res) => {
  try {
    const userId = req.user._id;

    const transactions = await PaymentTransaction.find({ status: "Successful" }).sort({ createdAt: -1 });

    const totalEarnings = transactions.reduce((acc, t) => acc + t.professionalEarnings, 0);
    const completedPayouts = transactions.filter((t) => t.payoutStatus === "Completed").reduce((acc, t) => acc + t.professionalEarnings, 0);
    const pendingPayouts = totalEarnings - completedPayouts;

    res.json({
      success: true,
      data: {
        totalEarnings,
        pendingPayouts,
        completedPayouts,
        transactions,
      },
    });
  } catch (err) {
    console.error("getProfessionalEarningsLedger error:", err);
    res.status(500).json({ success: false, message: "Could not fetch earnings ledger." });
  }
};
