// controllers/student/profileFeedback.js
// Reviews, posts and post likes on an industry expert's, counsellor's or college's page (student app).
// All three use the same handlers; only the models and the "visible" rules differ.
const mongoose = require("mongoose");
const reviews = require("../../utils/profileReviews");
const reactions = require("../../utils/postReactions");
const ProfessionalAvailability = require("../../models/ProfessionalAvailability");
const { payoutReady } = require("../../utils/bookingService");
const { getCommissionPercent } = require("../../utils/professionalPayout");
const { split } = require("../../utils/sessionFees");

const POSTS_PAGE = 10;
const uid = (req) => req.user._id || req.user.id;
const pageOf = (v) => Math.max(1, Math.floor(Number(v)) || 1);

function fail(res, err, message) {
  if (err instanceof reviews.ReviewError) return res.status(err.status).json({ success: false, message: err.message });
  console.error(message, err);
  return res.status(500).json({ success: false, message });
}

/** Post shape shared by the profile feed and Career Journey's News & Updates. */
function shapePost(p, myReaction) {
  return {
    postId: p._id,
    title: p.title,
    description: p.description,
    category: p.category,
    images: p.images || [],
    videoUrl: p.videoUrl || "",
    publishedAt: p.publishedAt,
    likesCount: p.likesCount || 0,
    myReaction: myReaction || 0,
  };
}

/**
 * @param kind        "expert" | "counsellor" | "college" (ProfileReview.targetType and PostReaction.postType)
 * @param Model       IndustryExpert | Counsellor | College
 * @param PostModel   ExpertPost | CounsellorPost | CollegePost
 * @param ownerField  the post's field pointing to the person ("expertId" | "counsellorId" | "collegeId")
 * @param param       route parameter holding the person's id
 * @param notFound    message when the person is not found or not verified
 * @param postFilter  extra condition for posts students may see (college posts: published only)
 * @param sessions    whether the person takes paid sessions (experts and counsellors)
 */
function makeProfileFeedback({ kind, Model, PostModel, ownerField, param, notFound, postFilter = {}, sessions = true }) {
  const VISIBLE = { verificationStatus: "Verified" };
  const categories = PostModel.schema.path("category").enumValues;

  async function findVisible(id) {
    if (!mongoose.isValidObjectId(id)) return null;
    return Model.findOne({ _id: id, ...VISIBLE }).lean();
  }

  /** Wraps a handler that needs the visible person; answers 404 otherwise. */
  const withPerson = (message, handler) => async (req, res) => {
    try {
      const person = await findVisible(req.params[param]);
      if (!person) return res.status(404).json({ success: false, message: notFound });
      await handler(req, res, person);
    } catch (err) {
      fail(res, err, message);
    }
  };

  /** Rating summary, the student's review, first reviews and post info — for the profile endpoint. */
  async function profileExtras(person, userId) {
    const [rating, myReview, firstReviews, postsCount, used, availability, paid] = await Promise.all([
      reviews.ratingSummary(kind, person._id),
      reviews.myReview(kind, person._id, userId),
      reviews.listReviews(kind, person._id, userId, { page: 1, limit: 5 }),
      PostModel.countDocuments({ [ownerField]: person._id, ...postFilter }),
      PostModel.distinct("category", { [ownerField]: person._id, ...postFilter }),
      sessions ? ProfessionalAvailability.findOne({ userId: person.userId }).select("sessionPriceInr sessionDurationMin").lean() : null,
      sessions ? payoutReady(person.userId) : false,
    ]);
    const extras = { rating, myReview, reviews: firstReviews, postsCount, postCategories: categories.filter((c) => used.includes(c)) };
    if (!sessions) return extras;
    // Price of a session; null = not taking bookings yet (no price, or payout details not verified).
    // studentPaysInr = price + half of UtthanAI's commission (the platform fee).
    const priceInr = (paid && availability?.sessionPriceInr) || null;
    const fees = priceInr ? split(priceInr, await getCommissionPercent()) : null;
    return { ...extras, session: { priceInr, platformFeeInr: fees?.platformFeeInr ?? null, studentPaysInr: fees?.studentPaysInr ?? null, durationMin: availability?.sessionDurationMin || 30 } };
  }

  /** Number of posts per person, for list cards. */
  async function postCounts(ids) {
    if (!ids.length) return {};
    const rows = await PostModel.aggregate([{ $match: { [ownerField]: { $in: ids }, ...postFilter } }, { $group: { _id: `$${ownerField}`, n: { $sum: 1 } } }]);
    return Object.fromEntries(rows.map((r) => [String(r._id), r.n]));
  }

  return {
    findVisible,
    withPerson,
    profileExtras,
    postCounts,
    fail,

    /** GET /:id/reviews?page= */
    getReviews: withPerson("Could not load reviews.", async (req, res, person) => {
      res.json({ success: true, data: await reviews.listReviews(kind, person._id, uid(req), { page: pageOf(req.query.page), limit: 10 }) });
    }),

    /** PUT /:id/review { rating, text } — add or edit the student's review */
    saveReview: withPerson("Could not save your review.", async (req, res, person) => {
      const myReview = await reviews.saveReview(kind, person._id, uid(req), req.body);
      res.json({ success: true, message: "Thanks! Your review is saved.", data: { myReview, rating: await reviews.ratingSummary(kind, person._id) } });
    }),

    /** DELETE /:id/review */
    deleteReview: withPerson("Could not delete your review.", async (req, res, person) => {
      await reviews.deleteReview(kind, person._id, uid(req));
      res.json({ success: true, message: "Your review is deleted.", data: { rating: await reviews.ratingSummary(kind, person._id) } });
    }),

    /** GET /:id/posts?category=&page= — the person's community feed */
    getPosts: withPerson("Could not load posts.", async (req, res, person) => {
      const query = { [ownerField]: person._id, ...postFilter };
      if (categories.includes(req.query.category)) query.category = req.query.category;
      const page = pageOf(req.query.page);
      const [posts, total] = await Promise.all([
        PostModel.find(query).sort({ publishedAt: -1, _id: -1 }).skip((page - 1) * POSTS_PAGE).limit(POSTS_PAGE).lean(),
        PostModel.countDocuments(query),
      ]);
      const mine = await reactions.myReactions(kind, posts.map((p) => p._id), uid(req));
      res.json({ success: true, data: { posts: posts.map((p) => shapePost(p, mine[String(p._id)])), page, total, hasMore: page * POSTS_PAGE < total } });
    }),

    /** PUT /posts/:postId/reaction { reaction: "like" | "none" } */
    reactToPost: async (req, res) => {
      try {
        const value = reactions.parseReaction(req.body?.reaction);
        if (value === undefined) return res.status(400).json({ success: false, message: "Reaction must be like or none." });
        if (!mongoose.isValidObjectId(req.params.postId)) return res.status(404).json({ success: false, message: "This post was not found." });
        const post = await PostModel.findOne({ _id: req.params.postId, ...postFilter }).select(ownerField).lean();
        const visible = post && (await Model.exists({ _id: post[ownerField], ...VISIBLE }));
        if (!visible) return res.status(404).json({ success: false, message: "This post was not found." });
        res.json({ success: true, data: await reactions.react(kind, post._id, uid(req), value) });
      } catch (err) {
        fail(res, err, "Could not save your reaction.");
      }
    },
  };
}

module.exports = { makeProfileFeedback, shapePost, uid, pageOf };
