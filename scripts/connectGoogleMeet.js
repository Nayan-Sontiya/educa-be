// scripts/connectGoogleMeet.js — one-time: let the backend create Google Meet links from UtthanAI's Gmail.
//
// Before running: GOOGLE_OAUTH_CLIENT_ID and GOOGLE_OAUTH_CLIENT_SECRET in .env (Google Cloud → OAuth client,
// type "Desktop app", Google Calendar API enabled). Then:
//   node scripts/connectGoogleMeet.js
// A browser opens: sign in with the Gmail that should own the meetings and allow calendar access.
// The script prints GOOGLE_MEET_REFRESH_TOKEN=... — add that line to .env and restart the backend.
const path = require("path");
const http = require("http");
const { exec } = require("child_process");
require("dotenv").config({ path: path.join(__dirname, "..", ".env") });
const { OAuth2Client } = require("google-auth-library");
const { SCOPE } = require("../utils/meetService");

const clientId = String(process.env.GOOGLE_OAUTH_CLIENT_ID || "").trim();
const clientSecret = String(process.env.GOOGLE_OAUTH_CLIENT_SECRET || "").trim();
if (!clientId || !clientSecret) {
  console.error("Add GOOGLE_OAUTH_CLIENT_ID and GOOGLE_OAUTH_CLIENT_SECRET to educa-be/.env first.");
  process.exit(1);
}

const server = http.createServer();
server.listen(0, "127.0.0.1", () => {
  const redirectUri = `http://127.0.0.1:${server.address().port}`;
  const oauth = new OAuth2Client(clientId, clientSecret, redirectUri);
  // offline + consent = Google gives a refresh token the backend can keep using.
  const url = oauth.generateAuthUrl({ access_type: "offline", prompt: "consent", scope: [SCOPE] });

  server.on("request", async (req, res) => {
    const q = new URL(req.url, redirectUri).searchParams;
    if (!q.get("code") && !q.get("error")) return res.end();
    try {
      if (q.get("error")) throw new Error(q.get("error"));
      const { tokens } = await oauth.getToken(q.get("code"));
      if (!tokens.refresh_token) throw new Error("Google sent no refresh token. Remove the app's access at myaccount.google.com/permissions and run this again.");
      res.end("Connected. You can close this tab and go back to the terminal.");
      console.log("\nConnected. Add this line to educa-be/.env, then restart the backend:\n");
      console.log(`GOOGLE_MEET_REFRESH_TOKEN=${tokens.refresh_token}\n`);
      console.log("Then try it: node scripts/testGoogleMeet.js");
    } catch (err) {
      res.end("Something went wrong. See the terminal.");
      console.error("\nCould not connect:", err.message);
    } finally {
      server.close();
    }
  });

  console.log("Opening Google sign-in. If no browser opens, paste this link into one:\n\n" + url + "\n");
  console.log("Google may say the app isn't verified: choose Advanced → Go to (your app name). It is your own app.\n");
  exec(process.platform === "win32" ? `start "" "${url}"` : process.platform === "darwin" ? `open "${url}"` : `xdg-open "${url}"`);
});
