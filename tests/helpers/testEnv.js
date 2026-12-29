// tests/helpers/testEnv.js
// Preloaded (node -r) into the API server and seed scripts during tests.
// server.js loads .env with override:true, so we wrap dotenv.config to re-apply
// test values afterwards. Every outbound service is disabled so tests can never
// send real email/SMS/WhatsApp or charge payments, and never touch a real database.
const dotenv = require("dotenv");

const TEST_ENV = {
  NODE_ENV: "test",
  MONGO_URI: process.env.TEST_MONGO_URI,
  PORT: process.env.TEST_API_PORT || "5055",
  JWT_SECRET: "test_jwt_secret",
  MAIL_ENABLED: "false",
  RESEND_API_KEY: "",
  SMTP_HOST: "",
  SMTP_USER: "",
  SMTP_PASS: "",
  FAST2SMS_API_KEY: "",
  WHATSAPP_ACCESS_TOKEN: "",
  WHATSAPP_PHONE_NUMBER_ID: "",
  RAZORPAY_KEY_ID: "rzp_test_dummy",
  RAZORPAY_KEY_SECRET: "dummy_secret",
  WEBHOOK_SECRET: "whsec_test",
  // Payout accounts (Razorpay Route) are faked: see utils/payoutGateway.js.
  PAYOUT_GATEWAY: "simulate",
  // Google Meet links are faked too: see utils/meetService.js.
  MEET_GATEWAY: "simulate",
  GOOGLE_OAUTH_CLIENT_ID: "",
  GOOGLE_OAUTH_CLIENT_SECRET: "",
  GOOGLE_MEET_REFRESH_TOKEN: "",
  CLOUDINARY_API_KEY: "",
  CLOUDINARY_API_SECRET: "",
  CLOUDINARY_CLOUD_NAME: "",
  FIREBASE_PROJECT_ID: "",
  FIREBASE_CLIENT_EMAIL: "",
  FIREBASE_PRIVATE_KEY: "",
  OPENAI_API_KEY: "",
  // Uploaded test files go to a throwaway folder, never the real uploads/ directory.
  UPLOADS_DIR: require("path").join(require("os").tmpdir(), "utthan-test-uploads"),
};

if (!TEST_ENV.MONGO_URI || !/^mongodb:\/\/(127\.0\.0\.1|localhost)/.test(TEST_ENV.MONGO_URI)) {
  throw new Error("testEnv: TEST_MONGO_URI must point at a local in-memory MongoDB.");
}

const originalConfig = dotenv.config;
dotenv.config = (...args) => {
  const result = originalConfig(...args);
  Object.assign(process.env, TEST_ENV);
  return result;
};
Object.assign(process.env, TEST_ENV);
