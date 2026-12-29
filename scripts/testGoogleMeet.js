// scripts/testGoogleMeet.js — make one real test meeting the same way the app does when a session is accepted.
//   node scripts/testGoogleMeet.js                       meeting starting in 5 minutes, no guests
//   node scripts/testGoogleMeet.js --guest a@gmail.com   …with that Google account added as a guest (no email sent)
//   node scripts/testGoogleMeet.js --delete <eventId>    remove a test meeting
// Then open the link on two devices (one signed in as the guest, one in a private window not signed in)
// WITHOUT the owner Gmail joining, and note who gets straight in and who has to "Ask to join".
const path = require("path");
require("dotenv").config({ path: path.join(__dirname, "..", ".env") });
delete process.env.MEET_GATEWAY; // always the real Google here
const { createMeeting, removeMeeting, isConfigured } = require("../utils/meetService");

(async () => {
  if (!isConfigured()) {
    console.error("Google isn't connected yet: add GOOGLE_OAUTH_CLIENT_ID, GOOGLE_OAUTH_CLIENT_SECRET and GOOGLE_MEET_REFRESH_TOKEN to .env (see scripts/connectGoogleMeet.js).");
    process.exit(1);
  }
  const arg = (name) => {
    const i = process.argv.indexOf(name);
    return i > -1 ? process.argv[i + 1] : "";
  };
  if (arg("--delete")) {
    await removeMeeting(arg("--delete"));
    console.log("Removed (if it existed).");
    return;
  }
  const guest = arg("--guest");
  const startAt = new Date(Date.now() + 5 * 60000);
  const m = await createMeeting({ requestId: `test-${Date.now()}`, startAt, durationMin: 30, title: "UtthanAI test session", guestEmails: guest ? [guest] : [] });
  console.log(`Meet link: ${m.meetingUri}`);
  console.log(`Starts ${startAt.toLocaleString("en-IN", { timeZone: "Asia/Kolkata" })} (IST)${guest ? `, guest: ${guest}` : ""}`);
  console.log(`To remove it later: node scripts/testGoogleMeet.js --delete ${m.eventId}`);
})().catch((err) => {
  console.error(err.message || err);
  process.exit(1);
});
