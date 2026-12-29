// utils/meetService.js — creates the Google Meet link when an expert / counsellor accepts a session.
//
// Meetings belong to one UtthanAI Google Workspace user. A Google Cloud service account with domain-wide
// delegation acts as that user (the Meet API has no app-only access) and calls
// POST https://meet.googleapis.com/v2/spaces with accessType OPEN, so the student and the professional
// join straight from the link — no Google sign-in, nobody has to let them in, the owner is never present.
//
// Settings (.env):
//   GOOGLE_MEET_CLIENT_EMAIL  service account email
//   GOOGLE_MEET_PRIVATE_KEY   its private key (\n escapes are fine)
//   GOOGLE_MEET_OWNER_EMAIL   the Workspace user who owns the meetings
// Admin console → Security → Access and data control → API controls → Domain-wide delegation:
// add the service account's numeric Client ID with scope https://www.googleapis.com/auth/meetings.space.created
//
// MEET_GATEWAY=simulate (never in production) returns a made-up link for tests and local trials.
const crypto = require("crypto");
const { JWT } = require("google-auth-library");

const SCOPE = "https://www.googleapis.com/auth/meetings.space.created";
const SPACES_URL = "https://meet.googleapis.com/v2/spaces";

class MeetError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

const simulated = () => process.env.MEET_GATEWAY === "simulate" && process.env.NODE_ENV !== "production";

function settings() {
  const clientEmail = String(process.env.GOOGLE_MEET_CLIENT_EMAIL || "").trim();
  const privateKey = String(process.env.GOOGLE_MEET_PRIVATE_KEY || "").replace(/\\n/g, "\n").trim();
  const owner = String(process.env.GOOGLE_MEET_OWNER_EMAIL || "").trim();
  return clientEmail && privateKey && owner ? { clientEmail, privateKey, owner } : null;
}

const isConfigured = () => simulated() || !!settings();

let client = null;
function auth(s) {
  if (!client) client = new JWT({ email: s.clientEmail, key: s.privateKey, scopes: [SCOPE], subject: s.owner });
  return client;
}

const letters = (n) => Array.from(crypto.randomBytes(n), (b) => String.fromCharCode(97 + (b % 26))).join("");

/** @returns {Promise<{ meetingUri: string, spaceName: string }>} */
async function createMeeting() {
  if (simulated()) {
    const code = `${letters(3)}-${letters(4)}-${letters(3)}`;
    return { meetingUri: `https://meet.google.com/${code}`, spaceName: `spaces/sim${letters(10)}` };
  }
  const s = settings();
  if (!s) throw new MeetError(503, "Video calls aren't set up yet, so the session can't be accepted right now. Please try again later.");
  try {
    const res = await auth(s).request({
      url: SPACES_URL,
      method: "POST",
      data: { config: { accessType: "OPEN", entryPointAccess: "ALL" } },
    });
    const space = res.data || {};
    if (!space.meetingUri || !space.name) throw new Error("Meet API returned no meeting link");
    return { meetingUri: space.meetingUri, spaceName: space.name };
  } catch (err) {
    console.error("[meet] create space:", err?.response?.data?.error?.message || err?.message || err);
    throw new MeetError(502, "Couldn't create the video call link. Please try again in a minute.");
  }
}

module.exports = { MeetError, createMeeting, isConfigured };
