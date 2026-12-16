// controllers/student/exploreCounsellorsController.js
// Counsellors (student): every verified counsellor (best rated first) with search and filters,
// the counsellor's profile with ratings & reviews, and their posts with like / dislike.
// Counsellors are not suggested by career: they help with streams, exams, stress and admissions for everyone.
const Counsellor = require("../../models/Counsellor");
const CounsellorPost = require("../../models/CounsellorPost");
const { makeProfileFeedback, uid, pageOf } = require("./profileFeedback");
const { locationsAndLanguages } = require("./exploreExpertsController");

const VISIBLE = { verificationStatus: "Verified" };
const PAGE_SIZE = 20;
const CARD_FIELDS =
  "fullName profilePhoto headline counsellorTypes specialisations organisation qualification yearsOfExperience city state languages ratingAverage ratingCount";
const RANKING = { ratingAverage: -1, ratingCount: -1, yearsOfExperience: -1, fullName: 1 };

const feedback = makeProfileFeedback({
  kind: "counsellor",
  Model: Counsellor,
  PostModel: CounsellorPost,
  ownerField: "counsellorId",
  param: "counsellorId",
  notFound: "This counsellor was not found.",
});
const { fail } = feedback;

const str = (v) => (typeof v === "string" ? v.trim() : "");
const escapeRe = (v) => v.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const exact = (v) => new RegExp(`^${escapeRe(v)}$`, "i");

async function cards(list) {
  const counts = await feedback.postCounts(list.map((c) => c._id));
  return list.map((c) => ({
    counsellorId: c._id,
    fullName: c.fullName,
    profilePhoto: c.profilePhoto || "",
    counsellorTypes: c.counsellorTypes || [],
    specialisations: c.specialisations || [],
    organisation: c.organisation || "",
    qualification: c.qualification || "",
    yearsOfExperience: c.yearsOfExperience,
    city: c.city,
    state: c.state,
    rating: { average: c.ratingAverage || 0, count: c.ratingCount || 0 },
    postsCount: counts[String(c._id)] || 0,
  }));
}

/** GET /api/explore-counsellors/search?q=&type=&specialisation=&language=&state=&city=&page= — all verified counsellors */
exports.searchCounsellors = async (req, res) => {
  try {
    const query = { ...VISIBLE };
    const q = str(req.query.q).slice(0, 80);
    if (q) {
      const re = new RegExp(escapeRe(q), "i");
      query.$or = [{ fullName: re }, { organisation: re }, { specialisations: re }, { counsellorTypes: re }, { qualification: re }];
    }
    if (str(req.query.type)) query.counsellorTypes = exact(str(req.query.type));
    if (str(req.query.specialisation)) query.specialisations = exact(str(req.query.specialisation));
    if (str(req.query.language)) query.languages = exact(str(req.query.language));
    if (str(req.query.state)) query.state = exact(str(req.query.state));
    if (str(req.query.city)) query.city = exact(str(req.query.city));
    const page = pageOf(req.query.page);
    const [list, total] = await Promise.all([
      Counsellor.find(query).select(CARD_FIELDS).sort(RANKING).skip((page - 1) * PAGE_SIZE).limit(PAGE_SIZE).lean(),
      Counsellor.countDocuments(query),
    ]);
    res.json({ success: true, data: { counsellors: await cards(list), total, page, hasMore: page * PAGE_SIZE < total } });
  } catch (err) {
    fail(res, err, "Could not load counsellors.");
  }
};

/** GET /api/explore-counsellors/filters — counsellor types, specialisations, locations and languages in use */
exports.getFilters = async (req, res) => {
  try {
    const list = await Counsellor.find(VISIBLE).select("counsellorTypes specialisations state city languages").lean();
    const count = (field) => {
      const m = {};
      for (const c of list) for (const v of new Set((c[field] || []).map(str).filter(Boolean))) m[v] = (m[v] || 0) + 1;
      return Object.entries(m).map(([name, n]) => ({ name, count: n })).sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
    };
    res.json({ success: true, data: { types: count("counsellorTypes"), specialisations: count("specialisations"), ...locationsAndLanguages(list) } });
  } catch (err) {
    fail(res, err, "Could not load filters.");
  }
};

/** GET /api/explore-counsellors/:counsellorId — profile, rating summary, the student's review and the first reviews */
exports.getCounsellorDetail = feedback.withPerson("Could not load this counsellor.", async (req, res, c) => {
  Counsellor.updateOne({ _id: c._id }, { $inc: { profileViewsCount: 1 } }, { timestamps: false }).catch(() => {});
  const extras = await feedback.profileExtras(c, uid(req));
  res.json({
    success: true,
    data: {
      counsellor: {
        counsellorId: c._id,
        fullName: c.fullName,
        profilePhoto: c.profilePhoto || "",
        coverPhoto: c.coverPhoto || "",
        headline: c.headline || "",
        counsellorTypes: c.counsellorTypes || [],
        specialisations: c.specialisations || [],
        organisation: c.organisation || "",
        qualification: c.qualification || "",
        yearsOfExperience: c.yearsOfExperience,
        city: c.city,
        state: c.state,
        bio: c.bio || "",
        languages: c.languages || [],
        links: { linkedIn: c.linkedInUrl || "", website: c.websiteUrl || "" },
        memberSince: c.createdAt,
      },
      ...extras,
    },
  });
});

exports.getReviews = feedback.getReviews;
exports.saveReview = feedback.saveReview;
exports.deleteReview = feedback.deleteReview;
exports.getPosts = feedback.getPosts;
exports.reactToPost = feedback.reactToPost;
