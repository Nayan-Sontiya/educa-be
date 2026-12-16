// scripts/seedDemoExpertNews.js
// Sample industry experts until real experts join: one verified expert per profession plus a second one for the
// busiest professions (emails @demo.utthanai.com), with full profiles, posts and a few sample reviews.
// People and companies are made up.
//   node scripts/seedDemoExpertNews.js              add missing sample experts/posts/reviews (keeps existing ones)
//   node scripts/seedDemoExpertNews.js --overwrite  also reset sample profiles and sample reviews
//   node scripts/seedDemoExpertNews.js --remove     delete all sample experts, their users, posts, reviews and reactions
const path = require("path");
require("dotenv").config({ path: path.join(__dirname, "..", ".env"), override: true });
const crypto = require("crypto");
const bcrypt = require("bcryptjs");
const connectDB = require("../config/db");
const User = require("../models/User");
const IndustryExpert = require("../models/IndustryExpert");
const ExpertPost = require("../models/ExpertPost");
const Profession = require("../models/Profession");
const ProfileReview = require("../models/ProfileReview");
const PostReaction = require("../models/PostReaction");
const { refreshRating } = require("../utils/profileReviews");
const DEMO = require("./data/demoExpertNews");
const { PROFILES, EXTRA_EXPERTS, SAMPLE_REVIEWS } = require("./data/demoExpertProfiles");

const DOMAIN = "demo.utthanai.com";
const DOMAIN_RE = new RegExp(`@${DOMAIN.replace(/\./g, "\\.")}$`);
const emailFor = (professionId) => `${professionId.replace(/_/g, ".")}@${DOMAIN}`;
const DAY = 24 * 60 * 60 * 1000;
const OVERWRITE = process.argv.includes("--overwrite");
/** Profiles created by the first version of this script had placeholder values; those are always filled in. */
const isPlaceholder = (e) => e.city === "Demo" || e.company === "UtthanAI sample content";

async function remove() {
  const experts = await IndustryExpert.find({ email: DOMAIN_RE }).select("_id userId").lean();
  const ids = experts.map((e) => e._id);
  const postIds = await ExpertPost.find({ expertId: { $in: ids } }).distinct("_id");
  const [posts, reviews] = await Promise.all([
    ExpertPost.deleteMany({ _id: { $in: postIds } }),
    ProfileReview.deleteMany({ targetType: "expert", targetId: { $in: ids } }),
    PostReaction.deleteMany({ postType: "expert", postId: { $in: postIds } }),
  ]);
  await IndustryExpert.deleteMany({ _id: { $in: ids } });
  await User.deleteMany({ _id: { $in: experts.map((e) => e.userId) } });
  console.log(`Removed ${experts.length} sample experts, ${posts.deletedCount} posts and ${reviews.deletedCount} reviews.`);
}

function profileFields(p, professionName, slug) {
  return {
    city: p.city,
    state: p.state,
    company: p.company,
    yearsOfExperience: p.years,
    headline: p.headline,
    bio: p.bio,
    skills: p.skills,
    education: p.education,
    certifications: p.certifications,
    languages: p.languages,
    industry: professionName,
    primaryExpertise: p.skills[0] || professionName,
    coverPhoto: `https://picsum.photos/seed/expert-${slug}/960/400`,
    isOnboarded: true,
  };
}

async function upsertExpert({ email, fullName, jobTitle, professionId, professionName, profile, slug, password }) {
  let user = await User.findOne({ email });
  if (!user) user = await User.create({ name: fullName, email, password, role: "industry_expert", isOnboarded: true });
  const fields = profileFields(profile, professionName, slug);
  let expert = await IndustryExpert.findOne({ email });
  if (!expert) {
    expert = await IndustryExpert.create({
      userId: user._id, fullName, email, phone: "0000000000", jobTitle, professionId, verificationStatus: "Verified", ...fields,
    });
  } else if (OVERWRITE || isPlaceholder(expert)) {
    await IndustryExpert.updateOne({ _id: expert._id }, { $set: { fullName, jobTitle, professionId, ...fields } });
  }
  return expert;
}

async function addPosts(expert, posts, offset) {
  let added = 0;
  for (const [k, [title, category, description]] of posts.entries()) {
    if (await ExpertPost.exists({ expertId: expert._id, title })) continue;
    await ExpertPost.create({ expertId: expert._id, title, category, description, publishedAt: new Date(Date.now() - (k * 6 + offset) * DAY) });
    added++;
  }
  return added;
}

/** 2–6 sample reviews per expert, picked from the pool so neighbours get different reviews. */
async function addReviews(expert, i) {
  if (OVERWRITE) await ProfileReview.deleteMany({ targetType: "expert", targetId: expert._id, isSample: true });
  else if (await ProfileReview.exists({ targetType: "expert", targetId: expert._id })) return 0;
  const count = 2 + ((i * 7) % 5);
  const docs = Array.from({ length: count }, (_, k) => {
    const [reviewerName, reviewerClass, rating, text] = SAMPLE_REVIEWS[(i * 5 + k * 3) % SAMPLE_REVIEWS.length];
    const at = new Date(Date.now() - (k * 9 + (i % 4) + 2) * DAY);
    return { targetType: "expert", targetId: expert._id, reviewerName, reviewerClass, rating, text, isSample: true, createdAt: at, updatedAt: at };
  });
  await ProfileReview.insertMany(docs, { timestamps: false });
  await refreshRating("expert", expert._id);
  return count;
}

async function seed() {
  const professions = await Profession.find().select("professionId name").lean();
  const nameOf = Object.fromEntries(professions.map((p) => [p.professionId, p.name]));
  // A random password nobody knows: sample experts cannot log in.
  const password = await bcrypt.hash(crypto.randomBytes(24).toString("hex"), 10);
  const list = [
    ...Object.entries(DEMO).map(([professionId, [fullName, jobTitle, posts]]) => ({
      email: emailFor(professionId), fullName, jobTitle, professionId, posts, profile: PROFILES[professionId], slug: professionId,
    })),
    ...EXTRA_EXPERTS.map((x) => ({
      email: `${x.slug}@${DOMAIN}`, fullName: x.fullName, jobTitle: x.jobTitle, professionId: x.professionId, posts: x.posts, profile: x, slug: x.slug,
    })),
  ].filter((x) => nameOf[x.professionId]);

  let addedPosts = 0;
  let addedReviews = 0;
  for (const [i, x] of list.entries()) {
    const expert = await upsertExpert({ ...x, professionName: nameOf[x.professionId], password });
    addedPosts += await addPosts(expert, x.posts, i % 5);
    addedReviews += await addReviews(expert, i);
  }
  console.log(`Done. ${list.length} sample experts ready, ${addedPosts} posts and ${addedReviews} reviews added.`);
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
