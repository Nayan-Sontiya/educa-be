// controllers/student/exploreCollegesController.js
// Explore Colleges (student): colleges suggested for the locked career, search across all colleges
// (name, location, course, admissions open), college details with ratings & reviews, and the college's posts with likes.
// Only colleges verified by the super admin are shown.
// The link between a career and a college is the course: career routes list courses
// (AcademicPathwayCatalog.routes.courseIds) and colleges list the courses they offer.
const College = require("../../models/College");
const CollegePost = require("../../models/CollegePost");
const AcademicPathwayCatalog = require("../../models/AcademicPathwayCatalog");
const StudentAcademicProfile = require("../../models/StudentAcademicProfile");
const StudentCareerProfile = require("../../models/StudentCareerProfile");
const CareerCatalog = require("../../models/CareerCatalog");
const { COURSES, COURSE_BY_ID, courseName } = require("../../utils/courses");
const { CLASS_BY_ID, eligibleStreams } = require("../../utils/streams");
const { makeProfileFeedback } = require("./profileFeedback");

const VISIBLE = { verificationStatus: "Verified" };
const PAGE_SIZE = 20;
const SUGGEST_LIMIT = 30;
const MSG = {
  noLock: "Lock a career in Explore Careers to see colleges suggested for it.",
  noCourses: "We haven't linked courses to this career yet. You can still search all colleges.",
};

const uid = (req) => req.user._id || req.user.id;
const str = (v) => (typeof v === "string" ? v.trim() : "");
const escapeRe = (v) => v.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const exact = (v) => new RegExp(`^${escapeRe(v)}$`, "i");
function fail(res, err, message) {
  console.error(message, err);
  return res.status(500).json({ success: false, message });
}

const feedback = makeProfileFeedback({
  kind: "college",
  Model: College,
  PostModel: CollegePost,
  ownerField: "collegeId",
  param: "collegeId",
  notFound: "College not found.",
  postFilter: { status: "published" },
  sessions: false,
});

/** Admissions tag: { status: "open" | "closed" | null, note } */
const admissionOf = (c) => ({ status: c.admissionStatus || null, note: c.admissionNote || "" });

/**
 * Courses that lead to the student's locked career, each with a rank (lower = more relevant):
 * 0 = their "My path" route, 1 = popular route open to them, 2 = other route open to them,
 * 3 = route that usually needs another stream.
 */
async function careerCourses(userId) {
  const lock = await StudentCareerProfile.findOne({ userId }).select("lockedCareerId").lean();
  if (!lock?.lockedCareerId) return null;
  const career = await CareerCatalog.findOne({ careerId: lock.lockedCareerId, isActive: true }).select("careerId title").lean();
  if (!career) return null;
  const [path, academic] = await Promise.all([
    AcademicPathwayCatalog.findOne({ careerId: career.careerId }).select("routes").lean(),
    StudentAcademicProfile.findOne({ userId }).select("classLevel stream myRoutes").lean(),
  ]);
  const myRouteId = academic?.myRoutes?.find((r) => r.careerId === career.careerId)?.routeId || null;
  const cls = CLASS_BY_ID[academic?.classLevel];
  const mine = cls?.asksStream ? eligibleStreams(academic?.stream) : [];

  const rank = new Map();
  let myRoute = null;
  for (const r of path?.routes || []) {
    let n;
    if (r.routeId === myRouteId) {
      n = 0;
      myRoute = { routeId: r.routeId, title: r.title };
    } else if (mine.length && !r.openTo.some((s) => mine.includes(s))) n = 3;
    else n = r.isPopular ? 1 : 2;
    for (const id of r.courseIds || []) if (!rank.has(id) || rank.get(id) > n) rank.set(id, n);
  }
  return { career, myRoute, rank };
}

/** Short card for lists. `rank` (optional) marks the courses that match the locked career. */
function card(c, rank) {
  const offered = (c.courses || []).filter((x) => x.courseId);
  const matched = rank ? offered.filter((x) => rank.has(x.courseId)).sort((a, b) => rank.get(a.courseId) - rank.get(b.courseId)) : [];
  const forMyPath = matched.filter((x) => rank.get(x.courseId) === 0);
  let reason = "";
  if (forMyPath.length) reason = `Your path: ${forMyPath.map((x) => courseName(x.courseId)).join(", ")}`;
  else if (matched.length) reason = `Offers ${matched.slice(0, 2).map((x) => courseName(x.courseId)).join(", ")}${matched.length > 2 ? ` +${matched.length - 2} more` : ""}`;
  return {
    _id: c._id,
    name: c.name,
    city: c.city,
    state: c.state,
    collegeType: c.collegeType || null,
    accreditation: c.accreditation || "",
    yearEstablished: c.yearEstablished || "",
    logo: c.logo || "",
    coverImage: c.coverImage || c.media?.galleryPhotos?.[0] || "",
    courseCount: (c.courses || []).length,
    placementRatePercent: c.placements?.placementRatePercent ?? null,
    avgPackage: c.placements?.avgPackage || "",
    admission: admissionOf(c),
    rating: { average: c.ratingAverage || 0, count: c.ratingCount || 0 },
    matchedCourses: matched.map((x) => ({ id: x.courseId, name: courseName(x.courseId), forMyPath: rank.get(x.courseId) === 0 })),
    bestRank: matched.length ? rank.get(matched[0].courseId) : 9,
    bestCount: matched.length ? matched.filter((x) => rank.get(x.courseId) === rank.get(matched[0].courseId)).length : 0,
    reason,
  };
}
const publicCard = ({ bestRank, bestCount, ...rest }) => rest;
const LIST_FIELDS =
  "name city state collegeType accreditation yearEstablished logo coverImage media.galleryPhotos courses.courseId placements.placementRatePercent placements.avgPackage admissionStatus admissionNote ratingAverage ratingCount";

/** GET /api/explore-colleges/suggested — colleges for the locked career, most relevant first */
exports.getSuggested = async (req, res) => {
  try {
    const info = await careerCourses(uid(req));
    if (!info) return res.json({ success: true, data: { hasLockedCareer: false, message: MSG.noLock, colleges: [], courses: [] } });
    const { career, myRoute, rank } = info;
    const courses = [...rank.entries()].sort((a, b) => a[1] - b[1]).map(([id, n]) => ({ id, name: courseName(id), forMyPath: n === 0 }));
    if (!rank.size) {
      return res.json({ success: true, data: { hasLockedCareer: true, career, myRoute, courses, colleges: [], total: 0, message: MSG.noCourses } });
    }
    const found = await College.find({ ...VISIBLE, "courses.courseId": { $in: [...rank.keys()] } }).select(LIST_FIELDS).lean();
    const cards = found
      .map((c) => card(c, rank))
      .sort((a, b) => a.bestRank - b.bestRank || b.bestCount - a.bestCount || b.matchedCourses.length - a.matchedCourses.length || (b.placementRatePercent || 0) - (a.placementRatePercent || 0) || a.name.localeCompare(b.name));
    res.json({
      success: true,
      data: {
        hasLockedCareer: true,
        career,
        myRoute,
        courses,
        total: cards.length,
        colleges: cards.slice(0, SUGGEST_LIMIT).map(publicCard),
        message: cards.length ? "" : `No colleges offering these courses have joined yet. Try searching all colleges.`,
      },
    });
  } catch (err) {
    fail(res, err, "Unable to load suggested colleges. Please try again.");
  }
};

/** GET /api/explore-colleges/search?q=&state=&city=&courseId=&admissionOpen=1&page= — all verified colleges */
exports.searchColleges = async (req, res) => {
  try {
    const q = str(req.query.q);
    const state = str(req.query.state);
    const city = str(req.query.city);
    const courseId = str(req.query.courseId);
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    if (courseId && !COURSE_BY_ID[courseId]) return res.status(400).json({ success: false, message: "Unknown course." });

    const query = { ...VISIBLE };
    if (q) {
      const re = new RegExp(escapeRe(q), "i");
      query.$or = [{ name: re }, { city: re }, { state: re }];
    }
    if (state) query.state = exact(state);
    if (city) query.city = exact(city);
    if (courseId) query["courses.courseId"] = courseId;
    if (req.query.admissionOpen === "1" || req.query.admissionOpen === "true") query.admissionStatus = "open";

    const [total, found, info] = await Promise.all([
      College.countDocuments(query),
      College.find(query).select(LIST_FIELDS).sort({ name: 1 }).skip((page - 1) * PAGE_SIZE).limit(PAGE_SIZE).lean(),
      careerCourses(uid(req)),
    ]);
    res.json({
      success: true,
      data: {
        colleges: found.map((c) => publicCard(card(c, info?.rank))),
        total,
        page,
        hasMore: page * PAGE_SIZE < total,
      },
    });
  } catch (err) {
    fail(res, err, "Could not search colleges. Please try again.");
  }
};

/** GET /api/explore-colleges/filters — states (with cities) and courses that verified colleges have */
exports.getFilters = async (req, res) => {
  try {
    const [places, courseCounts] = await Promise.all([
      College.aggregate([{ $match: VISIBLE }, { $group: { _id: { state: "$state", city: "$city" }, n: { $sum: 1 } } }]),
      College.aggregate([{ $match: VISIBLE }, { $unwind: "$courses" }, { $match: { "courses.courseId": { $ne: null } } }, { $group: { _id: "$courses.courseId", colleges: { $addToSet: "$_id" } } }]),
    ]);
    const byState = new Map();
    for (const { _id, n } of places) {
      const key = _id.state.trim();
      const s = byState.get(key) || { state: key, count: 0, cities: new Set() };
      s.count += n;
      s.cities.add(_id.city.trim());
      byState.set(key, s);
    }
    const counts = Object.fromEntries(courseCounts.map((x) => [x._id, x.colleges.length]));
    res.json({
      success: true,
      data: {
        states: [...byState.values()].sort((a, b) => a.state.localeCompare(b.state)).map((s) => ({ ...s, cities: [...s.cities].sort() })),
        courses: COURSES.filter((c) => counts[c.id]).map((c) => ({ id: c.id, name: c.name, group: c.group, count: counts[c.id] })),
      },
    });
  } catch (err) {
    fail(res, err, "Could not load filters.");
  }
};

/** GET /api/explore-colleges/:collegeId — full details of a verified college */
exports.getCollegeDetail = async (req, res) => {
  try {
    const { collegeId } = req.params;
    if (!/^[a-f0-9]{24}$/i.test(collegeId)) return res.status(404).json({ success: false, message: "College not found." });
    const c = await College.findOne({ _id: collegeId, ...VISIBLE }).lean();
    if (!c) return res.status(404).json({ success: false, message: "College not found." });
    const [info, extras] = await Promise.all([careerCourses(uid(req)), feedback.profileExtras(c, uid(req))]);
    const rank = info?.rank;
    const courses = (c.courses || [])
      .map((x) => ({
        courseId: x.courseId || null,
        name: x.courseId ? courseName(x.courseId) : x.name,
        level: x.courseId ? COURSE_BY_ID[x.courseId].level : null,
        department: x.department || "",
        duration: x.duration || "",
        eligibility: x.eligibility || "",
        admissionProcess: x.admissionProcess || "",
        seats: x.intakeCapacity ?? null,
        feePerYear: x.feePerYear || "",
        matchesCareer: !!(rank && x.courseId && rank.has(x.courseId)),
        forMyPath: !!(rank && x.courseId && rank.get(x.courseId) === 0),
      }))
      .sort((a, b) => Number(b.forMyPath) - Number(a.forMyPath) || Number(b.matchesCareer) - Number(a.matchesCareer));
    const photos = [...new Set([c.coverImage, ...(c.media?.galleryPhotos || []), ...(c.campusInfo?.campusPhotos || [])].filter(Boolean))];

    res.json({
      success: true,
      data: {
        college: {
          _id: c._id,
          name: c.name,
          city: c.city,
          state: c.state,
          address: c.address || "",
          admission: admissionOf(c),
          representative: c.representative?.name ? { name: c.representative.name, designation: c.representative.designation || "" } : null,
          collegeType: c.collegeType || null,
          accreditation: c.accreditation || "",
          yearEstablished: c.yearEstablished || "",
          website: c.website || "",
          phone: c.phone || "",
          email: c.officialEmail || "",
          logo: c.logo || "",
          photos,
          about: c.about || "",
          vision: c.vision || "",
          mission: c.mission || "",
          courses,
          fees: {
            hostelFeePerYear: c.feeDetails?.hostelFeePerYear || "",
            scholarshipInfo: c.feeDetails?.scholarshipInfo || "",
            otherCharges: c.feeDetails?.otherCharges || "",
          },
          campus: {
            facilities: c.campusInfo?.facilities || [],
            libraryInfo: c.campusInfo?.libraryInfo || "",
            labsInfo: c.campusInfo?.labsInfo || "",
            hostelInfo: c.campusInfo?.hostelInfo || "",
            sportsFacilities: c.campusInfo?.sportsFacilities || "",
          },
          placements: {
            placementRatePercent: c.placements?.placementRatePercent ?? null,
            avgPackage: c.placements?.avgPackage || "",
            highestPackage: c.placements?.highestPackage || "",
            topRecruiters: c.placements?.topRecruiters || [],
            internshipDetails: c.placements?.internshipDetails || "",
          },
          brochureUrl: c.media?.brochurePdfUrl || "",
          videoUrl: c.media?.videoUrls?.[0] || "",
        },
        career: info ? { careerId: info.career.careerId, title: info.career.title } : null,
        matchCount: courses.filter((x) => x.matchesCareer).length,
        ...extras,
      },
    });
  } catch (err) {
    fail(res, err, "Could not load college details.");
  }
};

/* Ratings & reviews and the college's posts (shared with experts and counsellors, see profileFeedback.js). */
exports.getReviews = feedback.getReviews;
exports.saveReview = feedback.saveReview;
exports.deleteReview = feedback.deleteReview;
exports.getPosts = feedback.getPosts;
exports.reactToPost = feedback.reactToPost;
