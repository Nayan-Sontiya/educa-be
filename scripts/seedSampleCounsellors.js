// scripts/seedSampleCounsellors.js
// Sample verified counsellors until real counsellors join (emails @counsellors.utthanai.test), with
// profiles, posts and a few sample reviews. People and organisations are made up; they cannot log in.
//   node scripts/seedSampleCounsellors.js              add missing sample counsellors/posts/reviews (keeps existing ones)
//   node scripts/seedSampleCounsellors.js --overwrite  also reset sample profiles and sample reviews
//   node scripts/seedSampleCounsellors.js --remove     delete all sample counsellors, their users, posts, reviews and reactions
const path = require("path");
require("dotenv").config({ path: path.join(__dirname, "..", ".env"), override: true });
const crypto = require("crypto");
const bcrypt = require("bcryptjs");
const connectDB = require("../config/db");
const User = require("../models/User");
const Counsellor = require("../models/Counsellor");
const CounsellorPost = require("../models/CounsellorPost");
const ProfileReview = require("../models/ProfileReview");
const PostReaction = require("../models/PostReaction");
const { refreshRating } = require("../utils/profileReviews");
const { COUNSELLORS, SAMPLE_REVIEWS } = require("./data/sampleCounsellors");

const DOMAIN = "counsellors.utthanai.test";
const DOMAIN_RE = new RegExp(`@${DOMAIN.replace(/\./g, "\\.")}$`);
const DAY = 24 * 60 * 60 * 1000;
const OVERWRITE = process.argv.includes("--overwrite");

async function remove() {
  const list = await Counsellor.find({ email: DOMAIN_RE }).select("_id userId").lean();
  const ids = list.map((c) => c._id);
  const postIds = await CounsellorPost.find({ counsellorId: { $in: ids } }).distinct("_id");
  const [posts, reviews] = await Promise.all([
    CounsellorPost.deleteMany({ _id: { $in: postIds } }),
    ProfileReview.deleteMany({ targetType: "counsellor", targetId: { $in: ids } }),
    PostReaction.deleteMany({ postType: "counsellor", postId: { $in: postIds } }),
  ]);
  await Counsellor.deleteMany({ _id: { $in: ids } });
  await User.deleteMany({ _id: { $in: list.map((c) => c.userId) } });
  console.log(`Removed ${list.length} sample counsellors, ${posts.deletedCount} posts and ${reviews.deletedCount} reviews.`);
}

function fields(c) {
  return {
    fullName: c.fullName,
    city: c.city,
    state: c.state,
    counsellorTypes: c.types,
    specialisations: c.specialisations,
    organisation: c.organisation,
    qualification: c.qualification,
    yearsOfExperience: c.years,
    headline: c.headline,
    bio: c.bio,
    languages: c.languages,
    coverPhoto: `https://picsum.photos/seed/counsellor-${c.slug}/960/400`,
    isOnboarded: true,
  };
}

async function seed() {
  // A random password nobody knows: sample counsellors cannot log in.
  const password = await bcrypt.hash(crypto.randomBytes(24).toString("hex"), 10);
  let addedPosts = 0;
  let addedReviews = 0;
  for (const [i, c] of COUNSELLORS.entries()) {
    const email = `${c.slug}@${DOMAIN}`;
    let user = await User.findOne({ email });
    if (!user) user = await User.create({ name: c.fullName, email, password, role: "counsellor", isOnboarded: true });
    let counsellor = await Counsellor.findOne({ email });
    if (!counsellor) {
      counsellor = await Counsellor.create({ userId: user._id, email, phone: "0000000000", verificationStatus: "Verified", ...fields(c) });
    } else if (OVERWRITE) {
      await Counsellor.updateOne({ _id: counsellor._id }, { $set: fields(c) });
    }

    for (const [k, [title, category, description]] of c.posts.entries()) {
      if (await CounsellorPost.exists({ counsellorId: counsellor._id, title })) continue;
      await CounsellorPost.create({ counsellorId: counsellor._id, title, category, description, publishedAt: new Date(Date.now() - (k * 7 + (i % 6) + 1) * DAY) });
      addedPosts++;
    }

    if (OVERWRITE) await ProfileReview.deleteMany({ targetType: "counsellor", targetId: counsellor._id, isSample: true });
    if (!(await ProfileReview.exists({ targetType: "counsellor", targetId: counsellor._id }))) {
      const count = 2 + ((i * 3) % 5);
      const docs = Array.from({ length: count }, (_, k) => {
        const [reviewerName, reviewerClass, rating, text] = SAMPLE_REVIEWS[(i * 4 + k * 3) % SAMPLE_REVIEWS.length];
        const at = new Date(Date.now() - (k * 8 + (i % 5) + 2) * DAY);
        return { targetType: "counsellor", targetId: counsellor._id, reviewerName, reviewerClass, rating, text, isSample: true, createdAt: at, updatedAt: at };
      });
      await ProfileReview.insertMany(docs, { timestamps: false });
      await refreshRating("counsellor", counsellor._id);
      addedReviews += count;
    }
  }
  console.log(`Done. ${COUNSELLORS.length} sample counsellors ready, ${addedPosts} posts and ${addedReviews} reviews added.`);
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
