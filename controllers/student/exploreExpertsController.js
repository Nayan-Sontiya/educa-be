// controllers/student/exploreExpertsController.js
// Meet Industry Experts (student): experts suggested for the locked career, search across all experts,
// the expert's profile with ratings & reviews, and their posts with like / dislike.
// The link between a career and an expert is the profession: careers list professions
// (CareerCatalog.professionIds) and every expert picks one profession at registration.
// Only experts verified by the super admin are shown.
const mongoose = require("mongoose");
const IndustryExpert = require("../../models/IndustryExpert");
const ExpertPost = require("../../models/ExpertPost");
const Profession = require("../../models/Profession");
const CareerCatalog = require("../../models/CareerCatalog");
const StudentCareerProfile = require("../../models/StudentCareerProfile");
const reviews = require("../../utils/profileReviews");
const reactions = require("../../utils/postReactions");

const VISIBLE = { verificationStatus: "Verified" };
const PAGE_SIZE = 20;
const SUGGEST_LIMIT = 30;
const POSTS_PAGE = 10;
const POST_CATEGORIES = ExpertPost.schema.path("category").enumValues;
const CARD_FIELDS = "fullName profilePhoto headline jobTitle company professionId industry yearsOfExperience city state languages ratingAverage ratingCount";
const MSG = {
  noLock: "Lock a career in Explore Careers to see experts suggested for it.",
  noProfessions: "We haven't linked professions to this career yet. You can still search all experts.",
  none: "No experts from these professions have joined yet. You can still search all experts.",
};

const uid = (req) => req.user._id || req.user.id;
const str = (v) => (typeof v === "string" ? v.trim() : "");
const escapeRe = (v) => v.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const exact = (v) => new RegExp(`^${escapeRe(v)}$`, "i");
const pageOf = (v) => Math.max(1, Math.floor(Number(v)) || 1);
const RANKING = { ratingAverage: -1, ratingCount: -1, yearsOfExperience: -1, fullName: 1 };

function fail(res, err, message) {
  if (err instanceof reviews.ReviewError) return res.status(err.status).json({ success: false, message: err.message });
  console.error(message, err);
  return res.status(500).json({ success: false, message });
}

async function professionNames() {
  const docs = await Profession.find().select("professionId name").lean();
  return Object.fromEntries(docs.map((p) => [p.professionId, p.name]));
}

async function lockedCareer(userId) {
  const lock = await StudentCareerProfile.findOne({ userId }).select("lockedCareerId").lean();
  if (!lock?.lockedCareerId) return null;
  return CareerCatalog.findOne({ careerId: lock.lockedCareerId, isActive: true }).select("careerId title professionIds").lean();
}

async function postCounts(expertIds) {
  if (!expertIds.length) return {};
  const rows = await ExpertPost.aggregate([{ $match: { expertId: { $in: expertIds } } }, { $group: { _id: "$expertId", n: { $sum: 1 } } }]);
  return Object.fromEntries(rows.map((r) => [String(r._id), r.n]));
}

async function cards(experts, names) {
  const counts = await postCounts(experts.map((e) => e._id));
  return experts.map((e) => ({
    expertId: e._id,
    fullName: e.fullName,
    profilePhoto: e.profilePhoto || "",
    jobTitle: e.jobTitle,
    company: e.company,
    profession: { id: e.professionId || "", name: names[e.professionId] || e.industry || "" },
    yearsOfExperience: e.yearsOfExperience,
    city: e.city,
    state: e.state,
    rating: { average: e.ratingAverage || 0, count: e.ratingCount || 0 },
    postsCount: counts[String(e._id)] || 0,
  }));
}

async function findVisibleExpert(expertId) {
  if (!mongoose.isValidObjectId(expertId)) return null;
  return IndustryExpert.findOne({ _id: expertId, ...VISIBLE }).lean();
}

/** GET /api/explore-experts/suggested — experts whose profession is linked to the locked career */
exports.getSuggested = async (req, res) => {
  try {
    const [career, names] = await Promise.all([lockedCareer(uid(req)), professionNames()]);
    if (!career) {
      return res.json({ success: true, data: { hasLockedCareer: false, career: null, professions: [], experts: [], total: 0, message: MSG.noLock } });
    }
    const professionIds = career.professionIds || [];
    const professions = professionIds.map((id) => ({ id, name: names[id] || id }));
    const base = { hasLockedCareer: true, career: { careerId: career.careerId, title: career.title }, professions };
    if (!professionIds.length) return res.json({ success: true, data: { ...base, experts: [], total: 0, message: MSG.noProfessions } });

    const query = { ...VISIBLE, professionId: { $in: professionIds } };
    const [experts, total] = await Promise.all([
      IndustryExpert.find(query).select(CARD_FIELDS).sort(RANKING).limit(SUGGEST_LIMIT).lean(),
      IndustryExpert.countDocuments(query),
    ]);
    res.json({ success: true, data: { ...base, experts: await cards(experts, names), total, message: total ? "" : MSG.none } });
  } catch (err) {
    fail(res, err, "Could not load suggested experts.");
  }
};

/** GET /api/explore-experts/search?q=&professionId=&state=&city=&language=&page= — all verified experts */
exports.searchExperts = async (req, res) => {
  try {
    const query = { ...VISIBLE };
    const q = str(req.query.q).slice(0, 80);
    if (q) {
      const re = new RegExp(escapeRe(q), "i");
      query.$or = [{ fullName: re }, { company: re }, { jobTitle: re }, { primaryExpertise: re }, { industry: re }, { skills: re }];
    }
    if (str(req.query.professionId)) query.professionId = str(req.query.professionId);
    if (str(req.query.state)) query.state = exact(str(req.query.state));
    if (str(req.query.city)) query.city = exact(str(req.query.city));
    if (str(req.query.language)) query.languages = exact(str(req.query.language));
    const page = pageOf(req.query.page);
    const [experts, total, names] = await Promise.all([
      IndustryExpert.find(query).select(CARD_FIELDS).sort(RANKING).skip((page - 1) * PAGE_SIZE).limit(PAGE_SIZE).lean(),
      IndustryExpert.countDocuments(query),
      professionNames(),
    ]);
    res.json({ success: true, data: { experts: await cards(experts, names), total, page, hasMore: page * PAGE_SIZE < total } });
  } catch (err) {
    fail(res, err, "Could not search experts.");
  }
};

/** GET /api/explore-experts/filters — professions, locations and languages that have verified experts */
exports.getFilters = async (req, res) => {
  try {
    const [experts, names] = await Promise.all([IndustryExpert.find(VISIBLE).select("professionId state city languages").lean(), professionNames()]);
    const professions = {};
    const states = {};
    const languages = {};
    for (const e of experts) {
      if (e.professionId) professions[e.professionId] = (professions[e.professionId] || 0) + 1;
      const state = str(e.state);
      if (state) {
        states[state] ??= { count: 0, cities: new Set() };
        states[state].count++;
        if (str(e.city)) states[state].cities.add(str(e.city));
      }
      for (const l of new Set((e.languages || []).map(str).filter(Boolean))) languages[l] = (languages[l] || 0) + 1;
    }
    const byName = (a, b) => a.name.localeCompare(b.name);
    res.json({
      success: true,
      data: {
        professions: Object.entries(professions).map(([id, count]) => ({ id, name: names[id] || id, count })).sort(byName),
        states: Object.entries(states)
          .map(([state, v]) => ({ state, count: v.count, cities: [...v.cities].sort() }))
          .sort((a, b) => a.state.localeCompare(b.state)),
        languages: Object.entries(languages).map(([name, count]) => ({ name, count })).sort((a, b) => b.count - a.count || a.name.localeCompare(b.name)),
      },
    });
  } catch (err) {
    fail(res, err, "Could not load filters.");
  }
};

/** GET /api/explore-experts/:expertId — profile, rating summary, the student's review and the first reviews */
exports.getExpertDetail = async (req, res) => {
  try {
    const userId = uid(req);
    const expert = await findVisibleExpert(req.params.expertId);
    if (!expert) return res.status(404).json({ success: false, message: "This expert was not found." });
    IndustryExpert.updateOne({ _id: expert._id }, { $inc: { profileViewsCount: 1 } }, { timestamps: false }).catch(() => {});

    const [names, career, summary, mine, firstReviews, postsCount, usedCategories] = await Promise.all([
      professionNames(),
      lockedCareer(userId),
      reviews.ratingSummary("expert", expert._id),
      reviews.myReview("expert", expert._id, userId),
      reviews.listReviews("expert", expert._id, userId, { page: 1, limit: 5 }),
      ExpertPost.countDocuments({ expertId: expert._id }),
      ExpertPost.distinct("category", { expertId: expert._id }),
    ]);
    const forCareer = Boolean(career && expert.professionId && (career.professionIds || []).includes(expert.professionId));
    res.json({
      success: true,
      data: {
        expert: {
          expertId: expert._id,
          fullName: expert.fullName,
          profilePhoto: expert.profilePhoto || "",
          coverPhoto: expert.coverPhoto || "",
          headline: expert.headline || "",
          jobTitle: expert.jobTitle,
          company: expert.company,
          profession: { id: expert.professionId || "", name: names[expert.professionId] || expert.industry || "" },
          primaryExpertise: expert.primaryExpertise || "",
          yearsOfExperience: expert.yearsOfExperience,
          city: expert.city,
          state: expert.state,
          bio: expert.bio || "",
          skills: expert.skills || [],
          education: expert.education || "",
          certifications: expert.certifications || [],
          languages: expert.languages || [],
          links: { linkedIn: expert.linkedInUrl || "", website: expert.websiteUrl || "", portfolio: expert.portfolioUrl || "" },
          memberSince: expert.createdAt,
        },
        career: forCareer ? { careerId: career.careerId, title: career.title } : null,
        rating: summary,
        myReview: mine,
        reviews: firstReviews,
        postsCount,
        postCategories: POST_CATEGORIES.filter((c) => usedCategories.includes(c)),
      },
    });
  } catch (err) {
    fail(res, err, "Could not load this expert.");
  }
};

/** GET /api/explore-experts/:expertId/reviews?page= */
exports.getExpertReviews = async (req, res) => {
  try {
    const expert = await findVisibleExpert(req.params.expertId);
    if (!expert) return res.status(404).json({ success: false, message: "This expert was not found." });
    res.json({ success: true, data: await reviews.listReviews("expert", expert._id, uid(req), { page: pageOf(req.query.page), limit: 10 }) });
  } catch (err) {
    fail(res, err, "Could not load reviews.");
  }
};

/** PUT /api/explore-experts/:expertId/review { rating, text } — add or edit the student's review */
exports.saveExpertReview = async (req, res) => {
  try {
    const expert = await findVisibleExpert(req.params.expertId);
    if (!expert) return res.status(404).json({ success: false, message: "This expert was not found." });
    const myReview = await reviews.saveReview("expert", expert._id, uid(req), req.body);
    const rating = await reviews.ratingSummary("expert", expert._id);
    res.json({ success: true, message: "Thanks! Your review is saved.", data: { myReview, rating } });
  } catch (err) {
    fail(res, err, "Could not save your review.");
  }
};

/** DELETE /api/explore-experts/:expertId/review */
exports.deleteExpertReview = async (req, res) => {
  try {
    const expert = await findVisibleExpert(req.params.expertId);
    if (!expert) return res.status(404).json({ success: false, message: "This expert was not found." });
    await reviews.deleteReview("expert", expert._id, uid(req));
    res.json({ success: true, message: "Your review is deleted.", data: { rating: await reviews.ratingSummary("expert", expert._id) } });
  } catch (err) {
    fail(res, err, "Could not delete your review.");
  }
};

/** Post shape shared with Career Journey's News & Updates. */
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
    dislikesCount: p.dislikesCount || 0,
    myReaction: myReaction || 0,
  };
}
exports.shapePost = shapePost;

/** GET /api/explore-experts/:expertId/posts?category=&page= — the expert's community feed */
exports.getExpertPosts = async (req, res) => {
  try {
    const expert = await findVisibleExpert(req.params.expertId);
    if (!expert) return res.status(404).json({ success: false, message: "This expert was not found." });
    const query = { expertId: expert._id };
    if (POST_CATEGORIES.includes(req.query.category)) query.category = req.query.category;
    const page = pageOf(req.query.page);
    const [posts, total] = await Promise.all([
      ExpertPost.find(query).sort({ publishedAt: -1, _id: -1 }).skip((page - 1) * POSTS_PAGE).limit(POSTS_PAGE).lean(),
      ExpertPost.countDocuments(query),
    ]);
    const mine = await reactions.myReactions("expert", posts.map((p) => p._id), uid(req));
    res.json({ success: true, data: { posts: posts.map((p) => shapePost(p, mine[String(p._id)])), page, total, hasMore: page * POSTS_PAGE < total } });
  } catch (err) {
    fail(res, err, "Could not load posts.");
  }
};

/** PUT /api/explore-experts/posts/:postId/reaction { reaction: "like" | "dislike" | "none" } */
exports.reactToPost = async (req, res) => {
  try {
    const value = reactions.parseReaction(req.body?.reaction);
    if (value === undefined) return res.status(400).json({ success: false, message: "Reaction must be like, dislike or none." });
    if (!mongoose.isValidObjectId(req.params.postId)) return res.status(404).json({ success: false, message: "This post was not found." });
    const post = await ExpertPost.findById(req.params.postId).select("expertId").lean();
    const visible = post && (await IndustryExpert.exists({ _id: post.expertId, ...VISIBLE }));
    if (!visible) return res.status(404).json({ success: false, message: "This post was not found." });
    res.json({ success: true, data: await reactions.react("expert", post._id, uid(req), value) });
  } catch (err) {
    fail(res, err, "Could not save your reaction.");
  }
};
