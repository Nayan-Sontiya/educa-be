const IndustryExpert = require("../models/IndustryExpert");
const User = require("../models/User");
const Profession = require("../models/Profession");
const bcrypt = require("bcryptjs");
const { findUserByEmail, normalizeEmail } = require("../utils/emailUniqueness");
const { matchState } = require("../utils/indianStates");
const { cleanList, LANGUAGES } = require("../utils/expertProfileFields");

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

exports.registerExpert = async (req, res) => {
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
      jobTitle,
      company,
      industry: typedIndustry,
      professionId,
      primaryExpertise,
      yearsOfExperience,
      bio,
      linkedInUrl,
      websiteUrl,
      acceptTerms,
    } = req.body || {};

    // Profession comes from the super-admin list; older app versions still send a typed industry.
    let profession = null;
    if (professionId) {
      profession = await Profession.findOne({ professionId: String(professionId).trim(), isActive: true }).lean();
      if (!profession) {
        return res.status(400).json({ success: false, message: "Please choose a valid profession." });
      }
    }
    const industry = profession ? profession.name : typedIndustry;

    // 1. Mandatory Fields Check
    if (
      !fullName ||
      !email ||
      !phone ||
      !password ||
      !confirmPassword ||
      !city ||
      !state ||
      !jobTitle ||
      !company ||
      !industry ||
      !primaryExpertise ||
      yearsOfExperience === undefined ||
      !bio ||
      acceptTerms !== true
    ) {
      return res.status(400).json({
        success: false,
        message: "Please complete all required fields.",
      });
    }

    // 2. Full Name Length Check
    if (String(fullName).trim().length > 100) {
      return res.status(400).json({
        success: false,
        message: "Full Name cannot exceed 100 characters.",
      });
    }

    // State must come from the fixed list so students can filter by it.
    const stateName = matchState(state);
    if (!stateName) {
      return res.status(400).json({ success: false, message: "Please choose your state from the list." });
    }

    // 3. Email Format Check
    if (!validateEmail(email)) {
      return res.status(400).json({
        success: false,
        message: "Please enter a valid email address.",
      });
    }

    // 4. Password Mismatch Check
    if (password !== confirmPassword) {
      return res.status(400).json({
        success: false,
        message: "Passwords do not match.",
      });
    }

    // 5. Password Complexity Check
    const pwdErr = validatePasswordStrength(password);
    if (pwdErr) {
      return res.status(400).json({
        success: false,
        message: pwdErr,
      });
    }

    // 6. Bio Length Check
    if (String(bio).trim().length > 1000) {
      return res.status(400).json({
        success: false,
        message: "Professional Bio cannot exceed 1,000 characters.",
      });
    }

    // 7. Years of Experience Check
    if (Number(yearsOfExperience) < 1) {
      return res.status(400).json({
        success: false,
        message: "Years of Experience must be at least 1 year.",
      });
    }

    // 8. Duplicate Email Check across User & IndustryExpert
    const normEmail = normalizeEmail(email);
    const existingUser = await findUserByEmail(normEmail);
    const existingExpert = await IndustryExpert.findOne({ email: normEmail });

    if (existingUser || existingExpert) {
      return res.status(409).json({
        success: false,
        message: "An account already exists with this email address.",
      });
    }

    // 9. Hash Password & Create Records
    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash(password, salt);

    const user = await User.create({
      name: String(fullName).trim(),
      email: normEmail,
      password: passwordHash,
      role: "industry_expert",
      phone: String(phone).trim(),
      city: String(city).trim(),
      state: stateName,
      isOnboarded: false,
    });

    const expert = await IndustryExpert.create({
      userId: user._id,
      fullName: String(fullName).trim(),
      email: normEmail,
      phone: String(phone).trim(),
      city: String(city).trim(),
      state: stateName,
      country: country ? String(country).trim() : "India",
      profilePhoto: profilePhoto ? String(profilePhoto).trim() : "",

      jobTitle: String(jobTitle).trim(),
      company: String(company).trim(),
      industry: String(industry).trim(),
      professionId: profession ? profession.professionId : undefined,
      primaryExpertise: String(primaryExpertise).trim(),
      yearsOfExperience: Number(yearsOfExperience),
      bio: String(bio).trim(),
      linkedInUrl: linkedInUrl ? String(linkedInUrl).trim() : "",
      websiteUrl: websiteUrl ? String(websiteUrl).trim() : "",
      verificationStatus: "Pending",
    });

    return res.status(201).json({
      success: true,
      data: {
        expertId: expert._id,
        fullName: expert.fullName,
        verificationStatus: expert.verificationStatus,
      },
      message:
        "Thank you for registering as an Industry Expert on UtthanAI. Your profile has been submitted for verification. Our team will review your application, and you will be able to access your dashboard once your profile has been approved.",
    });
  } catch (error) {
    console.error("registerExpert error:", error);
    return res.status(500).json({
      success: false,
      message: "Internal server error occurred while registering industry expert.",
    });
  }
};

/** GET /api/experts/admin - List all experts for Super Admin */
exports.getAllExpertsAdmin = async (req, res) => {
  try {
    const { status, search } = req.query || {};
    const query = {};

    if (status && status !== "All") {
      query.verificationStatus = status;
    }

    if (search) {
      const regex = new RegExp(search.trim(), "i");
      query.$or = [
        { fullName: regex },
        { email: regex },
        { jobTitle: regex },
        { company: regex },
        { industry: regex },
        { primaryExpertise: regex },
      ];
    }

    const experts = await IndustryExpert.find(query).sort({ createdAt: -1 });

    const totalCount = await IndustryExpert.countDocuments();
    const pendingCount = await IndustryExpert.countDocuments({ verificationStatus: "Pending" });
    const verifiedCount = await IndustryExpert.countDocuments({ verificationStatus: "Verified" });
    const rejectedCount = await IndustryExpert.countDocuments({ verificationStatus: "Rejected" });
    const suspendedCount = await IndustryExpert.countDocuments({ verificationStatus: "Suspended" });

    res.json({
      success: true,
      data: experts,
      counts: {
        total: totalCount,
        pending: pendingCount,
        verified: verifiedCount,
        rejected: rejectedCount,
        suspended: suspendedCount,
      },
    });
  } catch (err) {
    console.error("getAllExpertsAdmin error:", err);
    res.status(500).json({ success: false, message: "Could not fetch industry experts." });
  }
};

/** PUT /api/experts/admin/:id/status - Super Admin Approve/Reject/Suspend Expert */
exports.updateExpertStatusAdmin = async (req, res) => {
  try {
    const { id } = req.params;
    const { status, rejectionReason, reviewNote } = req.body || {};

    if (!["Verified", "Rejected", "Suspended", "Pending"].includes(status)) {
      return res.status(400).json({ success: false, message: "Invalid verification status." });
    }

    const expert = await IndustryExpert.findById(id);
    if (!expert) {
      return res.status(404).json({ success: false, message: "Expert profile not found." });
    }

    expert.verificationStatus = status;
    if (rejectionReason !== undefined) expert.rejectionReason = rejectionReason;
    if (reviewNote !== undefined) expert.reviewNote = reviewNote;

    await expert.save();

    res.json({
      success: true,
      data: expert,
      message: `Expert application status updated to ${status}.`,
    });
  } catch (err) {
    console.error("updateExpertStatusAdmin error:", err);
    res.status(500).json({ success: false, message: "Could not update expert status." });
  }
};

/** PUT /api/experts/admin/:id/profession { professionId } - Super Admin sets or fixes an expert's profession */
exports.updateExpertProfessionAdmin = async (req, res) => {
  try {
    const profession = await Profession.findOne({ professionId: String(req.body?.professionId || "").trim() }).lean();
    if (!profession) {
      return res.status(400).json({ success: false, message: "Please choose a valid profession." });
    }
    const expert = await IndustryExpert.findByIdAndUpdate(
      req.params.id,
      { $set: { professionId: profession.professionId, industry: profession.name } },
      { new: true }
    );
    if (!expert) {
      return res.status(404).json({ success: false, message: "Expert profile not found." });
    }
    res.json({ success: true, data: expert, message: `Profession set to ${profession.name}.` });
  } catch (err) {
    console.error("updateExpertProfessionAdmin error:", err);
    res.status(500).json({ success: false, message: "Could not update expert profession." });
  }
};

const uid = (req) => req.user._id || req.user.id; // JWT payload carries `id`

/** GET /api/experts/me - Get current logged in expert profile */
exports.getExpertMeProfile = async (req, res) => {
  try {
    const expert = await IndustryExpert.findOne({ userId: uid(req) });
    if (!expert) {
      return res.status(404).json({ success: false, message: "Expert profile not found." });
    }
    res.json({ success: true, data: expert });
  } catch (err) {
    console.error("getExpertMeProfile error:", err);
    res.status(500).json({ success: false, message: "Unable to load profile." });
  }
};

/**
 * PUT /api/experts/me/onboarding { headline, bio, languages, skills }
 * First-login setup of what students see. Schedule and session settings live on the Availability page.
 */
exports.updateExpertOnboarding = async (req, res) => {
  try {
    const expert = await IndustryExpert.findOne({ userId: uid(req) });
    if (!expert) {
      return res.status(404).json({ success: false, message: "Expert profile not found." });
    }

    const { headline, bio, languages, skills } = req.body || {};
    const cleanHeadline = String(headline || "").trim();
    const cleanBio = String(bio || "").trim();
    const cleanLanguages = cleanList(languages, 10, 40).filter((l) => LANGUAGES.includes(l));

    if (!cleanHeadline) return res.status(400).json({ success: false, message: "Please add a headline." });
    if (cleanHeadline.length > 120) return res.status(400).json({ success: false, message: "Keep the headline under 120 characters." });
    if (!cleanBio) return res.status(400).json({ success: false, message: "Please add a short bio." });
    if (cleanBio.length > 1000) return res.status(400).json({ success: false, message: "Keep the bio under 1,000 characters." });
    if (!cleanLanguages.length) return res.status(400).json({ success: false, message: "Choose at least one language you speak." });

    expert.headline = cleanHeadline;
    expert.bio = cleanBio;
    expert.languages = cleanLanguages;
    expert.skills = cleanList(skills, 15, 40);
    expert.isOnboarded = true;
    await expert.save();
    await User.updateOne({ _id: expert.userId }, { $set: { isOnboarded: true } });

    res.json({ success: true, data: expert, message: "Your profile is ready." });
  } catch (err) {
    console.error("updateExpertOnboarding error:", err);
    res.status(500).json({ success: false, message: "Could not save your profile." });
  }
};
