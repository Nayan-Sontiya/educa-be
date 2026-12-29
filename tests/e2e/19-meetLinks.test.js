// User Story 19: Automatic Google Meet links — when an expert / counsellor accepts a session request, the
// backend creates the Meet link (a Google Calendar event on UtthanAI's Gmail account); professionals no
// longer type one. Links are faked here (MEET_GATEWAY=simulate); without Google set up, accepting is refused
// and the request stays waiting.
const { test, describe } = require("node:test");
const assert = require("node:assert/strict");

const SESSION = { requestId: "test", startAt: new Date(Date.now() + 86400000), durationMin: 30 };

describe("Google Meet links (settings)", () => {
  const KEYS = ["MEET_GATEWAY", "NODE_ENV", "GOOGLE_OAUTH_CLIENT_ID", "GOOGLE_OAUTH_CLIENT_SECRET", "GOOGLE_MEET_REFRESH_TOKEN"];
  const withEnv = async (env, fn) => {
    const saved = Object.fromEntries(KEYS.map((k) => [k, process.env[k]]));
    for (const k of KEYS) delete process.env[k];
    Object.assign(process.env, env);
    try {
      return await fn(require("../../utils/meetService"));
    } finally {
      for (const k of KEYS) (saved[k] === undefined ? delete process.env[k] : (process.env[k] = saved[k]));
    }
  };

  test("Not set up: accepting is refused with a clear message", async () => {
    await withEnv({}, async (meet) => {
      assert.equal(meet.isConfigured(), false);
      await assert.rejects(meet.createMeeting(SESSION), (e) => e.status === 503 && /aren't set up yet/.test(e.message));
    });
  });

  test("The fake links are never used in production", async () => {
    await withEnv({ MEET_GATEWAY: "simulate", NODE_ENV: "production" }, async (meet) => {
      assert.equal(meet.isConfigured(), false);
      await assert.rejects(meet.createMeeting(SESSION), (e) => e.status === 503);
    });
  });

  test("Simulated links look like real Meet links and are all different", async () => {
    await withEnv({ MEET_GATEWAY: "simulate" }, async (meet) => {
      const a = await meet.createMeeting(SESSION);
      const b = await meet.createMeeting(SESSION);
      assert.match(a.meetingUri, /^https:\/\/meet\.google\.com\/[a-z]{3}-[a-z]{4}-[a-z]{3}$/);
      assert.ok(a.eventId);
      assert.notEqual(a.meetingUri, b.meetingUri);
    });
  });
});
