// controllers/accountDeletionController.js — "Delete account" for students, parents and teachers (app),
// and the deletion requests that school admins and the super admin decide (web).
const bcrypt = require("bcryptjs");
const mongoose = require("mongoose");
const User = require("../models/User");
const AccountDeletionRequest = require("../models/AccountDeletionRequest");
const del = require("../utils/accountDeletion");

const uid = (req) => req.user._id || req.user.id;
const SELF_ROLES = ["student", ...del.REQUEST_ROLES];

class DeletionError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

const handle = (message, fn) => async (req, res) => {
  try {
    await fn(req, res);
  } catch (err) {
    if (err instanceof DeletionError) return res.status(err.status).json({ success: false, message: err.message });
    console.error(message, err);
    res.status(500).json({ success: false, message });
  }
};

async function me(req) {
  const user = await User.findById(uid(req));
  if (!user) throw new DeletionError(404, "Account not found.");
  if (!SELF_ROLES.includes(user.role)) throw new DeletionError(400, "Your account is closed from its own Account settings.");
  return user;
}

/** GET /api/users/me/delete — what happens if the person deletes their account */
exports.getDeletionInfo = handle("Could not load account deletion details.", async (req, res) => {
  const user = await me(req);
  if (user.role === "student") {
    return res.json({ success: true, data: { mode: "delete", impact: await del.studentImpact(user) } });
  }
  const school = await del.schoolFor(user);
  res.json({ success: true, data: { mode: "request", schoolName: school?.name || null } });
});

/** POST /api/users/me/delete { password, confirmText: "DELETE", reason? } */
exports.deleteMyAccount = handle("Could not delete your account.", async (req, res) => {
  const user = await me(req);
  const { password, confirmText, reason } = req.body || {};
  if (String(confirmText || "").trim().toUpperCase() !== "DELETE") throw new DeletionError(400, "Type DELETE to confirm.");
  if (!password) throw new DeletionError(400, "Enter your password.");
  if (!user.password || !(await bcrypt.compare(String(password), user.password))) throw new DeletionError(400, "Password is incorrect.");

  if (user.role === "student") {
    const result = await del.removeStudent(user);
    return res.json({ success: true, message: "Your account is deleted.", data: { mode: "deleted", ...result } });
  }
  const { school } = await del.requestDeletion(user, reason);
  res.json({
    success: true,
    message: `Your request is sent. ${school?.name || "UtthanAI"} will delete your account; until then you can't log in.`,
    data: { mode: "requested", schoolName: school?.name || null },
  });
});

/* ------------------------------------------------------------- school admin / super admin */

/** School admins see their own school's requests; the super admin sees all. */
async function scope(req) {
  if (req.user.role === "admin") return {};
  const admin = await User.findById(uid(req)).select("schoolId").lean();
  if (!admin?.schoolId) throw new DeletionError(403, "Your account isn't linked to a school.");
  return { schoolId: admin.schoolId };
}

function shape(r) {
  return {
    _id: r._id,
    name: r.name,
    role: r.role,
    contact: r.contact,
    reason: r.reason,
    status: r.status,
    school: r.schoolId ? { _id: r.schoolId._id, name: r.schoolId.name } : null,
    declineReason: r.declineReason || "",
    decidedAt: r.decidedAt || null,
    createdAt: r.createdAt,
  };
}

/** GET /api/account-deletion-requests?status=pending|completed|declined */
exports.listRequests = handle("Could not load deletion requests.", async (req, res) => {
  const filter = await scope(req);
  const status = AccountDeletionRequest.STATUSES.includes(req.query.status) ? req.query.status : "pending";
  const [list, pending] = await Promise.all([
    AccountDeletionRequest.find({ ...filter, status }).populate("schoolId", "name").sort({ createdAt: status === "pending" ? 1 : -1 }).limit(200).lean(),
    AccountDeletionRequest.countDocuments({ ...filter, status: "pending" }),
  ]);
  res.json({ success: true, data: { requests: list.map(shape), pendingCount: pending } });
});

async function pendingRequest(req) {
  if (!mongoose.isValidObjectId(req.params.id)) throw new DeletionError(404, "Request not found.");
  const r = await AccountDeletionRequest.findOne({ _id: req.params.id, ...(await scope(req)) });
  if (!r) throw new DeletionError(404, "Request not found.");
  if (r.status !== "pending") throw new DeletionError(409, `This request is already ${r.status}.`);
  return r;
}

/** POST /api/account-deletion-requests/:id/complete — wipe the login; school records stay */
exports.completeRequest = handle("Could not delete the account.", async (req, res) => {
  const r = await del.completeRequest(await pendingRequest(req), uid(req));
  await r.populate("schoolId", "name");
  res.json({ success: true, message: `${r.name}'s account is deleted. Their school records are kept.`, data: shape(r) });
});

/** POST /api/account-deletion-requests/:id/decline { reason } — the account works again */
exports.declineRequest = handle("Could not decline the request.", async (req, res) => {
  const reason = String(req.body?.reason || "").trim();
  if (!reason) throw new DeletionError(400, "Tell them why the account is kept.");
  if (reason.length > 500) throw new DeletionError(400, "Keep the reason under 500 characters.");
  const r = await del.declineRequest(await pendingRequest(req), uid(req), reason);
  await r.populate("schoolId", "name");
  res.json({ success: true, message: `Declined. ${r.name} can log in again.`, data: shape(r) });
});
