// utils/meetService.js — creates the Google Meet link when an expert / counsellor accepts a session.
//
// Links come from UtthanAI's Google account (a normal Gmail): each session becomes an event on that
// account's Google Calendar with a Meet link (Calendar API, conferenceData "hangoutsMeet"). The professional
// is added as a guest without any email being sent. The student is not added here: their own calendar could
// show the link before they have paid (payment will add them).
//
// Settings (.env) — see scripts/connectGoogleMeet.js for the one-time setup:
//   GOOGLE_OAUTH_CLIENT_ID, GOOGLE_OAUTH_CLIENT_SECRET   Google Cloud "Desktop app" OAuth client
//   GOOGLE_MEET_REFRESH_TOKEN                            permission from the Gmail account (scope calendar.events)
//
// MEET_GATEWAY=simulate (never in production) returns a made-up link for tests and local trials.
const crypto = require("crypto");
const { OAuth2Client } = require("google-auth-library");

const SCOPE = "https://www.googleapis.com/auth/calendar.events";
const EVENTS_URL = "https://www.googleapis.com/calendar/v3/calendars/primary/events";

class MeetError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

const simulated = () => process.env.MEET_GATEWAY === "simulate" && process.env.NODE_ENV !== "production";

function settings() {
  const clientId = String(process.env.GOOGLE_OAUTH_CLIENT_ID || "").trim();
  const clientSecret = String(process.env.GOOGLE_OAUTH_CLIENT_SECRET || "").trim();
  const refreshToken = String(process.env.GOOGLE_MEET_REFRESH_TOKEN || "").trim();
  return clientId && clientSecret && refreshToken ? { clientId, clientSecret, refreshToken } : null;
}

const isConfigured = () => simulated() || !!settings();

let client = null;
function auth(s) {
  if (!client) {
    client = new OAuth2Client(s.clientId, s.clientSecret);
    client.setCredentials({ refresh_token: s.refreshToken });
  }
  return client;
}

const letters = (n) => Array.from(crypto.randomBytes(n), (b) => String.fromCharCode(97 + (b % 26))).join("");
const googleMessage = (err) => err?.response?.data?.error?.message || err?.response?.data?.error_description || err?.message || String(err);
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

/**
 * @param {{ requestId: string, startAt: Date, durationMin: number, title?: string, guestEmails?: string[] }} session
 * @returns {Promise<{ meetingUri: string, eventId: string }>}
 */
async function createMeeting({ requestId, startAt, durationMin, title = "UtthanAI guidance session", guestEmails = [] }) {
  if (simulated()) {
    return { meetingUri: `https://meet.google.com/${letters(3)}-${letters(4)}-${letters(3)}`, eventId: `sim${letters(12)}` };
  }
  const s = settings();
  if (!s) throw new MeetError(503, "Video calls aren't set up yet, so the session can't be accepted right now. Please try again later.");
  const start = new Date(startAt);
  const end = new Date(start.getTime() + (durationMin || 30) * 60000);
  try {
    const g = auth(s);
    const res = await g.request({
      url: `${EVENTS_URL}?conferenceDataVersion=1&sendUpdates=none`,
      method: "POST",
      data: {
        summary: title,
        description: "Video session booked on UtthanAI. Join with the Google Meet link at the session time.",
        start: { dateTime: start.toISOString(), timeZone: "Asia/Kolkata" },
        end: { dateTime: end.toISOString(), timeZone: "Asia/Kolkata" },
        attendees: guestEmails.filter(Boolean).map((email) => ({ email })),
        guestsCanSeeOtherGuests: false,
        guestsCanInviteOthers: false,
        guestsCanModify: false,
        reminders: { useDefault: false, overrides: [] },
        conferenceData: { createRequest: { requestId: String(requestId).slice(0, 60), conferenceSolutionKey: { type: "hangoutsMeet" } } },
      },
    });
    let event = res.data || {};
    // Google sometimes finishes making the Meet link a moment later.
    for (let i = 0; i < 4 && !event.hangoutLink && event.id; i++) {
      await wait(800);
      event = (await g.request({ url: `${EVENTS_URL}/${encodeURIComponent(event.id)}`, method: "GET" })).data || {};
    }
    if (!event.hangoutLink) throw new Error(`no Meet link on event (${event.conferenceData?.createRequest?.status?.statusCode || "unknown"})`);
    return { meetingUri: event.hangoutLink, eventId: event.id };
  } catch (err) {
    console.error("[meet] create event:", googleMessage(err));
    throw new MeetError(502, "Couldn't create the video call link. Please try again in a minute.");
  }
}

/** Remove the calendar event (and so its Meet link) of a cancelled session. Never throws. */
async function removeMeeting(eventId) {
  const s = settings();
  if (!eventId || simulated() || !s || /^sim/.test(eventId)) return;
  try {
    await auth(s).request({ url: `${EVENTS_URL}/${encodeURIComponent(eventId)}?sendUpdates=none`, method: "DELETE" });
  } catch (err) {
    if (err?.response?.status !== 404 && err?.response?.status !== 410) console.error("[meet] delete event:", googleMessage(err));
  }
}

/** Before bookings are cancelled in bulk (account deleted): remove their calendar events. Never throws. */
async function removeMeetingsOf(Booking, filter) {
  try {
    const rows = await Booking.find({ ...filter, meetEventId: { $nin: ["", null] } }).select("meetEventId").lean();
    await Promise.all(rows.map((r) => removeMeeting(r.meetEventId)));
  } catch (err) {
    console.error("[meet] remove events:", err?.message || err);
  }
}

module.exports = { MeetError, SCOPE, createMeeting, removeMeeting, removeMeetingsOf, isConfigured };
