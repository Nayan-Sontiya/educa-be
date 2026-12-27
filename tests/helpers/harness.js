// tests/helpers/harness.js
// Boots an in-memory MongoDB + the real API server (server.js) for end-to-end tests.
const path = require("path");
const { spawn, execFile } = require("child_process");
const net = require("net");
const jwt = require("jsonwebtoken");
const mongoose = require("mongoose");
const { MongoMemoryServer } = require("mongodb-memory-server");

const ROOT = path.join(__dirname, "..", "..");
const PRELOAD = path.join(__dirname, "testEnv.js");

let mongod;
let server;
let baseUrl;
let serverLog = "";

function freePort() {
  return new Promise((resolve, reject) => {
    const srv = net.createServer();
    srv.listen(0, "127.0.0.1", () => {
      const { port } = srv.address();
      srv.close(() => resolve(port));
    });
    srv.on("error", reject);
  });
}

async function waitForServer(url, timeoutMs = 90000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const res = await fetch(url);
      if (res.ok) return;
    } catch {
      /* not up yet */
    }
    await new Promise((r) => setTimeout(r, 250));
  }
  throw new Error(`API server did not start in time.\n${serverLog}`);
}

/**
 * Run a seed script (they call process.exit) against the test DB.
 * Asynchronous on purpose: a blocking execFileSync stops this process from draining the
 * in-memory mongod's log pipe, and once that pipe fills mongod stops accepting connections.
 */
function runSeed(script, env) {
  return new Promise((resolve, reject) => {
    execFile(process.execPath, ["-r", PRELOAD, path.join(ROOT, "scripts", script)], { cwd: ROOT, env, maxBuffer: 20 * 1024 * 1024 }, (err, stdout, stderr) =>
      err ? reject(new Error(`Seed ${script} failed:
${stdout}
${stderr}`)) : resolve()
    );
  });
}

async function start({ seeds = [] } = {}) {
  mongod = await MongoMemoryServer.create({ instance: { launchTimeout: 120000 } });
  const port = await freePort();
  const env = {
    ...process.env,
    TEST_MONGO_URI: mongod.getUri("utthan_test"),
    TEST_API_PORT: String(port),
  };

  for (const s of seeds) await runSeed(s, env);

  server = spawn(process.execPath, ["-r", PRELOAD, path.join(ROOT, "server.js")], {
    cwd: ROOT,
    env,
    stdio: ["ignore", "pipe", "pipe"],
  });
  server.stdout.on("data", (d) => (serverLog += d));
  server.stderr.on("data", (d) => (serverLog += d));

  baseUrl = `http://127.0.0.1:${port}`;
  await waitForServer(`${baseUrl}/`);
  await mongoose.connect(env.TEST_MONGO_URI);
}

async function stop() {
  await mongoose.disconnect().catch(() => {});
  if (server) server.kill();
  if (mongod) await mongod.stop();
}

/** Create a user directly in the test DB and return { user, token }. */
async function createUser(role, overrides = {}) {
  const User = require(path.join(ROOT, "models", "User"));
  const n = `${role}_${Date.now()}_${Math.floor(Math.random() * 1e6)}`;
  const user = await User.create({
    name: overrides.name || `Test ${role}`,
    email: overrides.email || `${n}@test.local`,
    username: overrides.username || n,
    password: overrides.password || "hashed-not-used",
    role,
    ...overrides,
  });
  const token = jwt.sign({ id: user._id, role: user.role, schoolId: user.schoolId }, "test_jwt_secret", {
    expiresIn: "1h",
  });
  return { user, token };
}

/** Mark a professional's payout details as verified by Razorpay, so students can book them. */
async function verifyPayout(user) {
  const ProfessionalPayout = require(path.join(ROOT, "models", "ProfessionalPayout"));
  return ProfessionalPayout.findOneAndUpdate(
    { userId: user._id },
    { $set: { role: user.role, status: "verified", holderName: "Test Person", panLast4: "234F", accountLast4: "4321", ifsc: "HDFC0001234", verifiedAt: new Date() } },
    { upsert: true, new: true }
  );
}

async function api(method, urlPath, { token, body } = {}) {
  const res = await fetch(`${baseUrl}${urlPath}`, {
    method,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  let data = null;
  const text = await res.text();
  try {
    data = JSON.parse(text);
  } catch {
    data = text;
  }
  return { status: res.status, data };
}

module.exports = {
  start,
  stop,
  createUser,
  verifyPayout,
  api,
  get: (p, opts) => api("GET", p, opts),
  post: (p, body, opts = {}) => api("POST", p, { ...opts, body }),
  put: (p, body, opts = {}) => api("PUT", p, { ...opts, body }),
  patch: (p, body, opts = {}) => api("PATCH", p, { ...opts, body }),
  del: (p, opts) => api("DELETE", p, opts),
  model: (name) => require(path.join(ROOT, "models", name)),
  baseUrl: () => baseUrl,
  serverLog: () => serverLog,
  serverLog: () => serverLog,
  /** Wait until the server log matches (for fire-and-forget side effects like emails). */
  waitForLog: async (re, timeoutMs = 5000) => {
    const start = Date.now();
    while (Date.now() - start < timeoutMs) {
      if (re.test(serverLog)) return true;
      await new Promise((r) => setTimeout(r, 100));
    }
    return re.test(serverLog);
  },
};
