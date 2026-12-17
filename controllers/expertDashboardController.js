// controllers/expertDashboardController.js — the logged-in industry expert's own workspace
// (overview, profile, photo, community posts, ratings & reviews). Sessions are reworked in Story 9.
const mongoose = require("mongoose");
const IndustryExpert = require("../models/IndustryExpert");
const ExpertPost = require("../models/ExpertPost");
const ExpertSessionBooking = require("../models/ExpertSessionBooking");
const PostReaction = require("../models/PostReaction");
const { uploadBuffer, deleteFile, extractPublicIdFromUrl } = require("../utils/cloudinary");
const { matchState } = require("../utils/indianStates");
const { LANGUAGES, cleanList, cleanUrl } = require("../utils/expertProfileFields");
const { ratingSummary, listReviews } = require("../utils/profileReviews");

const uid = (req) => req.user._id || req.user.id; // JWT payload carries `id`
const POST_CATEGORIES = ExpertPost.schema.path("category").enumValues;
const PHOTO_MAX_BYTES = 5 * 1024 * 1024;

class InputError extends Error {}

async function myExpert(req, res) {
  const expert = await IndustryExpert.findOne({ userId: uid(req) });
  if (!expert) res.status(404).json({ success: false, message: "Expert profile not found." });
  return expert;
}

function fail(res, err, message) {
  if (err instanceof InputError) return res.status(400).json({ success: false, message: err.message });
  console.error(message, err);
  return res.status(500).json({ success: false, message });
}

/** What students see on the profile; each item counts equally towards the completion percentage. */
function profileChecklist(e) {
  return [
    { key: "photo", label: "Add a profile photo", done: Boolean(e.profilePhoto) },
    { key: "headline", label: "Write a headline", done: Boolean(e.headline) },
    { key: "bio", label: "Write your bio", done: Boolean(e.bio) },
    { key: "skills", label: "Add your skills", done: (e.skills || []).length > 0 },
    { key: "languages", label: "Choose languages you speak", done: (e.languages || []).length > 0 },
    { key: "links", label: "Add your LinkedIn or website", done: Boolean(e.linkedInUrl || e.websiteUrl) },
  ];
}

function completionOf(e) {
  const items = profileChecklist(e);
  const done = items.filter((i) => i.done).length;
  return { percent: Math.round((done / items.length) * 100), missing: items.filter((i) => !i.done).map(({ key, label }) => ({ key, label })) };
}

/** Delete a replaced / removed photo we uploaded (other URLs, e.g. seeded ones, are left alone). */
function deleteOldPhoto(url) {
  if (!url || !url.includes("/educa/profile-photos/")) return;
  const publicId = extractPublicIdFromUrl(url);
  if (publicId) deleteFile(publicId).catch((err) => console.warn("Could not delete old profile photo:", err.message));
}

function shapeOwnPost(p) {
  return {
    _id: p._id,
    title: p.title,
    description: p.description,
    category: p.category,
    likesCount: p.likesCount || 0,
    dislikesCount: p.dislikesCount || 0,
    publishedAt: p.publishedAt || p.createdAt,
    updatedAt: p.updatedAt,
  };
}

/** GET /api/experts/dashboard/overview */
exports.getExpertDashboardOverview = async (req, res) => {
  try {
    const expert = await myExpert(req, res);
    if (!expert) return;

    const completion = completionOf(expert);
    if (expert.profileCompletionPercent !== completion.percent) {
      await IndustryExpert.updateOne({ _id: expert._id }, { $set: { profileCompletionPercent: completion.percent } }, { timestamps: false });
      expert.profileCompletionPercent = completion.percent;
    }

    const [postStats] = await ExpertPost.aggregate([
      { $match: { expertId: expert._id } },
      { $group: { _id: null, posts: { $sum: 1 }, likes: { $sum: "$likesCount" }, dislikes: { $sum: "$dislikesCount" } } },
    ]);

    res.json({
      success: true,
      data: {
        expert,
        overview: {
          profileCompletionPercent: completion.percent,
          missingProfileItems: completion.missing,
          profileViewsCount: expert.profileViewsCount || 0,
          totalCommunityPosts: postStats?.posts || 0,
          totalLikes: postStats?.likes || 0,
          totalDislikes: postStats?.dislikes || 0,
          ratingAverage: expert.ratingAverage || 0,
          ratingCount: expert.ratingCount || 0,
        },
      },
    });
  } catch (err) {
    fail(res, err, "Unable to load dashboard overview.");
  }
};

/** Validated $set for the editable profile fields present in the body. Profession is set by the super admin. */
function profileUpdate(body) {
  const set = {};
  const text = (key, label, { required = false, max }) => {
    if (body[key] === undefined) return;
    const v = String(body[key] ?? "").trim();
    if (required && !v) throw new InputError(`${label} cannot be empty.`);
    if (max && v.length > max) throw new InputError(`Keep ${label.toLowerCase()} under ${max} characters.`);
    set[key] = v;
  };
  text("fullName", "Full name", { required: true, max: 100 });
  text("headline", "Headline", { required: true, max: 120 });
  text("bio", "Bio", { required: true, max: 1000 });
  text("jobTitle", "Job title", { required: true, max: 100 });
  text("company", "Company", { required: true, max: 100 });
  text("primaryExpertise", "Primary expertise", { required: true, max: 100 });
  text("city", "City", { required: true, max: 60 });
  text("education", "Education", { max: 200 });

  if (body.yearsOfExperience !== undefined) {
    const years = Number(body.yearsOfExperience);
    if (!Number.isInteger(years) || years < 1 || years > 60) throw new InputError("Years of experience must be a whole number from 1 to 60.");
    set.yearsOfExperience = years;
  }
  if (body.state !== undefined) {
    const state = matchState(body.state);
    if (!state) throw new InputError("Please choose your state from the list.");
    set.state = state;
  }
  if (body.languages !== undefined) {
    const languages = cleanList(body.languages, 10, 40).filter((l) => LANGUAGES.includes(l));
    if (!languages.length) throw new InputError("Choose at least one language you speak.");
    set.languages = languages;
  }
  if (body.skills !== undefined) set.skills = cleanList(body.skills, 15, 40);
  for (const [key, label] of [["linkedInUrl", "LinkedIn link"], ["websiteUrl", "Website link"]]) {
    if (body[key] === undefined) continue;
    const url = cleanUrl(body[key]);
    if (url === null) throw new InputError(`${label} is not a valid web address.`);
    if (key === "linkedInUrl" && url && !/(^|\.)linkedin\.com$/i.test(new URL(url).hostname)) {
      throw new InputError("LinkedIn link must be a linkedin.com address.");
    }
    set[key] = url;
  }
  if (body.profilePhoto === "") set.profilePhoto = ""; // remove photo; new photos go through /photo
  return set;
}

/** PUT /api/experts/dashboard/profile */
exports.updateExpertProfileFull = async (req, res) => {
  try {
    const expert = await myExpert(req, res);
    if (!expert) return;
    const set = profileUpdate(req.body || {});
    const oldPhoto = expert.profilePhoto;
    Object.assign(expert, set);
    expert.profileCompletionPercent = completionOf(expert).percent;
    await expert.save();
    if (set.profilePhoto === "" && oldPhoto) deleteOldPhoto(oldPhoto);
    if (set.fullName) await mongoose.model("User").updateOne({ _id: expert.userId }, { $set: { name: set.fullName } });
    res.json({ success: true, data: expert, message: "Profile saved." });
  } catch (err) {
    fail(res, err, "Could not save your profile.");
  }
};

/** POST /api/experts/dashboard/photo { imageBase64 } — data URL or bare base64 of a JPEG, PNG or WebP image */
exports.uploadExpertPhoto = async (req, res) => {
  try {
    const expert = await myExpert(req, res);
    if (!expert) return;
    const raw = String(req.body?.imageBase64 || "");
    const match = raw.match(/^data:(image\/(?:jpeg|jpg|png|webp));base64,(.+)$/s);
    const base64 = match ? match[2] : raw;
    if (!base64) throw new InputError("Choose a photo to upload.");
    if (raw.startsWith("data:") && !match) throw new InputError("Use a JPG, PNG or WebP photo.");
    const buffer = Buffer.from(base64, "base64");
    if (!buffer.length) throw new InputError("Choose a photo to upload.");
    if (buffer.length > PHOTO_MAX_BYTES) throw new InputError("The photo must be smaller than 5 MB.");

    const result = await uploadBuffer(buffer, {
      folder: "educa/profile-photos",
      resource_type: "image",
      transformation: [{ width: 400, height: 400, crop: "fill", gravity: "face" }],
    });
    const oldPhoto = expert.profilePhoto;
    expert.profilePhoto = result.secure_url;
    expert.profileCompletionPercent = completionOf(expert).percent;
    await expert.save();
    deleteOldPhoto(oldPhoto);
    res.json({ success: true, data: { profilePhoto: expert.profilePhoto }, message: "Photo updated." });
  } catch (err) {
    fail(res, err, "Could not upload the photo.");
  }
};

function postInput(body) {
  const title = String(body?.title || "").trim();
  const description = String(body?.description || "").trim();
  const category = String(body?.category || "").trim();
  if (!title) throw new InputError("Add a title.");
  if (title.length > 150) throw new InputError("Keep the title under 150 characters.");
  if (!description) throw new InputError("Write something in the post.");
  if (description.length > 5000) throw new InputError("Keep the post under 5,000 characters.");
  if (!POST_CATEGORIES.includes(category)) throw new InputError("Choose a category.");
  return { title, description, category };
}

/** GET /api/experts/dashboard/posts — own posts, newest first, plus the category list */
exports.getExpertPosts = async (req, res) => {
  try {
    const expert = await myExpert(req, res);
    if (!expert) return;
    const posts = await ExpertPost.find({ expertId: expert._id }).sort({ publishedAt: -1, createdAt: -1 }).lean();
    res.json({ success: true, count: posts.length, data: posts.map(shapeOwnPost), categories: POST_CATEGORIES });
  } catch (err) {
    fail(res, err, "Could not fetch posts.");
  }
};

/** POST /api/experts/dashboard/posts { title, description, category } */
exports.createExpertPost = async (req, res) => {
  try {
    const expert = await myExpert(req, res);
    if (!expert) return;
    const post = await ExpertPost.create({ expertId: expert._id, ...postInput(req.body) });
    res.status(201).json({ success: true, data: shapeOwnPost(post), message: "Post published." });
  } catch (err) {
    fail(res, err, "Could not publish post.");
  }
};

/** PUT /api/experts/dashboard/posts/:id { title, description, category } — likes and the publish date stay */
exports.updateExpertPost = async (req, res) => {
  try {
    const expert = await myExpert(req, res);
    if (!expert) return;
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(404).json({ success: false, message: "Post not found." });
    const post = await ExpertPost.findOneAndUpdate(
      { _id: req.params.id, expertId: expert._id },
      { $set: postInput(req.body) },
      { new: true, runValidators: true }
    );
    if (!post) return res.status(404).json({ success: false, message: "Post not found." });
    res.json({ success: true, data: shapeOwnPost(post), message: "Post updated." });
  } catch (err) {
    fail(res, err, "Could not update post.");
  }
};

/** DELETE /api/experts/dashboard/posts/:id — also removes the post's likes and dislikes */
exports.deleteExpertPost = async (req, res) => {
  try {
    const expert = await myExpert(req, res);
    if (!expert) return;
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(404).json({ success: false, message: "Post not found." });
    const post = await ExpertPost.findOneAndDelete({ _id: req.params.id, expertId: expert._id });
    if (!post) return res.status(404).json({ success: false, message: "Post not found." });
    await PostReaction.deleteMany({ postType: "expert", postId: post._id });
    res.json({ success: true, message: "Post deleted." });
  } catch (err) {
    fail(res, err, "Could not delete post.");
  }
};

/** GET /api/experts/dashboard/reviews?page= — rating summary and visible reviews (hidden ones are not shown) */
exports.getExpertReviews = async (req, res) => {
  try {
    const expert = await myExpert(req, res);
    if (!expert) return;
    const page = Math.max(1, Math.floor(Number(req.query.page)) || 1);
    const [summary, list] = await Promise.all([ratingSummary("expert", expert._id), listReviews("expert", expert._id, null, { page })]);
    res.json({ success: true, data: { summary, ...list } });
  } catch (err) {
    fail(res, err, "Could not load reviews.");
  }
};

/** GET /api/experts/dashboard/sessions - Session Bookings */
exports.getSessionBookings = async (req, res) => {
  try {
    const userId = req.user._id || req.user.id; // JWT payload carries `id`
    const expert = await IndustryExpert.findOne({ userId });

    if (!expert) {
      return res.status(404).json({ success: false, message: "Expert profile not found." });
    }

    const bookings = await ExpertSessionBooking.find({ expertId: expert._id }).sort({ createdAt: -1 });

    res.json({
      success: true,
      data: bookings,
    });
  } catch (err) {
    console.error("getSessionBookings error:", err);
    res.status(500).json({ success: false, message: "Could not fetch session bookings." });
  }
};

/** PUT /api/experts/dashboard/sessions/:id/status - Accept/Reject Booking */
exports.updateBookingStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body || {}; // "accepted" | "rejected" | "completed"
    const userId = req.user._id || req.user.id; // JWT payload carries `id`

    const expert = await IndustryExpert.findOne({ userId });
    if (!expert) {
      return res.status(404).json({ success: false, message: "Expert profile not found." });
    }

    const booking = await ExpertSessionBooking.findOne({ _id: id, expertId: expert._id });
    if (!booking) {
      return res.status(404).json({ success: false, message: "Session request not found." });
    }

    booking.status = status;
    await booking.save();

    res.json({
      success: true,
      data: booking,
      message: `Session request ${status} successfully.`,
    });
  } catch (err) {
    console.error("updateBookingStatus error:", err);
    res.status(500).json({ success: false, message: "Could not update booking status." });
  }
};

/** GET /api/experts/dashboard/earnings - Earnings & Financials */
exports.getExpertEarnings = async (req, res) => {
  try {
    const userId = req.user._id || req.user.id; // JWT payload carries `id`
    const expert = await IndustryExpert.findOne({ userId });

    if (!expert) {
      return res.status(404).json({ success: false, message: "Expert profile not found." });
    }

    const bookings = await ExpertSessionBooking.find({ expertId: expert._id, status: { $in: ["accepted", "completed"] } });

    let totalEarnings = 0;
    let pendingPayouts = 0;
    let completedPayouts = 0;

    bookings.forEach((b) => {
      totalEarnings += b.amount || 0;
      if (b.status === "completed") completedPayouts += b.amount || 0;
      else pendingPayouts += b.amount || 0;
    });

    res.json({
      success: true,
      data: {
        totalEarnings,
        pendingPayouts,
        completedPayouts,
        transactions: bookings,
      },
    });
  } catch (err) {
    console.error("getExpertEarnings error:", err);
    res.status(500).json({ success: false, message: "Could not fetch earnings." });
  }
};
