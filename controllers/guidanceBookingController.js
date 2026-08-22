const GuidanceSessionBooking = require("../models/GuidanceSessionBooking");
const IndustryExpert = require("../models/IndustryExpert");
const Counsellor = require("../models/Counsellor");

/** POST /api/guidance-bookings/request - Submit new session booking request */
exports.createBookingRequest = async (req, res) => {
  try {
    const studentId = req.user._id;
    const {
      professionalId,
      professionalType,
      subject,
      bookingReason,
      category,
      requestedDate,
      requestedTime,
      durationMin,
    } = req.body || {};

    if (!professionalId || !professionalType || !subject || !bookingReason || !requestedDate || !requestedTime) {
      return res.status(400).json({
        success: false,
        message: "Professional ID, Professional Type, Subject, Purpose, Date, and Time Slot are required.",
      });
    }

    let prof = null;
    if (professionalType === "industry_expert") {
      prof = await IndustryExpert.findById(professionalId);
    } else {
      prof = await Counsellor.findById(professionalId);
    }

    if (!prof) {
      return res.status(404).json({ success: false, message: "Selected professional not found." });
    }

    const amount = (durationMin === 60 ? prof.sessionPrice60Min : prof.sessionPrice30Min) || 500;

    const booking = await GuidanceSessionBooking.create({
      studentId,
      professionalId,
      professionalType,
      professionalName: prof.fullName,
      professionalHeadline: prof.headline || `${prof.qualification || prof.jobTitle} • ${prof.organisation || prof.companyName || 'Expert'}`,
      professionalPhoto: prof.profilePhoto,
      studentName: req.user.name || req.user.email,
      subject: subject.trim(),
      bookingReason: bookingReason.trim(),
      category: category || "Career Guidance",
      requestedDate: new Date(requestedDate),
      requestedTime,
      durationMin: Number(durationMin) || 30,
      amount,
      status: "Pending Approval",
      paymentStatus: "unpaid",
    });

    res.status(201).json({
      success: true,
      data: booking,
      message: "Booking request submitted successfully! Pending approval from professional.",
    });
  } catch (err) {
    console.error("createBookingRequest error:", err);
    res.status(500).json({ success: false, message: "Unable to submit booking request." });
  }
};

/** GET /api/guidance-bookings/student - Get student's guidance session bookings */
exports.getStudentBookings = async (req, res) => {
  try {
    const studentId = req.user._id;
    const bookings = await GuidanceSessionBooking.find({ studentId }).sort({ createdAt: -1 });

    res.json({
      success: true,
      count: bookings.length,
      data: bookings,
    });
  } catch (err) {
    console.error("getStudentBookings error:", err);
    res.status(500).json({ success: false, message: "Could not fetch bookings." });
  }
};

/** GET /api/guidance-bookings/professional - Get professional's session requests */
exports.getProfessionalBookings = async (req, res) => {
  try {
    const userId = req.user._id;

    // Find expert or counsellor by userId
    let expert = await IndustryExpert.findOne({ userId });
    let counsellor = null;
    if (!expert) counsellor = await Counsellor.findOne({ userId });

    const prof = expert || counsellor;
    if (!prof) {
      return res.status(404).json({ success: false, message: "Professional profile not found." });
    }

    const bookings = await GuidanceSessionBooking.find({ professionalId: prof._id }).sort({ createdAt: -1 });

    res.json({
      success: true,
      count: bookings.length,
      data: bookings,
    });
  } catch (err) {
    console.error("getProfessionalBookings error:", err);
    res.status(500).json({ success: false, message: "Could not fetch professional bookings." });
  }
};

/** PUT /api/guidance-bookings/:id/respond - Accept or Reject booking request */
exports.respondToBookingRequest = async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body; // "Accepted" or "Rejected"

    const booking = await GuidanceSessionBooking.findById(id);
    if (!booking) {
      return res.status(404).json({ success: false, message: "Booking request not found." });
    }

    if (!["Accepted", "Rejected"].includes(status)) {
      return res.status(400).json({ success: false, message: "Invalid status response." });
    }

    booking.status = status === "Accepted" ? "Accepted" : "Rejected";
    await booking.save();

    res.json({
      success: true,
      data: booking,
      message: `Booking request ${status.toLowerCase()} successfully!`,
    });
  } catch (err) {
    console.error("respondToBookingRequest error:", err);
    res.status(500).json({ success: false, message: "Could not update booking status." });
  }
};

/** PUT /api/guidance-bookings/:id/cancel - Cancel booking */
exports.cancelBooking = async (req, res) => {
  try {
    const { id } = req.params;
    const booking = await GuidanceSessionBooking.findById(id);

    if (!booking) {
      return res.status(404).json({ success: false, message: "Booking not found." });
    }

    booking.status = "Cancelled";
    await booking.save();

    res.json({
      success: true,
      data: booking,
      message: "Guidance session booking cancelled.",
    });
  } catch (err) {
    console.error("cancelBooking error:", err);
    res.status(500).json({ success: false, message: "Could not cancel booking." });
  }
};
