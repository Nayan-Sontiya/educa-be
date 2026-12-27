// controllers/payoutController.js — payout details (experts and counsellors), the super admin's view of
// everyone's payout status and the commission setting, and Razorpay's status webhook.
const mongoose = require("mongoose");
const User = require("../models/User");
const IndustryExpert = require("../models/IndustryExpert");
const Counsellor = require("../models/Counsellor");
const ProfessionalPayout = require("../models/ProfessionalPayout");
const P = require("../utils/professionalPayout");
const { uid } = require("../utils/professionalDashboard");
const { verifyWebhookSignature } = require("../utils/razorpayService");

function handle(fn, failMessage) {
  return async (req, res) => {
    try {
      await fn(req, res);
    } catch (err) {
      if (err instanceof P.PayoutError || err instanceof P.GatewayError) {
        return res.status(err.status).json({ success: false, message: err.message, fields: err.fields || undefined });
      }
      console.error(failMessage, err);
      res.status(500).json({ success: false, message: failMessage });
    }
  };
}

async function me(req) {
  const user = await User.findById(uid(req)).select("email phone role").lean();
  if (!user) throw new P.PayoutError(404, "Account not found.");
  return user;
}

/** GET /api/account/payout */
exports.getPayout = handle(async (req, res) => {
  res.json({ success: true, data: await P.getForUser(await me(req)) });
}, "Could not load your payout details.");

/** PUT /api/account/payout { holderName, pan, accountNumber, accountNumberConfirm, ifsc, beneficiaryName, address{line,city,state,postalCode}, termsAccepted } */
exports.savePayout = handle(async (req, res) => {
  const data = await P.submit(await me(req), req.body);
  const message =
    data.payout.status === "verified"
      ? "Payout details verified."
      : data.payout.status === "needs_fix"
        ? "Razorpay asked you to fix something. See below."
        : "Sent to Razorpay. Checking usually takes a few minutes, sometimes up to a working day.";
  res.json({ success: true, data, message });
}, "Could not save your payout details.");

/** POST /api/account/payout/refresh */
exports.refreshPayout = handle(async (req, res) => {
  res.json({ success: true, data: await P.checkNow(await me(req)) });
}, "Could not check your payout status.");

// ----- Super admin -----

const ADMIN_STATUSES = ["not_added", ...ProfessionalPayout.STATUSES];

/** GET /api/admin/payouts?status=&q= — every expert and counsellor with their payout status (last 4 digits only). */
exports.adminList = handle(async (req, res) => {
  const status = ADMIN_STATUSES.includes(req.query.status) ? req.query.status : "";
  const q = String(req.query.q || "").trim().slice(0, 80);
  const nameFilter = q ? { fullName: { $regex: q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), $options: "i" } } : {};
  const [experts, counsellors] = await Promise.all([
    IndustryExpert.find(nameFilter).select("userId fullName email verificationStatus").lean(),
    Counsellor.find(nameFilter).select("userId fullName email verificationStatus").lean(),
  ]);
  const people = [
    ...experts.map((p) => ({ ...p, kind: "expert" })),
    ...counsellors.map((p) => ({ ...p, kind: "counsellor" })),
  ];
  const payouts = await ProfessionalPayout.find({ userId: { $in: people.map((p) => p.userId) } }).lean();
  const byUser = Object.fromEntries(payouts.map((d) => [String(d.userId), d]));
  const counts = Object.fromEntries(ADMIN_STATUSES.map((s) => [s, 0]));
  const rows = people.map((p) => {
    const d = byUser[String(p.userId)];
    const row = {
      userId: p.userId,
      kind: p.kind,
      name: p.fullName || "",
      email: p.email || "",
      profileStatus: p.verificationStatus || "Pending",
      payoutStatus: d?.status || "not_added",
      holderName: d?.holderName || "",
      panLast4: d?.panLast4 || "",
      accountLast4: d?.accountLast4 || "",
      ifsc: d?.ifsc || "",
      issues: (d?.issues || []).map((i) => ({ field: i.field, message: i.message })),
      submittedAt: d?.submittedAt || null,
      verifiedAt: d?.verifiedAt || null,
    };
    counts[row.payoutStatus] += 1;
    return row;
  });
  const order = { needs_fix: 0, being_verified: 1, not_added: 2, verified: 3 };
  const list = rows
    .filter((r) => !status || r.payoutStatus === status)
    .sort((a, b) => order[a.payoutStatus] - order[b.payoutStatus] || a.name.localeCompare(b.name));
  res.json({ success: true, data: { rows: list, counts, total: rows.length } });
}, "Could not load payout details.");

/** POST /api/admin/payouts/:userId/refresh — ask Razorpay again for one person. */
exports.adminRefresh = handle(async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.userId)) throw new P.PayoutError(404, "Not found.");
  const doc = await ProfessionalPayout.findOne({ userId: req.params.userId });
  if (!doc) throw new P.PayoutError(404, "This person hasn't added payout details.");
  await P.refresh(doc, { force: true });
  res.json({ success: true, data: { payoutStatus: doc.status, issues: doc.issues }, message: "Status checked with Razorpay." });
}, "Could not check the payout status.");

/** GET /api/admin/payouts/settings */
exports.getSettings = handle(async (req, res) => {
  res.json({ success: true, data: await P.getSettings() });
}, "Could not load the settings.");

/** PUT /api/admin/payouts/settings { commissionPercent } */
exports.saveSettings = handle(async (req, res) => {
  const data = await P.setCommissionPercent(req.body?.commissionPercent, uid(req));
  res.json({ success: true, data, message: `UtthanAI commission set to ${data.commissionPercent}%. New payments use it; paid sessions keep their rate.` });
}, "Could not save the settings.");

// ----- Razorpay webhook (raw body) -----

/** POST /api/payouts/razorpay/webhook — product.route.* status changes. */
exports.webhook = async (req, res) => {
  try {
    if (!verifyWebhookSignature(req.body, req.headers["x-razorpay-signature"])) return res.status(400).json({ ok: false });
    const event = JSON.parse(Buffer.isBuffer(req.body) ? req.body.toString("utf8") : String(req.body || "{}"));
    await P.applyWebhook(event);
    res.json({ ok: true });
  } catch (err) {
    console.error("[payout] webhook:", err);
    res.status(500).json({ ok: false });
  }
};
