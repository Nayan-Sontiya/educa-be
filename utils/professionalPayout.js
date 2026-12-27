// utils/professionalPayout.js — payout details for industry experts and counsellors.
// Students can only book someone whose payout details Razorpay has verified, so every paid session
// has somewhere to send the professional's share. UtthanAI's share (commission) is a super admin setting.
const ProfessionalPayout = require("../models/ProfessionalPayout");
const SessionPaymentSettings = require("../models/SessionPaymentSettings");
const gateway = require("./payoutGateway");
const { normalize10 } = require("./firebasePhoneVerification");
const { INDIAN_STATES } = require("./indianStates");
const { halfPercent } = require("./sessionFees");

const { GatewayError } = gateway;
const DEFAULT_COMMISSION = 15;
const CHECK_EVERY_MS = 60 * 1000;

const STATES = INDIAN_STATES;

/** Razorpay's field names → the label on our form. */
const FIELD_LABELS = {
  "settlements.account_number": "Bank account number",
  "settlements.ifsc_code": "IFSC",
  "settlements.beneficiary_name": "Name on bank account",
  "kyc.pan": "PAN",
  legal_business_name: "Name as on PAN",
  contact_name: "Name as on PAN",
  name: "Name as on PAN",
};
const fieldLabel = (ref = "") => FIELD_LABELS[ref] || (/address/i.test(ref) ? "Address" : /pan/i.test(ref) ? "PAN" : "");

class PayoutError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

// ----- Commission (super admin setting) -----

async function getCommissionPercent() {
  const doc = await SessionPaymentSettings.findById("global").lean();
  return doc?.commissionPercent ?? DEFAULT_COMMISSION;
}

async function getSettings() {
  const doc = await SessionPaymentSettings.findById("global").lean();
  return { commissionPercent: doc?.commissionPercent ?? DEFAULT_COMMISSION, updatedAt: doc?.updatedAt || null };
}

async function setCommissionPercent(value, adminId) {
  const raw = String(value ?? "").replace(/[%\s]/g, "");
  const n = Number(raw);
  if (!raw || !Number.isFinite(n) || n < 0 || n > 50) throw new PayoutError(400, "Enter a commission between 0% and 50%.");
  const pct = Math.round(n * 100) / 100;
  await SessionPaymentSettings.updateOne({ _id: "global" }, { $set: { commissionPercent: pct, updatedBy: adminId } }, { upsert: true });
  return getSettings();
}

// ----- The form -----

const clean = (v) => String(v ?? "").trim().replace(/\s+/g, " ");

function validate(body = {}) {
  const holderName = clean(body.holderName);
  const pan = clean(body.pan).replace(/\s/g, "").toUpperCase();
  const accountNumber = clean(body.accountNumber).replace(/\s/g, "");
  const accountNumberConfirm = clean(body.accountNumberConfirm).replace(/\s/g, "");
  const ifsc = clean(body.ifsc).replace(/\s/g, "").toUpperCase();
  const beneficiaryName = clean(body.beneficiaryName);
  const a = body.address || {};
  const address = { line: clean(a.line), city: clean(a.city), state: clean(a.state), postalCode: clean(a.postalCode).replace(/\s/g, "") };

  const errors = {};
  if (!/^[A-Za-z][A-Za-z ]{3,99}$/.test(holderName)) errors.holderName = "Enter your full name exactly as on your PAN card (letters and spaces only).";
  if (!/^[A-Z]{3}P[A-Z]\d{4}[A-Z]$/.test(pan)) errors.pan = "Enter your personal PAN, like ABCPE1234F (the 4th letter is P).";
  if (!/^\d{9,18}$/.test(accountNumber)) errors.accountNumber = "Enter the bank account number (9 to 18 digits).";
  else if (accountNumberConfirm !== accountNumber) errors.accountNumberConfirm = "The two account numbers don't match.";
  if (!/^[A-Z]{4}0[A-Z0-9]{6}$/.test(ifsc)) errors.ifsc = "Enter the 11-character IFSC, like HDFC0001234. It is on your cheque book or passbook.";
  if (!/^[A-Za-z][A-Za-z .]{2,99}$/.test(beneficiaryName)) errors.beneficiaryName = "Enter the name on the bank account.";
  if (address.line.length < 10 || address.line.length > 200) errors.addressLine = "Enter your full address (house, street, area).";
  if (address.city.length < 2 || address.city.length > 32) errors.city = "Enter your city.";
  if (!STATES.includes(address.state)) errors.state = "Choose your state.";
  if (!/^[1-9]\d{5}$/.test(address.postalCode)) errors.postalCode = "Enter the 6-digit PIN code.";
  if (body.termsAccepted !== true) errors.termsAccepted = "Please accept Razorpay's terms to receive payouts.";

  if (Object.keys(errors).length) {
    const err = new PayoutError(400, Object.values(errors)[0]);
    err.fields = errors;
    throw err;
  }
  return { holderName, pan, accountNumber, ifsc, beneficiaryName, address };
}

// ----- Status -----

/** Razorpay activation_status → what we show. */
function statusFrom(activationStatus) {
  if (activationStatus === "activated") return "verified";
  if (activationStatus === "needs_clarification" || activationStatus === "suspended") return "needs_fix";
  return "being_verified";
}

function issuesFrom(activationStatus, requirements = []) {
  if (activationStatus === "suspended") return [{ field: "", message: "Razorpay has paused this payout account. Please contact UtthanAI support." }];
  const list = (Array.isArray(requirements) ? requirements : []).map((r) => ({
    field: fieldLabel(r.field_reference),
    message: r.description || (r.reason_code === "document_missing" ? "Razorpay needs a document for this." : "Please check this and send it again."),
  }));
  if (activationStatus === "needs_clarification" && !list.length) list.push({ field: "", message: "Razorpay couldn't verify these details. Please check them and send them again." });
  return list;
}

async function applyStatus(doc, { activationStatus, requirements }, now = new Date()) {
  const status = statusFrom(activationStatus);
  doc.razorpay.activationStatus = activationStatus || "";
  doc.status = status;
  doc.issues = status === "needs_fix" ? issuesFrom(activationStatus, requirements) : [];
  if (status === "verified" && !doc.verifiedAt) doc.verifiedAt = now;
  if (status !== "verified") doc.verifiedAt = null;
  doc.checkedAt = now;
  await doc.save();
  return doc;
}

/** Ask Razorpay again (used while "being verified"); quiet on failure — the old status stays. */
async function refresh(doc, { force = false, now = new Date() } = {}) {
  if (!doc?.razorpay?.productId || doc.status !== "being_verified") return doc;
  if (!force && doc.checkedAt && now - doc.checkedAt < CHECK_EVERY_MS) return doc;
  try {
    return await applyStatus(doc, await gateway.status(doc.razorpay), now);
  } catch (err) {
    if (force) throw err;
    return doc;
  }
}

function shape(doc, commissionPercent) {
  // Half the commission is added to the student's price, half is taken from the professional's.
  const half = halfPercent(commissionPercent);
  const share = { commissionPercent, platformFeePercent: half, professionalPercent: Math.round((100 - half) * 100) / 100 };
  if (!doc) return { status: "not_added", details: null, issues: [], submittedAt: null, verifiedAt: null, canEdit: true, ...share };
  return {
    status: doc.status,
    details: {
      holderName: doc.holderName,
      panLast4: doc.panLast4,
      accountLast4: doc.accountLast4,
      ifsc: doc.ifsc,
      beneficiaryName: doc.beneficiaryName,
      address: { line: doc.address?.line || "", city: doc.address?.city || "", state: doc.address?.state || "", postalCode: doc.address?.postalCode || "" },
    },
    issues: (doc.issues || []).map((i) => ({ field: i.field, message: i.message })),
    submittedAt: doc.submittedAt,
    verifiedAt: doc.verifiedAt,
    // Razorpay locks the details while it checks them.
    canEdit: doc.status !== "being_verified",
    ...share,
  };
}

const options = () => ({ states: STATES });

/** The logged-in professional's payout details (checks Razorpay again if it has been a minute). */
async function getForUser(user) {
  const doc = await ProfessionalPayout.findOne({ userId: user._id });
  const fresh = await refresh(doc);
  return { payout: shape(fresh, await getCommissionPercent()), options: options() };
}

async function checkNow(user) {
  const doc = await ProfessionalPayout.findOne({ userId: user._id });
  if (!doc) throw new PayoutError(404, "Add your payout details first.");
  await refresh(doc, { force: true });
  return { payout: shape(doc, await getCommissionPercent()), options: options() };
}

/** Save the form: send it to Razorpay, keep only what we may keep. */
async function submit(user, body, now = new Date()) {
  const input = validate(body);
  const phone = normalize10(user.phone || "");
  if (!/^[6-9]\d{9}$/.test(phone)) throw new PayoutError(400, "Add your mobile number under Login details first. Razorpay needs it for payouts.");
  if (!user.email) throw new PayoutError(400, "Add your email under Login details first. Razorpay needs it for payouts.");

  let doc = await ProfessionalPayout.findOne({ userId: user._id });
  if (doc?.status === "being_verified") throw new PayoutError(409, "Razorpay is still checking your details. You can change them once the check finishes.");

  const refs = { ...(doc?.razorpay?.toObject ? doc.razorpay.toObject() : doc?.razorpay || {}) };
  const save = async (r) => {
    if (!doc) {
      doc = new ProfessionalPayout({ userId: user._id, role: user.role, status: "needs_fix", issues: [{ field: "", message: "These details weren't sent to Razorpay. Please send them again." }] });
    }
    doc.razorpay = { ...r, activationStatus: doc.razorpay?.activationStatus || "" };
    await doc.save();
  };

  const result = await gateway.submit({ user: { _id: user._id, role: user.role, email: user.email, phone }, input, refs, save });
  await save(result.refs);
  Object.assign(doc, {
    holderName: input.holderName,
    panLast4: input.pan.slice(-4),
    accountLast4: input.accountNumber.slice(-4),
    ifsc: input.ifsc,
    beneficiaryName: input.beneficiaryName,
    address: input.address,
    submittedAt: now,
  });
  await applyStatus(doc, result, now);
  return { payout: shape(doc, await getCommissionPercent()), options: options() };
}

/** Razorpay webhook: product.route.under_review / needs_clarification / activated. */
async function applyWebhook(event) {
  if (!/^product\.route\./.test(event?.event || "")) return false;
  const entity = event.payload?.merchant_product?.entity || {};
  const data = event.payload?.merchant_product?.data || {};
  const query = entity.id ? { "razorpay.productId": entity.id } : { "razorpay.accountId": event.account_id || entity.merchant_id };
  const doc = await ProfessionalPayout.findOne(query);
  if (!doc) return false;
  await applyStatus(doc, { activationStatus: entity.activation_status, requirements: data.requirements || [] });
  return true;
}

/** Bookable only once Razorpay has verified where to send the money. */
async function isPayoutReady(userId) {
  return !!(await ProfessionalPayout.exists({ userId, status: "verified" }));
}

async function readyUserIds(userIds) {
  const docs = await ProfessionalPayout.find({ userId: { $in: userIds }, status: "verified" }).select("userId").lean();
  return new Set(docs.map((d) => String(d.userId)));
}

module.exports = {
  PayoutError,
  GatewayError,
  STATES,
  getCommissionPercent,
  getSettings,
  setCommissionPercent,
  getForUser,
  checkNow,
  submit,
  refresh,
  applyWebhook,
  isPayoutReady,
  readyUserIds,
  shape,
};
