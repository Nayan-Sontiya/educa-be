// utils/professionalDashboard.js — what industry experts and counsellors share in their own workspace:
// input errors, profile completion, photo upload, own community posts and own ratings & reviews
// (the last two are also used by the college workspace).
const mongoose = require("mongoose");
const PostReaction = require("../models/PostReaction");
const { uploadBuffer, deleteFile, extractPublicIdFromUrl } = require("./cloudinary");
const { matchState } = require("./indianStates");
const { LANGUAGES, cleanList, cleanUrl } = require("./expertProfileFields");
const { ratingSummary, listReviews } = require("./profileReviews");

const uid = (req) => req.user._id || req.user.id; // JWT payload carries `id`
const PHOTO_MAX_BYTES = 5 * 1024 * 1024;

class InputError extends Error {}

function fail(res, err, message) {
  if (err instanceof InputError) return res.status(400).json({ success: false, message: err.message });
  console.error(message, err);
  return res.status(500).json({ success: false, message });
}

/** items: [{ key, label, done }]; each counts equally. */
function completionOf(items) {
  const done = items.filter((i) => i.done).length;
  return {
    percent: items.length ? Math.round((done / items.length) * 100) : 0,
    missing: items.filter((i) => !i.done).map(({ key, label }) => ({ key, label })),
  };
}

/** Delete a replaced / removed image we uploaded (other URLs, e.g. seeded ones, are left alone). */
function deleteOldPhoto(url) {
  if (!url || !/\/educa\/(profile-photos|college-photos)\//.test(url)) return;
  const publicId = extractPublicIdFromUrl(url);
  if (publicId) deleteFile(publicId).catch((err) => console.warn("Could not delete old profile photo:", err.message));
}

/**
 * Check a data URL / bare base64 JPEG, PNG or WebP (under 5 MB) and upload it to Cloudinary.
 * Returns the secure URL; throws InputError for bad input.
 */
async function uploadImage(imageBase64, { folder, transformation }) {
  const raw = String(imageBase64 || "");
  const match = raw.match(/^data:(image\/(?:jpeg|jpg|png|webp));base64,(.+)$/s);
  const base64 = match ? match[2] : raw;
  if (!base64) throw new InputError("Choose a photo to upload.");
  if (raw.startsWith("data:") && !match) throw new InputError("Use a JPG, PNG or WebP photo.");
  const buffer = Buffer.from(base64, "base64");
  if (!buffer.length) throw new InputError("Choose a photo to upload.");
  if (buffer.length > PHOTO_MAX_BYTES) throw new InputError("The photo must be smaller than 5 MB.");
  const result = await uploadBuffer(buffer, { folder, resource_type: "image", transformation });
  return result.secure_url;
}

/**
 * Validated $set builder for profile fields both roles have.
 * text: [[key, label, { required, max }]]; the rest are handled when present in the body.
 */
function commonProfileUpdate(body, text) {
  const set = {};
  for (const [key, label, { required = false, max }] of text) {
    if (body[key] === undefined) continue;
    const v = String(body[key] ?? "").trim();
    if (required && !v) throw new InputError(`${label} cannot be empty.`);
    if (max && v.length > max) throw new InputError(`Keep ${label.toLowerCase()} under ${max} characters.`);
    set[key] = v;
  }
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

/** Values from a fixed list (case-insensitive match, stored with the list's spelling). */
function pickFromList(value, list, { label, min = 0, max = 10 }) {
  const lower = new Map(list.map((x) => [x.toLowerCase(), x]));
  const picked = [];
  for (const v of cleanList(value, 50, 80)) {
    const hit = lower.get(v.toLowerCase());
    if (!hit) throw new InputError(`“${v}” is not in the ${label} list.`);
    if (!picked.includes(hit)) picked.push(hit);
  }
  if (picked.length < min) throw new InputError(`Choose at least ${min === 1 ? "one" : min} ${label}.`);
  if (picked.length > max) throw new InputError(`Choose up to ${max} ${label}.`);
  return picked;
}

function shapeOwnPost(p) {
  return {
    _id: p._id,
    title: p.title,
    description: p.description,
    category: p.category,
    likesCount: p.likesCount || 0,
    publishedAt: p.publishedAt || p.createdAt,
    updatedAt: p.updatedAt,
  };
}

function postInput(body, categories) {
  const title = String(body?.title || "").trim();
  const description = String(body?.description || "").trim();
  const category = String(body?.category || "").trim();
  if (!title) throw new InputError("Add a title.");
  if (title.length > 150) throw new InputError("Keep the title under 150 characters.");
  if (!description) throw new InputError("Write something in the post.");
  if (description.length > 5000) throw new InputError("Keep the post under 5,000 characters.");
  if (!categories.includes(category)) throw new InputError("Choose a category.");
  return { title, description, category };
}

/**
 * Own community posts and own ratings & reviews, for anyone who owns a feed (expert, counsellor, college).
 *   mine(req, res)  the owner's document, or null after answering 404
 *   ownerField      the post's field pointing to the owner
 *   kind            PostReaction.postType and ProfileReview.targetType
 */
function makeOwnFeedHandlers({ mine, PostModel, ownerField, kind }) {
  const categories = PostModel.schema.path("category").enumValues;
  return {
    /** GET /posts — own posts, newest first, plus the category list */
    async listPosts(req, res) {
      try {
        const doc = await mine(req, res);
        if (!doc) return;
        const posts = await PostModel.find({ [ownerField]: doc._id }).sort({ publishedAt: -1, createdAt: -1 }).lean();
        res.json({ success: true, count: posts.length, data: posts.map(shapeOwnPost), categories });
      } catch (err) {
        fail(res, err, "Could not fetch posts.");
      }
    },

    /** POST /posts { title, description, category } */
    async createPost(req, res) {
      try {
        const doc = await mine(req, res);
        if (!doc) return;
        const post = await PostModel.create({ [ownerField]: doc._id, ...postInput(req.body, categories) });
        res.status(201).json({ success: true, data: shapeOwnPost(post), message: "Post published." });
      } catch (err) {
        fail(res, err, "Could not publish post.");
      }
    },

    /** PUT /posts/:id { title, description, category } — likes and the publish date stay */
    async updatePost(req, res) {
      try {
        const doc = await mine(req, res);
        if (!doc) return;
        if (!mongoose.isValidObjectId(req.params.id)) return res.status(404).json({ success: false, message: "Post not found." });
        const post = await PostModel.findOneAndUpdate(
          { _id: req.params.id, [ownerField]: doc._id },
          { $set: postInput(req.body, categories) },
          { new: true, runValidators: true }
        );
        if (!post) return res.status(404).json({ success: false, message: "Post not found." });
        res.json({ success: true, data: shapeOwnPost(post), message: "Post updated." });
      } catch (err) {
        fail(res, err, "Could not update post.");
      }
    },

    /** DELETE /posts/:id — also removes the post's likes */
    async deletePost(req, res) {
      try {
        const doc = await mine(req, res);
        if (!doc) return;
        if (!mongoose.isValidObjectId(req.params.id)) return res.status(404).json({ success: false, message: "Post not found." });
        const post = await PostModel.findOneAndDelete({ _id: req.params.id, [ownerField]: doc._id });
        if (!post) return res.status(404).json({ success: false, message: "Post not found." });
        await PostReaction.deleteMany({ postType: kind, postId: post._id });
        res.json({ success: true, message: "Post deleted." });
      } catch (err) {
        fail(res, err, "Could not delete post.");
      }
    },

    /** GET /reviews?page= — rating summary and visible reviews (hidden ones are not shown) */
    async listReviews(req, res) {
      try {
        const doc = await mine(req, res);
        if (!doc) return;
        const page = Math.max(1, Math.floor(Number(req.query.page)) || 1);
        const [summary, list] = await Promise.all([ratingSummary(kind, doc._id), listReviews(kind, doc._id, null, { page })]);
        res.json({ success: true, data: { summary, ...list } });
      } catch (err) {
        fail(res, err, "Could not load reviews.");
      }
    },
  };
}

/**
 * Handlers for one role.
 *   Model        IndustryExpert / Counsellor
 *   PostModel    ExpertPost / CounsellorPost (owner field `ownerField`)
 *   kind         "expert" / "counsellor" (PostReaction.postType and ProfileReview.targetType)
 *   checklist    (doc) => [{ key, label, done }]
 *   profileUpdate (body) => $set (throws InputError)
 *   label        "Expert" / "Counsellor" for not-found messages
 */
function makeProfessionalDashboard({ Model, PostModel, ownerField, kind, checklist, profileUpdate, label }) {
  const notFound = `${label} profile not found.`;

  async function mine(req, res) {
    const doc = await Model.findOne({ userId: uid(req) });
    if (!doc) res.status(404).json({ success: false, message: notFound });
    return doc;
  }

  const completion = (doc) => completionOf(checklist(doc));

  /** Overview numbers; `extra` lets the role add its own fields. */
  async function overview(doc, professionalCounts) {
    const c = completion(doc);
    if (doc.profileCompletionPercent !== c.percent) {
      await Model.updateOne({ _id: doc._id }, { $set: { profileCompletionPercent: c.percent } }, { timestamps: false });
      doc.profileCompletionPercent = c.percent;
    }
    const [sessions, [postStats]] = await Promise.all([
      professionalCounts(doc.userId),
      PostModel.aggregate([
        { $match: { [ownerField]: doc._id } },
        { $group: { _id: null, posts: { $sum: 1 }, likes: { $sum: "$likesCount" } } },
      ]),
    ]);
    return {
      profileCompletionPercent: c.percent,
      missingProfileItems: c.missing,
      profileViewsCount: doc.profileViewsCount || 0,
      totalCommunityPosts: postStats?.posts || 0,
      totalLikes: postStats?.likes || 0,
      ratingAverage: doc.ratingAverage || 0,
      ratingCount: doc.ratingCount || 0,
      ...sessions,
    };
  }

  const handlers = {
    /** PUT /profile */
    async updateProfile(req, res) {
      try {
        const doc = await mine(req, res);
        if (!doc) return;
        const set = profileUpdate(req.body || {});
        const oldPhoto = doc.profilePhoto;
        Object.assign(doc, set);
        doc.profileCompletionPercent = completion(doc).percent;
        await doc.save();
        if (set.profilePhoto === "" && oldPhoto) deleteOldPhoto(oldPhoto);
        if (set.fullName) await mongoose.model("User").updateOne({ _id: doc.userId }, { $set: { name: set.fullName } });
        res.json({ success: true, data: doc, message: "Profile saved." });
      } catch (err) {
        fail(res, err, "Could not save your profile.");
      }
    },

    /** POST /photo { imageBase64 } — data URL or bare base64 of a JPEG, PNG or WebP image */
    async uploadPhoto(req, res) {
      try {
        const doc = await mine(req, res);
        if (!doc) return;
        const url = await uploadImage(req.body?.imageBase64, {
          folder: "educa/profile-photos",
          transformation: [{ width: 400, height: 400, crop: "fill", gravity: "face" }],
        });
        const oldPhoto = doc.profilePhoto;
        doc.profilePhoto = url;
        doc.profileCompletionPercent = completion(doc).percent;
        await doc.save();
        deleteOldPhoto(oldPhoto);
        res.json({ success: true, data: { profilePhoto: doc.profilePhoto }, message: "Photo updated." });
      } catch (err) {
        fail(res, err, "Could not upload the photo.");
      }
    },

    ...makeOwnFeedHandlers({ mine, PostModel, ownerField, kind }),
  };

  return { mine, overview, completion, handlers };
}

module.exports = {
  uid,
  InputError,
  fail,
  completionOf,
  deleteOldPhoto,
  uploadImage,
  commonProfileUpdate,
  pickFromList,
  makeProfessionalDashboard,
  makeOwnFeedHandlers,
};
