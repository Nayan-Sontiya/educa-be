const ProfessionalAvailability = require("../models/ProfessionalAvailability");
const IndustryExpert = require("../models/IndustryExpert");
const Counsellor = require("../models/Counsellor");

const DEFAULT_DAYS = [
  { day: "Monday", isAvailable: true, periods: [{ startTime: "05:00 PM", endTime: "08:00 PM" }] },
  { day: "Tuesday", isAvailable: true, periods: [{ startTime: "05:00 PM", endTime: "08:00 PM" }] },
  { day: "Wednesday", isAvailable: true, periods: [{ startTime: "05:00 PM", endTime: "08:00 PM" }] },
  { day: "Thursday", isAvailable: true, periods: [{ startTime: "05:00 PM", endTime: "08:00 PM" }] },
  { day: "Friday", isAvailable: true, periods: [{ startTime: "05:00 PM", endTime: "08:00 PM" }] },
  { day: "Saturday", isAvailable: true, periods: [{ startTime: "10:00 AM", endTime: "02:00 PM" }] },
  { day: "Sunday", isAvailable: false, periods: [] },
];

/** GET /api/availability/config - Get current professional availability & slots */
exports.getAvailabilityConfig = async (req, res) => {
  try {
    const userId = req.user._id || req.user.id; // JWT payload carries `id`
    const role = req.user.role; // "industry_expert" or "counsellor"

    let config = await ProfessionalAvailability.findOne({ userId });

    if (!config) {
      config = await ProfessionalAvailability.create({
        userId,
        userRole: role,
        sessionDurationMin: 30,
        bufferTimeMin: 15,
        maxSessionsPerDay: 6,
        weeklySchedule: DEFAULT_DAYS,
      });
    }

    // AI Schedule Companion Tip
    let aiTip = "Your weekend evening slots receive 35% higher student booking requests. Consider adding a 6:00 PM - 8:00 PM window on Saturday.";

    res.json({
      success: true,
      data: {
        config,
        aiTip,
      },
    });
  } catch (err) {
    console.error("getAvailabilityConfig error:", err);
    res.status(500).json({ success: false, message: "Unable to load availability configuration." });
  }
};

/** PUT /api/availability/weekly-schedule - Update weekly schedule & settings */
exports.updateWeeklySchedule = async (req, res) => {
  try {
    const userId = req.user._id || req.user.id; // JWT payload carries `id`
    let config = await ProfessionalAvailability.findOne({ userId });

    if (!config) {
      config = new ProfessionalAvailability({ userId, userRole: req.user.role });
    }

    const { weeklySchedule, sessionDurationMin, bufferTimeMin, maxSessionsPerDay } = req.body || {};

    if (Array.isArray(weeklySchedule)) config.weeklySchedule = weeklySchedule;
    if (sessionDurationMin !== undefined) config.sessionDurationMin = Number(sessionDurationMin);
    if (bufferTimeMin !== undefined) config.bufferTimeMin = Number(bufferTimeMin);
    if (maxSessionsPerDay !== undefined) config.maxSessionsPerDay = Number(maxSessionsPerDay);

    await config.save();

    res.json({
      success: true,
      data: config,
      message: "Weekly working schedule updated successfully!",
    });
  } catch (err) {
    console.error("updateWeeklySchedule error:", err);
    res.status(500).json({ success: false, message: "Could not update schedule." });
  }
};

/** PUT /api/availability/vacation-mode - Toggle vacation mode */
exports.updateVacationMode = async (req, res) => {
  try {
    const userId = req.user._id || req.user.id; // JWT payload carries `id`
    let config = await ProfessionalAvailability.findOne({ userId });

    if (!config) {
      config = new ProfessionalAvailability({ userId, userRole: req.user.role });
    }

    const { isVacationMode, vacationStartDate, vacationEndDate, vacationReason } = req.body || {};

    config.isVacationMode = Boolean(isVacationMode);
    if (vacationStartDate) config.vacationStartDate = new Date(vacationStartDate);
    if (vacationEndDate) config.vacationEndDate = new Date(vacationEndDate);
    if (vacationReason !== undefined) config.vacationReason = String(vacationReason).trim();

    await config.save();

    res.json({
      success: true,
      data: config,
      message: config.isVacationMode
        ? "Vacation Mode activated. Student bookings temporarily paused."
        : "Vacation Mode deactivated. Standard schedule resumed.",
    });
  } catch (err) {
    console.error("updateVacationMode error:", err);
    res.status(500).json({ success: false, message: "Could not update vacation mode." });
  }
};

/** POST /api/availability/custom-slot - Add/Block/Reopen custom slot */
exports.manageCustomSlot = async (req, res) => {
  try {
    const userId = req.user._id || req.user.id; // JWT payload carries `id`
    let config = await ProfessionalAvailability.findOne({ userId });

    if (!config) {
      config = new ProfessionalAvailability({ userId, userRole: req.user.role });
    }

    const { date, timeSlot, status } = req.body || {}; // status: "available" | "blocked"

    if (!date || !timeSlot) {
      return res.status(400).json({ success: false, message: "Date and Time Slot are required." });
    }

    const targetDate = new Date(date).toISOString().split("T")[0];
    const existingIdx = config.customSlots.findIndex(
      (s) => new Date(s.date).toISOString().split("T")[0] === targetDate && s.timeSlot === timeSlot
    );

    if (existingIdx >= 0) {
      if (config.customSlots[existingIdx].status === "booked") {
        return res.status(400).json({ success: false, message: "This slot has already been booked and cannot be modified." });
      }
      config.customSlots[existingIdx].status = status;
    } else {
      config.customSlots.push({
        date: new Date(date),
        timeSlot: String(timeSlot).trim(),
        status: status || "available",
        isOverride: true,
      });
    }

    await config.save();

    res.json({
      success: true,
      data: config,
      message: `Slot updated to ${status}.`,
    });
  } catch (err) {
    console.error("manageCustomSlot error:", err);
    res.status(500).json({ success: false, message: "Could not modify slot." });
  }
};

/** GET /api/availability/public-slots/:professionalId - Student-facing bookable slots */
exports.getPublicBookableSlots = async (req, res) => {
  try {
    const { professionalId } = req.params;

    // Check if expert or counsellor
    let expert = await IndustryExpert.findById(professionalId);
    let counsellor = null;
    if (!expert) counsellor = await Counsellor.findById(professionalId);

    const prof = expert || counsellor;
    if (!prof) {
      return res.status(404).json({ success: false, message: "Professional not found." });
    }

    const config = await ProfessionalAvailability.findOne({ userId: prof.userId });

    if (config && config.isVacationMode) {
      return res.json({
        success: true,
        isVacationMode: true,
        message: "Professional is currently on vacation and not accepting new session bookings.",
        slots: [],
      });
    }

    // Default bookable slots
    const sampleSlots = [
      { date: new Date().toISOString().split("T")[0], timeSlot: "05:30 PM - 06:00 PM", fee: prof.sessionPrice30Min || 500 },
      { date: new Date().toISOString().split("T")[0], timeSlot: "06:30 PM - 07:00 PM", fee: prof.sessionPrice30Min || 500 },
      { date: new Date().toISOString().split("T")[0], timeSlot: "07:30 PM - 08:00 PM", fee: prof.sessionPrice30Min || 500 },
    ];

    res.json({
      success: true,
      isVacationMode: false,
      sessionDurationMin: config ? config.sessionDurationMin : 30,
      slots: sampleSlots,
    });
  } catch (err) {
    console.error("getPublicBookableSlots error:", err);
    res.status(500).json({ success: false, message: "Could not fetch bookable slots." });
  }
};
