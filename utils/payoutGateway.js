// utils/payoutGateway.js — talks to Razorpay Route to set up a "linked account" for a professional,
// so session payments can later be split and sent to their bank (Story 19).
//
// Steps (Razorpay API v2): create the account → add the person (stakeholder, with their PAN) →
// ask for the Route product → add the bank account. Razorpay then checks the details (penny test) and
// reports back with activation_status: requested / under_review / needs_clarification / activated / suspended.
//
// PAYOUT_GATEWAY=simulate (never in production) fakes Razorpay for tests and local trials:
// details go to "under review" and are verified on the next status check; a bank account number
// ending in 0000 comes back as "needs a fix".
const crypto = require("crypto");
const { getRazorpay, isRazorpayConfigured } = require("./razorpayService");

class GatewayError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

const simulated = () => process.env.PAYOUT_GATEWAY === "simulate" && process.env.NODE_ENV !== "production";

/** The bank or PAN Razorpay could not accept, in words a person can act on. */
function razorpayMessage(err) {
  const d = err?.error?.description || err?.message || "";
  if (/locked for editing/i.test(d)) {
    return new GatewayError(409, "Razorpay is checking your details right now, so they can't be changed. Try again once the check finishes.");
  }
  if (/email already exists/i.test(d)) {
    return new GatewayError(409, "Razorpay already has a payout account with your email. Please contact UtthanAI support.");
  }
  if (/feature not enabled|not enabled for/i.test(d) || err?.statusCode === 401) {
    return new GatewayError(503, "Payouts can't be set up right now. Please try again later.");
  }
  if (err?.statusCode >= 400 && err?.statusCode < 500 && d) return new GatewayError(400, `Razorpay couldn't accept these details: ${d}`);
  return new GatewayError(502, "Couldn't reach Razorpay. Please try again in a few minutes.");
}

async function call(fn) {
  try {
    return await fn();
  } catch (err) {
    console.error("[payout] razorpay:", err?.error?.description || err?.message || err);
    throw razorpayMessage(err);
  }
}

// ----- Real Razorpay -----

function client() {
  const rzp = isRazorpayConfigured() ? getRazorpay() : null;
  if (!rzp) throw new GatewayError(503, "Payouts can't be set up right now. Please try again later.");
  return rzp;
}

const street = (line) => [line.slice(0, 100), line.slice(100, 200)];

/**
 * Create or update everything Razorpay needs. `refs` holds ids from earlier tries; `save(refs)` is called
 * after each step so a failure half-way never creates a second account on the next try.
 */
async function razorpaySubmit({ user, input, refs, save }) {
  const rzp = client();
  if (/^acc_sim/.test(refs.accountId || "")) Object.assign(refs, { accountId: "", stakeholderId: "", productId: "" });
  const [street1, street2] = street(input.address.line);
  const registered = {
    street1,
    street2: street2 || input.address.city,
    city: input.address.city,
    state: input.address.state.toUpperCase(),
    postal_code: input.address.postalCode,
    country: "IN",
  };
  const accountBody = {
    legal_business_name: input.holderName,
    contact_name: input.holderName,
    profile: { category: "education", subcategory: "coaching", addresses: { registered } },
  };

  if (!refs.accountId) {
    const acc = await call(() =>
      rzp.accounts.create({
        email: user.email,
        phone: user.phone,
        type: "route",
        business_type: "individual",
        ...accountBody,
        notes: { userId: String(user._id), role: user.role },
      })
    );
    refs.accountId = acc.id;
    await save(refs);
  } else {
    await call(() => rzp.accounts.edit(refs.accountId, accountBody));
  }

  const stakeholder = {
    name: input.holderName,
    email: user.email,
    kyc: { pan: input.pan },
    addresses: {
      residential: { street: input.address.line, city: input.address.city, state: input.address.state, postal_code: input.address.postalCode, country: "IN" },
    },
  };
  if (!refs.stakeholderId) {
    const sth = await call(() => rzp.stakeholders.create(refs.accountId, stakeholder));
    refs.stakeholderId = sth.id;
    await save(refs);
  } else {
    await call(() => rzp.stakeholders.edit(refs.accountId, refs.stakeholderId, stakeholder));
  }

  if (!refs.productId) {
    const prd = await call(() => rzp.products.requestProductConfiguration(refs.accountId, { product_name: "route", tnc_accepted: true }));
    refs.productId = prd.id;
    await save(refs);
  }

  const product = await call(() =>
    rzp.products.edit(refs.accountId, refs.productId, {
      settlements: { account_number: input.accountNumber, ifsc_code: input.ifsc, beneficiary_name: input.beneficiaryName },
      tnc_accepted: true,
    })
  );
  return { refs, activationStatus: product.activation_status, requirements: product.requirements || [] };
}

async function razorpayStatus(refs) {
  // A record made in simulate mode must never be sent to the real Razorpay.
  if (/^acc_sim/.test(refs.accountId || "")) throw new GatewayError(409, "This payout account was made in test mode. Please add the details again.");
  const product = await call(() => client().products.fetch(refs.accountId, refs.productId));
  return { activationStatus: product.activation_status, requirements: product.requirements || [] };
}

// ----- Simulated (tests and local trials only) -----

const simState = new Map();

async function simulateSubmit({ input, refs, save }) {
  if (!refs.accountId) {
    refs.accountId = `acc_sim${crypto.randomBytes(6).toString("hex")}`;
    refs.stakeholderId = `sth_sim${crypto.randomBytes(6).toString("hex")}`;
    refs.productId = `acc_prd_sim${crypto.randomBytes(4).toString("hex")}`;
    await save(refs);
  }
  const bad = input.accountNumber.endsWith("0000");
  simState.set(refs.accountId, { bad });
  return { refs, activationStatus: "under_review", requirements: [] };
}

async function simulateStatus(refs) {
  const s = simState.get(refs.accountId) || { bad: false };
  if (s.bad) {
    return {
      activationStatus: "needs_clarification",
      requirements: [{ field_reference: "settlements.account_number", reason_code: "needs_clarification", description: "The bank could not confirm this account number.", status: "required" }],
    };
  }
  return { activationStatus: "activated", requirements: [] };
}

module.exports = {
  GatewayError,
  isSimulated: simulated,
  submit: (args) => (simulated() ? simulateSubmit(args) : razorpaySubmit(args)),
  status: (refs) => (simulated() ? simulateStatus(refs) : razorpayStatus(refs)),
};
