// scripts/seedDemoExpertNews.js
// Dummy News & Updates for the Career Journey until real industry experts post:
// one verified demo expert per profession (emails @demo.utthanai.com) with 3 posts each.
//   node scripts/seedDemoExpertNews.js            add missing demo experts/posts
//   node scripts/seedDemoExpertNews.js --remove   delete all demo experts, their users and posts
const path = require("path");
require("dotenv").config({ path: path.join(__dirname, "..", ".env"), override: true });
const crypto = require("crypto");
const bcrypt = require("bcryptjs");
const connectDB = require("../config/db");
const User = require("../models/User");
const IndustryExpert = require("../models/IndustryExpert");
const ExpertPost = require("../models/ExpertPost");
const Profession = require("../models/Profession");
const DEMO = require("./data/demoExpertNews");

const DOMAIN = "demo.utthanai.com";
const emailFor = (professionId) => `${professionId.replace(/_/g, ".")}@${DOMAIN}`;
const DAY = 24 * 60 * 60 * 1000;

async function remove() {
  const experts = await IndustryExpert.find({ email: new RegExp(`@${DOMAIN.replace(/\./g, "\\.")}$`) }).select("_id userId").lean();
  const posts = await ExpertPost.deleteMany({ expertId: { $in: experts.map((e) => e._id) } });
  await IndustryExpert.deleteMany({ _id: { $in: experts.map((e) => e._id) } });
  await User.deleteMany({ _id: { $in: experts.map((e) => e.userId) } });
  console.log(`Removed ${experts.length} demo experts and ${posts.deletedCount} posts.`);
}

async function seed() {
  const professions = await Profession.find({ professionId: { $in: Object.keys(DEMO) } }).lean();
  // A random password nobody knows: demo experts cannot log in.
  const password = await bcrypt.hash(crypto.randomBytes(24).toString("hex"), 10);
  let addedPosts = 0;
  for (const [i, p] of professions.entries()) {
    const [fullName, jobTitle, posts] = DEMO[p.professionId];
    const email = emailFor(p.professionId);
    let user = await User.findOne({ email });
    if (!user) user = await User.create({ name: fullName, email, password, role: "industry_expert", isOnboarded: true });
    let expert = await IndustryExpert.findOne({ email });
    if (!expert) {
      expert = await IndustryExpert.create({
        userId: user._id,
        fullName,
        email,
        phone: "0000000000",
        city: "Demo",
        state: "Demo",
        jobTitle,
        company: "UtthanAI sample content",
        professionId: p.professionId,
        industry: p.name,
        primaryExpertise: p.name,
        yearsOfExperience: 10,
        bio: `Sample expert for ${p.name}. These posts are demo content until real industry experts join.`,
        headline: "Sample expert (demo content)",
        verificationStatus: "Verified",
      });
    }
    for (const [k, [title, category, description]] of posts.entries()) {
      const exists = await ExpertPost.exists({ expertId: expert._id, title });
      if (exists) continue;
      await ExpertPost.create({ expertId: expert._id, title, category, description, publishedAt: new Date(Date.now() - (k * 6 + (i % 5)) * DAY) });
      addedPosts++;
    }
    console.log(`Demo expert for ${p.name}: ready`);
  }
  console.log(`Done. ${addedPosts} demo posts added.`);
}

(async () => {
  await connectDB();
  if (process.argv.includes("--remove")) await remove();
  else await seed();
  process.exit(0);
})().catch((err) => {
  console.error("Seeding error:", err);
  process.exit(1);
});
