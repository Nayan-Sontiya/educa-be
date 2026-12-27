// User Story 18: Payout details — experts and counsellors add their PAN and bank account; it goes to
// Razorpay (Route linked account, faked here with PAYOUT_GATEWAY=simulate) and only the last 4 digits are
// kept. Students can't book anyone until Razorpay has verified the details. The super admin sees everyone's
// payout status and sets UtthanAI's commission (default 15%). Razorpay's webhook updates the status.
const crypto = require("crypto");
const { test, before, after, describe } = require("node:test");
const assert = require("node:assert/strict");
const h = require("../helpers/harness");

const ALL_DAY = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"].map((day) => ({ day, windows: [{ start: "06:00", end: "23:00" }] }));
const P = "/api/account/payout";
let seq = 0;

const FORM = {
  holderName: "Anil Kumar Rao",
  pan: "abcpr1234f",
  accountNumber: "50100123456789",
  accountNumberConfirm: "50100123456789",
  ifsc: "hdfc0001234",
  beneficiaryName: "Anil Kumar Rao",
  address: { line: "Flat 12, Shanti Nagar, MG Road", city: "Pune", state: "Maharashtra", postalCode: "411001" },
  termsAccepted: true,
};

async function professional(kind = "expert", { phone = "9876543210" } = {}) {
  const role = kind === "expert" ? "industry_expert" : "counsellor";
  const u = await h.createUser(role, { name: "Anil Rao", phone });
  const base = { userId: u.user._id, fullName: "Anil Rao", email: `pay${Date.now()}${seq++}@test.local`, phone: "9999999999", city: "Pune", state: "Maharashtra", bio: "Helping students.", verificationStatus: "Verified" };
  const doc =
    kind === "expert"
      ? await h.model("IndustryExpert").create({ ...base, jobTitle: "Engineer", company: "X", industry: "Software", professionId: "software_development", primaryExpertise: "Code", yearsOfExperience: 5 })
      : await h.model("Counsellor").create({ ...base, counsellorTypes: ["Career Counsellor"], specialisations: ["Career Guidance"], qualification: "M.A.", yearsOfExperience: 5, languages: ["Hindi"] });
  return { ...u, doc, kind };
}

const signed = (body) => {
  const raw = JSON.stringify(body);
  return fetch(`${h.baseUrl()}/api/payouts/razorpay/webhook`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-razorpay-signature": crypto.createHmac("sha256", "whsec_test").update(raw).digest("hex") },
    body: raw,
  });
};

describe("Payout details", () => {
  before(() => h.start({ seeds: [] }));
  after(h.stop);

  test("Adding payout details: checks, last 4 digits only, verified after Razorpay's check", async () => {
    const p = await professional("expert");
    const first = (await h.get(P, { token: p.token })).data.data;
    assert.equal(first.payout.status, "not_added");
    assert.deepEqual([first.payout.commissionPercent, first.payout.platformFeePercent, first.payout.professionalPercent], [15, 7.5, 92.5]);
    assert.ok(first.options.states.includes("Maharashtra"));

    const bad = [
      [{ pan: "ABCDE1234F" }, "pan", /personal PAN/],
      [{ accountNumberConfirm: "50100123456780" }, "accountNumberConfirm", /don't match/],
      [{ ifsc: "HDFC1234" }, "ifsc", /IFSC/],
      [{ holderName: "A1" }, "holderName", /PAN card/],
      [{ termsAccepted: false }, "termsAccepted", /terms/],
      [{ address: { ...FORM.address, state: "Atlantis" } }, "state", /state/],
      [{ address: { ...FORM.address, postalCode: "01234" } }, "postalCode", /PIN/],
    ];
    for (const [change, field, msg] of bad) {
      const r = await h.put(P, { ...FORM, ...change }, { token: p.token });
      assert.equal(r.status, 400, field);
      assert.match(r.data.fields[field], msg);
    }
    assert.equal(await h.model("ProfessionalPayout").countDocuments({ userId: p.user._id }), 0, "nothing saved on a bad form");

    const noPhone = await professional("counsellor", { phone: "" });
    assert.match((await h.put(P, FORM, { token: noPhone.token })).data.message, /mobile number/);

    const saved = await h.put(P, FORM, { token: p.token });
    assert.equal(saved.status, 200, JSON.stringify(saved.data));
    const pay = saved.data.data.payout;
    assert.equal(pay.status, "being_verified");
    assert.equal(pay.canEdit, false);
    assert.deepEqual([pay.details.panLast4, pay.details.accountLast4, pay.details.ifsc], ["234F", "6789", "HDFC0001234"]);
    const stored = JSON.stringify(await h.model("ProfessionalPayout").findOne({ userId: p.user._id }).lean());
    assert.ok(!stored.includes("ABCPR1234F") && !stored.includes("50100123456789"), "full PAN / account number never stored");
    assert.match(stored, /acc_sim/);

    assert.equal((await h.put(P, FORM, { token: p.token })).status, 409, "locked while Razorpay checks");
    const checked = (await h.post(`${P}/refresh`, {}, { token: p.token })).data.data.payout;
    assert.equal(checked.status, "verified");
    assert.ok(checked.verifiedAt);

    // Changing the bank account sends it for checking again; a failed check asks for a fix.
    const accountId = JSON.parse(stored).razorpay.accountId;
    const again = await h.put(P, { ...FORM, accountNumber: "123456780000", accountNumberConfirm: "123456780000" }, { token: p.token });
    assert.equal(again.data.data.payout.status, "being_verified");
    const fix = (await h.post(`${P}/refresh`, {}, { token: p.token })).data.data.payout;
    assert.equal(fix.status, "needs_fix");
    assert.equal(fix.canEdit, true);
    assert.deepEqual(fix.issues, [{ field: "Bank account number", message: "The bank could not confirm this account number." }]);
    assert.equal((await h.model("ProfessionalPayout").findOne({ userId: p.user._id }).lean()).razorpay.accountId, accountId, "same Razorpay account reused");

    const student = await h.createUser("student");
    assert.equal((await h.get(P, { token: student.token })).status, 403);
  });

  test("Students can book only after payout details are verified", async () => {
    const p = await professional("expert");
    await h.put("/api/availability", { weeklySchedule: ALL_DAY, sessionPriceInr: 700 }, { token: p.token });
    const s = await h.createUser("student");
    const slots = async () => (await h.get(`/api/bookings/slots/expert/${p.doc._id}`, { token: s.token })).data.data;

    const before = await slots();
    assert.equal(before.total, 0);
    assert.match(before.message, /isn't taking bookings yet/);
    assert.equal((await h.get(`/api/explore-experts/${p.doc._id}`, { token: s.token })).data.data.session.priceInr, null);
    assert.equal((await h.get("/api/availability", { token: p.token })).data.data.payoutStatus, "not_added");
    const startAt = new Date(Date.now() + 3 * 86400000);
    startAt.setUTCHours(6, 0, 0, 0);
    const blocked = await h.post("/api/bookings", { kind: "expert", professionalId: p.doc._id, startAt, topic: "Streams", message: "Which stream should I pick?" }, { token: s.token });
    assert.equal(blocked.status, 409);
    assert.match(blocked.data.message, /isn't taking bookings yet/);

    await h.put(P, FORM, { token: p.token });
    assert.equal((await slots()).total, 0, "not while being verified");
    await h.post(`${P}/refresh`, {}, { token: p.token });

    const open = await slots();
    assert.ok(open.total > 0);
    assert.equal(open.message, "");
    assert.equal((await h.get(`/api/explore-experts/${p.doc._id}`, { token: s.token })).data.data.session.priceInr, 700);
    assert.equal((await h.get("/api/availability", { token: p.token })).data.data.payoutStatus, "verified");
  });

  test("Razorpay webhook updates the status (signed only)", async () => {
    const p = await professional("counsellor");
    await h.put(P, FORM, { token: p.token });
    const { razorpay } = await h.model("ProfessionalPayout").findOne({ userId: p.user._id }).lean();
    const event = (name, status, data = []) => ({
      entity: "event",
      account_id: razorpay.accountId,
      event: name,
      contains: ["merchant_product"],
      payload: { merchant_product: { entity: { id: razorpay.productId, merchant_id: razorpay.accountId, activation_status: status }, data } },
    });

    const forged = await fetch(`${h.baseUrl()}/api/payouts/razorpay/webhook`, { method: "POST", headers: { "Content-Type": "application/json", "x-razorpay-signature": "nope" }, body: JSON.stringify(event("product.route.activated", "activated")) });
    assert.equal(forged.status, 400);
    assert.equal((await h.get(P, { token: p.token })).data.data.payout.status, "being_verified");

    const unclear = await signed(
      event("product.route.needs_clarification", "needs_clarification", {
        requirements: [{ field_reference: "settlements.ifsc_code", reason_code: "needs_clarification", description: "Max retry exceeded for bank account details.", status: "required" }],
      })
    );
    assert.equal(unclear.status, 200);
    const fix = (await h.get(P, { token: p.token })).data.data.payout;
    assert.equal(fix.status, "needs_fix");
    assert.deepEqual(fix.issues, [{ field: "IFSC", message: "Max retry exceeded for bank account details." }]);

    assert.equal((await signed(event("product.route.activated", "activated"))).status, 200);
    assert.equal((await h.get(P, { token: p.token })).data.data.payout.status, "verified");
  });

  test("Super admin: everyone's payout status (last 4 only) and the commission setting", async () => {
    const admin = await h.createUser("admin");
    const p = await professional("expert");
    await h.put(P, FORM, { token: p.token });

    const list = (await h.get("/api/admin/payouts", { token: admin.token })).data.data;
    const row = list.rows.find((r) => String(r.userId) === String(p.user._id));
    assert.equal(row.payoutStatus, "being_verified");
    assert.deepEqual([row.panLast4, row.accountLast4, row.kind], ["234F", "6789", "expert"]);
    assert.ok(!JSON.stringify(list).includes("50100123456789"));
    assert.ok(list.counts.not_added >= 1 && list.counts.being_verified >= 1);
    const onlyVerified = (await h.get("/api/admin/payouts?status=verified", { token: admin.token })).data.data.rows;
    assert.ok(onlyVerified.every((r) => r.payoutStatus === "verified"));

    const checked = await h.post(`/api/admin/payouts/${p.user._id}/refresh`, {}, { token: admin.token });
    assert.equal(checked.data.data.payoutStatus, "verified");

    assert.equal((await h.get("/api/admin/payouts/settings", { token: admin.token })).data.data.commissionPercent, 15);
    for (const bad of [-1, 51, "abc", ""]) assert.equal((await h.put("/api/admin/payouts/settings", { commissionPercent: bad }, { token: admin.token })).status, 400, `commission ${bad}`);
    const set = await h.put("/api/admin/payouts/settings", { commissionPercent: "20%" }, { token: admin.token });
    assert.equal(set.data.data.commissionPercent, 20);
    const seen = (await h.get(P, { token: p.token })).data.data.payout;
    assert.deepEqual([seen.commissionPercent, seen.platformFeePercent, seen.professionalPercent], [20, 10, 90]);

    // The commission is split: half added to the student's price, half taken from the professional's.
    await h.put("/api/availability", { weeklySchedule: ALL_DAY, sessionPriceInr: 1000 }, { token: p.token });
    const fees = (await h.get("/api/availability", { token: p.token })).data.data.fees;
    assert.deepEqual(
      [fees.platformFeePercent, fees.platformFeeInr, fees.studentPaysInr, fees.professionalGetsInr, fees.utthanInr],
      [10, 100, 1100, 900, 200]
    );
    await h.post(`${P}/refresh`, {}, { token: p.token });
    const s = await h.createUser("student");
    const slots = (await h.get(`/api/bookings/slots/expert/${p.doc._id}`, { token: s.token })).data.data;
    assert.deepEqual([slots.priceInr, slots.platformFeeInr, slots.studentPaysInr], [1000, 100, 1100]);
    const session = (await h.get(`/api/explore-experts/${p.doc._id}`, { token: s.token })).data.data.session;
    assert.deepEqual([session.priceInr, session.platformFeeInr, session.studentPaysInr], [1000, 100, 1100]);

    assert.equal((await h.get("/api/admin/payouts", { token: p.token })).status, 403);
    assert.equal((await h.put("/api/admin/payouts/settings", { commissionPercent: 5 }, { token: p.token })).status, 403);
    await h.put("/api/admin/payouts/settings", { commissionPercent: 15 }, { token: admin.token });
  });
});
