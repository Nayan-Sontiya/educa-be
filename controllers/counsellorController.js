const Counsellor = require("../models/Counsellor");
const User = require("../models/User");
const bcrypt = require("bcryptjs");
const { findUserByEmail, normalizeEmail } = require("../utils/emailUniqueness");
const { matchState } = require("../utils/indianStates");
const { LANGUAGES, cleanList, cleanUrl } = require("../utils/expertProfileFields");
const { COUNSELLOR_TYPES, COUNSELLOR_SPECIALISATIONS } = require("../utils/counsellorProfileFields");
const { InputError, pickFromList } = require("../utils/professionalDashboard");

function validateEmail(email) {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(String(email).trim());
}

function validatePasswordStrength(pw) {
  if (!pw || typeof pw !== "string") return "Password is required";
  if (pw.length < 8) return "Password must be at least 8 characters long.";
  if (!/[A-Z]/.test(pw)) return "Password must contain at least one uppercase letter.";
  if (!/[a-z]/.test(pw)) return "Password must contain at least one lowercase letter.";
  if (!/[0-9]/.test(pw)) return "Password must contain at least one number.";
  if (!/[@$!%*?&#]/.test(pw)) return "Password must contain at least one special character.";
  return null;
}

exports.registerCounsellor = async (req, res) => {
  try {
    const {
      fullName,
      email,
      phone,
      password,
      confirmPassword,
      city,
      state,
      country,
      profilePhoto,
      counsellorTypes,
      organisation,
      yearsOfExperience,
      specialisations,
      bio,
      languages,
      qualification,
      linkedInUrl,
      websiteUrl,
      acceptTerms,
    } = req.body || {};

    if (
      !fullName ||
      !email ||
      !phone ||
      !password ||
      !confirmPassword ||
      !city ||
      !state ||
      !counsellorTypes ||
      !Array.isArray(counsellorTypes) ||
      counsellorTypes.length === 0 ||
      yearsOfExperience === undefined ||
      !specialisations ||
      !Array.isArray(specialisations) ||
      specialisations.length === 0 ||
      !bio ||
      !qualification ||
      acceptTerms !== true
    ) {
      return res.status(400).json({
        success: false,
        message: "Please complete all required fields.",
      });
    }

    if (String(fullName).trim().length > 100) {
      return res.status(400).json({
        success: false,
        message: "Full Name cannot exceed 100 characters.",
      });
    }

    if (!validateEmail(email)) {
      return res.status(400).json({
        success: false,
        message: "Please enter a valid email address.",
      });
    }

    if (password !== confirmPassword) {
      return res.status(400).json({
        success: false,
        message: "Passwords do not match.",
      });
    }

    const pwdErr = validatePasswordStrength(password);
    if (pwdErr) {
      return res.status(400).json({
        success: false,
        message: pwdErr,
      });
    }

    if (String(bio).trim().length > 1000) {
      return res.status(400).json({
        success: false,
        message: "Professional Bio cannot exceed 1,000 characters.",
      });
    }

    const years = Number(yearsOfExperience);
    if (!Number.isInteger(years) || years < 1 || years > 60) {
      return res.status(400).json({
        success: false,
        message: "Years of experience must be a whole number from 1 to 60.",
      });
    }

    // State, types, specialisations and languages come from fixed lists so students can filter by them.
    const stateName = matchState(state);
    if (!stateName) {
      return res.status(400).json({ success: false, message: "Please choose your state from the list." });
    }
    let types;
    let specs;
    try {
      types = pickFromList(counsellorTypes, COUNSELLOR_TYPES, { label: "counsellor type", min: 1, max: 3 });
      specs = pickFromList(specialisations, COUNSELLOR_SPECIALISATIONS, { label: "specialisation", min: 1, max: 5 });
    } catch (e) {
      if (e instanceof InputError) return res.status(400).json({ success: false, message: e.message });
      throw e;
    }
    const langs = cleanList(languages, 10, 40).filter((l) => LANGUAGES.includes(l));
    if (!langs.length) {
      return res.status(400).json({ success: false, message: "Choose at least one language you speak." });
    }
    const linkedIn = cleanUrl(linkedInUrl);
    const website = cleanUrl(websiteUrl);
    if (linkedIn === null || (linkedIn && !/(^|\.)linkedin\.com$/i.test(new URL(linkedIn).hostname))) {
      return res.status(400).json({ success: false, message: "LinkedIn link must be a linkedin.com address." });
    }
    if (website === null) {
      return res.status(400).json({ success: false, message: "Website link is not a valid web address." });
    }

    const normEmail = normalizeEmail(email);
    const existingUser = await findUserByEmail(normEmail);
    const existingCounsellor = await Counsellor.findOne({ email: normEmail });

    if (existingUser || existingCounsellor) {
      return res.status(409).json({
        success: false,
        message: "An account already exists with this email address.",
      });
    }

    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash(password, salt);

    const user = await User.create({
      name: String(fullName).trim(),
      email: normEmail,
      password: passwordHash,
      role: "counsellor",
      phone: String(phone).trim(),
      city: String(city).trim(),
      state: stateName,
      isOnboarded: false,
    });

    const counsellor = await Counsellor.create({
      userId: user._id,
      fullName: String(fullName).trim(),
      email: normEmail,
      phone: String(phone).trim(),
      city: String(city).trim(),
      state: stateName,
      country: country ? String(country).trim() : "India",
      profilePhoto: profilePhoto ? String(profilePhoto).trim() : "",

      counsellorTypes: types,
      organisation: organisation ? String(organisation).trim().slice(0, 100) : "",
      yearsOfExperience: years,
      specialisations: specs,
      bio: String(bio).trim(),
      languages: langs,
      qualification: String(qualification).trim().slice(0, 150),
      linkedInUrl: linkedIn,
      websiteUrl: website,
      verificationStatus: "Pending",
    });

    return res.status(201).json({
      success: true,
      data: {
        counsellorId: counsellor._id,
        fullName: counsellor.fullName,
        verificationStatus: counsellor.verificationStatus,
      },
      message:
        "Thank you for registering as a Counsellor on UtthanAI. Your profile has been submitted for verification. Our team will review your application, and you will be able to access your dashboard once your profile has been approved.",
    });
  } catch (error) {
    console.error("registerCounsellor error:", error);
    return res.status(500).json({
      success: false,
      message: "Internal server error occurred while registering counsellor.",
    });
  }
};

/** GET /api/counsellors/admin - List all counsellors for Super Admin */
exports.getAllCounsellorsAdmin = async (req, res) => {
  try {
    const { status, search } = req.query || {};
    const query = {};

    if (status && status !== "All") {
      query.verificationStatus = status;
    }

    if (search) {
      const regex = new RegExp(String(search).trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");
      query.$or = [
        { fullName: regex },
        { email: regex },
        { qualification: regex },
        { organisation: regex },
        { counsellorTypes: regex },
        { specialisations: regex },
      ];
    }

    const counsellors = await Counsellor.find(query).sort({ createdAt: -1 });

    const totalCount = await Counsellor.countDocuments();
    const pendingCount = await Counsellor.countDocuments({ verificationStatus: "Pending" });
    const verifiedCount = await Counsellor.countDocuments({ verificationStatus: "Verified" });
    const rejectedCount = await Counsellor.countDocuments({ verificationStatus: "Rejected" });
    const suspendedCount = await Counsellor.countDocuments({ verificationStatus: "Suspended" });

    res.json({
      success: true,
      data: counsellors,
      counts: {
        total: totalCount,
        pending: pendingCount,
        verified: verifiedCount,
        rejected: rejectedCount,
        suspended: suspendedCount,
      },
    });
  } catch (err) {
    console.error("getAllCounsellorsAdmin error:", err);
    res.status(500).json({ success: false, message: "Could not fetch counsellors." });
  }
};

/** PUT /api/counsellors/admin/:id/status - Super Admin Approve/Reject/Suspend Counsellor */
exports.updateCounsellorStatusAdmin = async (req, res) => {
  try {
    const { id } = req.params;
    const { status, rejectionReason, reviewNote } = req.body || {};

    if (!["Verified", "Rejected", "Suspended", "Pending"].includes(status)) {
      return res.status(400).json({ success: false, message: "Invalid verification status." });
    }

    if (status === "Rejected" && (!rejectionReason || !String(rejectionReason).trim())) {
      return res.status(400).json({ success: false, message: "Rejection reason is mandatory when rejecting an application." });
    }

    const counsellor = await Counsellor.findById(id);
    if (!counsellor) {
      return res.status(404).json({ success: false, message: "Counsellor profile not found." });
    }

    counsellor.verificationStatus = status;
    if (rejectionReason !== undefined) counsellor.rejectionReason = String(rejectionReason).trim();
    if (reviewNote !== undefined) counsellor.reviewNote = String(reviewNote).trim();

    await counsellor.save();

    res.json({
      success: true,
      data: counsellor,
      message: `Counsellor application status updated to ${status}.`,
    });
  } catch (err) {
    console.error("updateCounsellorStatusAdmin error:", err);
    res.status(500).json({ success: false, message: "Could not update counsellor status." });
  }
};

/** GET /api/counsellors/me - Get current logged-in counsellor profile */
exports.getCounsellorMeProfile = async (req, res) => {
  try {
    const userId = req.user._id || req.user.id; // JWT payload carries `id`
    const counsellor = await Counsellor.findOne({ userId });

    if (!counsellor) {
      return res.status(404).json({ success: false, message: "Counsellor profile not found." });
    }

    res.json({
      success: true,
      data: counsellor,
    });
  } catch (err) {
    console.error("getCounsellorMeProfile error:", err);
    res.status(500).json({ success: false, message: "Could not fetch profile." });
  }
};

/** PUT /api/counsellors/me/onboarding { headline, bio, languages } — first login after approval */
exports.updateCounsellorOnboarding = async (req, res) => {
  try {
    const userId = req.user._id || req.user.id; // JWT payload carries `id`
    const counsellor = await Counsellor.findOne({ userId });

    if (!counsellor) {
      return res.status(404).json({ success: false, message: "Counsellor profile not found." });
    }

    const { headline, bio, languages } = req.body || {};
    const cleanHeadline = String(headline || "").trim();
    const cleanBio = String(bio || "").trim();
    const cleanLanguages = cleanList(languages, 10, 40).filter((l) => LANGUAGES.includes(l));

    if (!cleanHeadline) return res.status(400).json({ success: false, message: "Please add a headline." });
    if (cleanHeadline.length > 120) return res.status(400).json({ success: false, message: "Keep the headline under 120 characters." });
    if (!cleanBio) return res.status(400).json({ success: false, message: "Please add a short bio." });
    if (cleanBio.length > 1000) return res.status(400).json({ success: false, message: "Keep the bio under 1,000 characters." });
    if (!cleanLanguages.length) return res.status(400).json({ success: false, message: "Choose at least one language you speak." });

    counsellor.headline = cleanHeadline;
    counsellor.bio = cleanBio;
    counsellor.languages = cleanLanguages;
    counsellor.isOnboarded = true;
    await counsellor.save();
    await User.updateOne({ _id: counsellor.userId }, { $set: { isOnboarded: true } });

    res.json({ success: true, data: counsellor, message: "Your profile is ready." });
  } catch (err) {
    console.error("updateCounsellorOnboarding error:", err);
    res.status(500).json({ success: false, message: "Could not save your profile." });
  }
};
