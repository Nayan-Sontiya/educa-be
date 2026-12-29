// controllers/bookingController.js — guidance sessions (students ↔ industry experts / counsellors).
// The rules live in utils/bookingService.js.
const S = require("../utils/bookingService");

const uid = (req) => req.user._id || req.user.id; // JWT payload carries `id`

function handle(fn, failMessage) {
  return async (req, res) => {
    try {
      await fn(req, res);
    } catch (err) {
      if (err instanceof S.BookingError) return res.status(err.status).json({ success: false, message: err.message });
      console.error(failMessage, err);
      res.status(500).json({ success: false, message: failMessage });
    }
  };
}

// ----- Students -----

/** GET /api/bookings/slots/:kind/:id — open times for the next two weeks */
exports.getSlots = handle(async (req, res) => {
  res.json({ success: true, data: await S.slotsFor(req.params.kind, req.params.id) });
}, "Could not load open times.");

/** POST /api/bookings { kind, professionalId, startAt, topic, message } */
exports.createBooking = handle(async (req, res) => {
  const booking = await S.createBooking(uid(req), req.body);
  const [shaped] = await S.shapeForStudent([booking.toObject()]);
  res.status(201).json({ success: true, data: shaped, message: "Request sent. You'll see here when they reply." });
}, "Could not send your request.");

/** GET /api/bookings/mine?scope=upcoming|past */
exports.getMine = handle(async (req, res) => {
  res.json({ success: true, data: await S.listForStudent(uid(req), req.query.scope) });
}, "Could not load your sessions.");

/** PUT /api/bookings/:id/cancel { reason } */
exports.cancelMine = handle(async (req, res) => {
  const b = await S.cancelByStudent(uid(req), req.params.id, req.body);
  const [shaped] = await S.shapeForStudent([b.toObject()]);
  res.json({ success: true, data: shaped, message: "Session cancelled." });
}, "Could not cancel the session.");

// ----- Industry experts and counsellors -----

/** GET /api/bookings/professional?scope=requests|upcoming|past */
exports.getProfessional = handle(async (req, res) => {
  const [list, counts] = await Promise.all([S.listForProfessional(req.user, req.query.scope), S.professionalCounts(uid(req))]);
  res.json({ success: true, data: list, counts });
}, "Could not load sessions.");

/** PUT /api/bookings/:id/respond { decision: "accept" | "decline", note } — accepting creates the Meet link. */
exports.respond = handle(async (req, res) => {
  const b = await S.respond(req.user, req.params.id, req.body);
  const [shaped] = await S.shapeForProfessional([b.toObject()]);
  res.json({ success: true, data: shaped, message: b.status === "Accepted" ? "Session accepted. The Google Meet link is ready." : "Request declined." });
}, "Could not save your reply.");

/** PUT /api/bookings/:id/cancel-session { reason } */
exports.cancelByProfessional = handle(async (req, res) => {
  const b = await S.cancelByProfessional(req.user, req.params.id, req.body);
  const [shaped] = await S.shapeForProfessional([b.toObject()]);
  res.json({ success: true, data: shaped, message: "Session cancelled. The student can see your reason." });
}, "Could not cancel the session.");

/** PUT /api/bookings/:id/complete */
exports.complete = handle(async (req, res) => {
  const b = await S.complete(req.user, req.params.id);
  const [shaped] = await S.shapeForProfessional([b.toObject()]);
  res.json({ success: true, data: shaped, message: "Marked as done." });
}, "Could not update the session.");
