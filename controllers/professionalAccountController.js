// controllers/professionalAccountController.js — Account settings for industry experts and counsellors:
// login details (email / mobile, changed only after the OTP check in /api/users/me/contact-change),
// account status, and deleting the account. Password change stays at POST /api/auth/change-password.
const bcrypt = require("bcryptjs");
const User = require("../models/User");
const { uid } = require("../utils/professionalDashboard");
const { ROLES, deletionImpact, removeProfessional } = require("../utils/professionalAccount");
const { normalize10 } = require("../utils/firebasePhoneVerification");
const { assertEmailAvailable, EMAIL_IN_USE_MESSAGE } = require("../utils/emailUniqueness");

const MOBILE_RE = /^[6-9]\d{9}$/;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

class AccountError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

function handle(fn, failMessage) {
  return async (req, res) => {
    try {
      await fn(req, res);
    } catch (err) {
      if (err instanceof AccountError) return res.status(err.status).json({ success: false, message: err.message });
      if (err?.code === 11000) return res.status(409).json({ success: false, message: EMAIL_IN_USE_MESSAGE });
      console.error(failMessage, err);
      res.status(500).json({ success: false, message: failMessage });
    }
  };
}

async function load(req) {
  const user = await User.findById(uid(req));
  if (!user || !ROLES[user.role]) throw new AccountError(404, "Account not found.");
  const profile = await ROLES[user.role].Profile.findOne({ userId: user._id });
  return { user, profile };
}

async function shape(user, profile) {
  return {
    account: {
      name: profile?.fullName || user.name || "",
      role: user.role,
      roleLabel: ROLES[user.role].label,
      email: user.email || "",
      phone: normalize10(user.phone || "") || user.phone || "",
      verificationStatus: profile?.verificationStatus || "Pending",
      rejectionReason: profile?.verificationStatus === "Rejected" ? profile.rejectionReason || "" : "",
      memberSince: user.createdAt,
    },
    deleteImpact: await deletionImpact(user, profile),
  };
}

/** GET /api/account */
exports.getAccount = handle(async (req, res) => {
  const { user, profile } = await load(req);
  res.json({ success: true, data: await shape(user, profile) });
}, "Could not load your account.");

/**
 * PUT /api/account/contact { email?, phone? } — save a new login email and/or mobile after its OTP was
 * verified. Updates the login and the public profile together so they never disagree.
 */
exports.updateContact = handle(async (req, res) => {
  const { user, profile } = await load(req);
  const { email, phone } = req.body || {};
  if (email === undefined && phone === undefined) throw new AccountError(400, "Enter a new email or mobile number.");
  const pending = user.pendingContactChange || {};
  const changes = {};

  if (email !== undefined) {
    const next = String(email || "").trim().toLowerCase();
    if (!EMAIL_RE.test(next)) throw new AccountError(400, "Enter a valid email address.");
    if (next !== String(user.email || "").toLowerCase()) {
      if (!pending.email?.verified || pending.email.value !== next) throw new AccountError(400, "Verify the new email with the code we sent before saving.");
      const check = await assertEmailAvailable(next, { excludeUserId: user._id });
      if (!check.ok) throw new AccountError(check.status, check.message);
      const Profile = ROLES[user.role].Profile;
      if (await Profile.exists({ email: next, userId: { $ne: user._id } })) throw new AccountError(409, EMAIL_IN_USE_MESSAGE);
      changes.email = next;
    }
  }

  if (phone !== undefined) {
    const next = normalize10(String(phone || ""));
    if (!MOBILE_RE.test(next)) throw new AccountError(400, "Enter a valid 10-digit mobile number.");
    if (next !== normalize10(user.phone || "")) {
      if (!pending.phone?.verified || normalize10(pending.phone.normalized || pending.phone.value || "") !== next) {
        throw new AccountError(400, "Verify the new mobile number with the SMS code before saving.");
      }
      changes.phone = next;
    }
  }

  if (!Object.keys(changes).length) throw new AccountError(400, "That is already your email and mobile number.");
  Object.assign(user, changes);
  user.pendingContactChange = undefined;
  await user.save();
  if (profile) {
    Object.assign(profile, changes);
    await profile.save();
  }
  res.json({ success: true, data: await shape(user, profile), message: "Login details updated." });
}, "Could not update your login details.");

/** POST /api/account/delete { password, confirmText: "DELETE" } */
exports.deleteAccount = handle(async (req, res) => {
  const { user } = await load(req);
  const { password, confirmText } = req.body || {};
  if (String(confirmText || "").trim().toUpperCase() !== "DELETE") throw new AccountError(400, "Type DELETE to confirm.");
  if (!password) throw new AccountError(400, "Enter your password.");
  if (!user.password || !(await bcrypt.compare(String(password), user.password))) throw new AccountError(400, "Password is incorrect.");
  const { cancelledSessions } = await removeProfessional(user);
  res.json({ success: true, data: { cancelledSessions }, message: "Your account has been deleted." });
}, "Could not delete your account.");
