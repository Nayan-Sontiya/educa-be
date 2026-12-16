// controllers/student/exploreExpertsController.js
// Meet Industry Experts (student): experts suggested for the locked career, search across all experts,
// the expert's profile with ratings & reviews, and their posts with like / dislike.
// The link between a career and an expert is the profession: careers list professions
// (CareerCatalog.professionIds) and every expert picks one profession at registration.
// Only experts verified by the super admin are shown.
const IndustryExpert = require("../../models/IndustryExpert");
const ExpertPost = require("../../models/ExpertPost");
const Profession = require("../../models/Profession");
const CareerCatalog = require("../../models/CareerCatalog");
const StudentCareerProfile = require("../../models/StudentCareerProfile");
const { makeProfileFeedback, uid, pageOf } = require("./profileFeedback");

const VISIBLE = { verificationStatus: "Verified" };
const PAGE_SIZE = 20;
const SUGGEST_LIMIT = 30;
const CARD_FIELDS = "fullName profilePhoto headline jobTitle company professionId industry yearsOfExperience city state languages ratingAverage ratingCount";
const RANKING = { ratingAverage: -1, ratingCount: -1, yearsOfExperience: -1, fullName: 1 };
const MSG = {
  noLock: "Lock a career in Explore Careers to see experts suggested for it.",
  noProfessions: "We haven't linked professions to this career yet. You can still search all experts.",
  none: "No experts from these professions have joined yet. You can still search all experts.",
};

const feedback = makeProfileFeedback({
  kind: "expert",
  Model: IndustryExpert,
  PostModel: ExpertPost,
  ownerField: "expertId",
  param: "expertId",
  notFound: "This expert was not found.",
});
const { fail } = feedback;

const str = (v) => (typeof v === "string" ? v.trim() : "");
const escapeRe = (v) => v.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const exact = (v) => new RegExp(`^${escapeRe(v)}$`, "i");

async function professionNames() {
  const docs = await Profession.find().select("professionId name").lean();
  return Object.fromEntries(docs.map((p) => [p.professionId, p.name]));
}

async function lockedCareer(userId) {
  const lock = await StudentCareerProfile.findOne({ userId }).select("lockedCareerId").lean();
  if (!lock?.lockedCareerId) return null;
  return CareerCatalog.findOne({ careerId: lock.lockedCareerId, isActive: true }).select("careerId title professionIds").lean();
}

async function cards(experts, names) {
  const counts = await feedback.postCounts(experts.map((e) => e._id));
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

/** Locations and languages of a list of people: { states: [{ state, count, cities }], languages: [{ name, count }] } */
function locationsAndLanguages(people) {
  const states = {};
  const languages = {};
  for (const p of people) {
    const state = str(p.state);
    if (state) {
      states[state] ??= { count: 0, cities: new Set() };
      states[state].count++;
      if (str(p.city)) states[state].cities.add(str(p.city));
    }
    for (const l of new Set((p.languages || []).map(str).filter(Boolean))) languages[l] = (languages[l] || 0) + 1;
  }
  return {
    states: Object.entries(states)
      .map(([state, v]) => ({ state, count: v.count, cities: [...v.cities].sort() }))
      .sort((a, b) => a.state.localeCompare(b.state)),
    languages: Object.entries(languages).map(([name, count]) => ({ name, count })).sort((a, b) => b.count - a.count || a.name.localeCompare(b.name)),
  };
}
exports.locationsAndLanguages = locationsAndLanguages;

/** GET /api/explore-experts/filters — professions, locations and languages that have verified experts */
exports.getFilters = async (req, res) => {
  try {
    const [experts, names] = await Promise.all([IndustryExpert.find(VISIBLE).select("professionId state city languages").lean(), professionNames()]);
    const professions = {};
    for (const e of experts) if (e.professionId) professions[e.professionId] = (professions[e.professionId] || 0) + 1;
    res.json({
      success: true,
      data: {
        professions: Object.entries(professions).map(([id, count]) => ({ id, name: names[id] || id, count })).sort((a, b) => a.name.localeCompare(b.name)),
        ...locationsAndLanguages(experts),
      },
    });
  } catch (err) {
    fail(res, err, "Could not load filters.");
  }
};

/** GET /api/explore-experts/:expertId — profile, rating summary, the student's review and the first reviews */
exports.getExpertDetail = feedback.withPerson("Could not load this expert.", async (req, res, expert) => {
  const userId = uid(req);
  IndustryExpert.updateOne({ _id: expert._id }, { $inc: { profileViewsCount: 1 } }, { timestamps: false }).catch(() => {});
  const [names, career, extras] = await Promise.all([professionNames(), lockedCareer(userId), feedback.profileExtras(expert, userId)]);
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
      ...extras,
    },
  });
});

exports.getReviews = feedback.getReviews;
exports.saveReview = feedback.saveReview;
exports.deleteReview = feedback.deleteReview;
exports.getPosts = feedback.getPosts;
exports.reactToPost = feedback.reactToPost;
