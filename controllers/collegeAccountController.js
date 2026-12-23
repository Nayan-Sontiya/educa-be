// controllers/collegeAccountController.js — the logged-in college admin's own college (app workspace):
// profile with a completion checklist, courses from the fixed course list, fees, campus, placements,
// logo / cover / gallery photos, the admissions open/closed tag, its community posts and the reviews students wrote.
// Name, city, state and email are fixed after approval (support changes them).
const College = require("../models/College");
const CollegePost = require("../models/CollegePost");
const User = require("../models/User");
const { COURSES, COURSE_BY_ID, LEVEL_LABELS } = require("../utils/courses");
const { cleanList, cleanUrl } = require("../utils/expertProfileFields");
const { uid, InputError, fail, completionOf, deleteOldPhoto, uploadImage, makeOwnFeedHandlers } = require("../utils/professionalDashboard");

const COLLEGE_TYPES = College.schema.path("collegeType").enumValues.filter(Boolean);
const ADMISSION_STATUSES = College.schema.path("admissionStatus").enumValues.filter(Boolean);
const MAX_COURSES = 40;
const MAX_GALLERY = 12;
const MAX_VIDEOS = 5;

const PHOTO_KINDS = {
  logo: { transformation: [{ width: 400, height: 400, crop: "pad", background: "white" }] },
  cover: { transformation: [{ width: 1280, height: 540, crop: "fill" }] },
  gallery: { transformation: [{ width: 1280, height: 960, crop: "limit" }] },
};

async function myCollege(req, res) {
  const user = await User.findById(uid(req)).select("collegeId").lean();
  const college = user?.collegeId ? await College.findById(user.collegeId) : null;
  if (!college) res.status(404).json({ success: false, message: "College profile not found." });
  return college;
}

/** What students see on the college page; each item counts equally. */
function checklist(c) {
  const courses = c.courses || [];
  return [
    { key: "logo", label: "Add your college logo", done: Boolean(c.logo) },
    { key: "cover", label: "Add a cover photo", done: Boolean(c.coverImage) },
    { key: "about", label: "Write about your college", done: Boolean(c.about) },
    { key: "courses", label: "Add the courses you offer", done: courses.length > 0 },
    { key: "fees", label: "Add fees for your courses", done: courses.some((x) => x.feePerYear) },
    { key: "placements", label: "Add placement details", done: Boolean(c.placements?.placementRatePercent != null || c.placements?.avgPackage || c.placements?.topRecruiters?.length) },
    { key: "gallery", label: "Add at least 3 campus photos", done: (c.media?.galleryPhotos || []).length >= 3 },
    { key: "website", label: "Add your website", done: Boolean(c.website) },
  ];
}

/** The college as its admin sees it (no admin-only review notes). */
function shape(c) {
  const o = c.toObject ? c.toObject() : c;
  delete o.reviewNote;
  delete o.createdBy;
  delete o.isDemo;
  delete o.__v;
  return o;
}

async function respond(res, college, message) {
  const c = completionOf(checklist(college));
  const [postStats] = await CollegePost.aggregate([{ $match: { collegeId: college._id } }, { $group: { _id: null, posts: { $sum: 1 }, likes: { $sum: "$likesCount" } } }]);
  if (college.profileCompletionPercent !== c.percent) {
    await College.updateOne({ _id: college._id }, { $set: { profileCompletionPercent: c.percent } }, { timestamps: false });
    college.profileCompletionPercent = c.percent;
  }
  res.json({
    success: true,
    message,
    data: {
      college: shape(college),
      overview: {
        profileCompletionPercent: c.percent,
        missingProfileItems: c.missing,
        ratingAverage: college.ratingAverage || 0,
        ratingCount: college.ratingCount || 0,
        totalPosts: postStats?.posts || 0,
        totalLikes: postStats?.likes || 0,
      },
      options: {
        collegeTypes: COLLEGE_TYPES,
        admissionStatuses: ADMISSION_STATUSES,
        postCategories: CollegePost.schema.path("category").enumValues,
        courses: COURSES.map(({ id, name, level, group }) => ({ id, name, level, levelLabel: LEVEL_LABELS[level], group })),
        limits: { courses: MAX_COURSES, gallery: MAX_GALLERY, videos: MAX_VIDEOS },
      },
    },
  });
}

const text = (v, label, max) => {
  const s = String(v ?? "").trim();
  if (s.length > max) throw new InputError(`Keep ${label} under ${max} characters.`);
  return s;
};

function courseInput(raw, i) {
  const id = String(raw?.courseId || "").trim();
  const course = COURSE_BY_ID[id];
  if (!course) throw new InputError(`Course ${i + 1}: choose a course from the list.`);
  let seats = null;
  if (raw.intakeCapacity !== undefined && raw.intakeCapacity !== null && String(raw.intakeCapacity).trim() !== "") {
    seats = Number(raw.intakeCapacity);
    if (!Number.isInteger(seats) || seats < 1 || seats > 5000) throw new InputError(`${course.name}: seats must be a whole number from 1 to 5,000.`);
  }
  return {
    courseId: id,
    name: course.name,
    department: text(raw.department, `${course.name} department`, 100),
    duration: text(raw.duration, `${course.name} duration`, 30),
    eligibility: text(raw.eligibility, `${course.name} eligibility`, 300),
    admissionProcess: text(raw.admissionProcess, `${course.name} admission process`, 300),
    intakeCapacity: seats,
    feePerYear: text(raw.feePerYear, `${course.name} fee`, 40),
  };
}

/** Validated $set for the fields present in the body. */
function profileUpdate(body) {
  const set = {};
  const t = (key, label, max) => {
    if (body[key] !== undefined) set[key] = text(body[key], label, max);
  };
  t("about", "about", 2000);
  t("vision", "vision", 500);
  t("mission", "mission", 500);
  t("accreditation", "accreditation", 150);
  t("address", "address", 300);

  if (body.website !== undefined) {
    const url = cleanUrl(body.website);
    if (url === null) throw new InputError("Website is not a valid web address.");
    set.website = url;
  }
  if (body.yearEstablished !== undefined) {
    const y = String(body.yearEstablished ?? "").trim();
    const year = Number(y);
    if (y && (!/^\d{4}$/.test(y) || year < 1800 || year > new Date().getFullYear())) throw new InputError("Year established must be a year like 1998.");
    set.yearEstablished = y;
  }
  if (body.admissionStatus !== undefined) {
    const status = body.admissionStatus || null;
    if (status && !ADMISSION_STATUSES.includes(status)) throw new InputError("Admissions must be open or closed.");
    set.admissionStatus = status;
  }
  t("admissionNote", "the admissions note", 200);
  if (body.collegeType !== undefined) {
    const type = body.collegeType || null;
    if (type && !COLLEGE_TYPES.includes(type)) throw new InputError("Choose the type of college from the list.");
    set.collegeType = type;
  }
  if (body.phone !== undefined) {
    const digits = String(body.phone || "").replace(/\D/g, "").replace(/^(91|0)(?=\d{10}$)/, "");
    if (!/^[6-9]\d{9}$/.test(digits)) throw new InputError("Enter a valid 10-digit mobile number.");
    set.phone = digits;
  }
  if (body.representative !== undefined) {
    const name = text(body.representative?.name, "the representative's name", 100);
    const designation = text(body.representative?.designation, "the designation", 100);
    if (!name || !designation) throw new InputError("Add the representative's name and designation.");
    set.representative = { name, designation };
  }
  if (body.courses !== undefined) {
    if (!Array.isArray(body.courses)) throw new InputError("Courses must be a list.");
    if (body.courses.length > MAX_COURSES) throw new InputError(`Add up to ${MAX_COURSES} courses.`);
    const courses = body.courses.map(courseInput);
    const ids = courses.map((c) => c.courseId);
    const dup = ids.find((id, i) => ids.indexOf(id) !== i);
    if (dup) throw new InputError(`${COURSE_BY_ID[dup].name} is added twice.`);
    set.courses = courses;
  }
  if (body.feeDetails !== undefined) {
    const f = body.feeDetails || {};
    set.feeDetails = {
      hostelFeePerYear: text(f.hostelFeePerYear, "the hostel fee", 40),
      scholarshipInfo: text(f.scholarshipInfo, "scholarship details", 500),
      otherCharges: text(f.otherCharges, "other charges", 300),
    };
  }
  if (body.campusInfo !== undefined) {
    const c = body.campusInfo || {};
    for (const k of ["libraryInfo", "labsInfo", "hostelInfo", "sportsFacilities"]) set[`campusInfo.${k}`] = text(c[k], "campus details", 500);
    set["campusInfo.facilities"] = cleanList(c.facilities, 20, 40);
  }
  if (body.placements !== undefined) {
    const p = body.placements || {};
    let rate = null;
    if (p.placementRatePercent !== undefined && p.placementRatePercent !== null && String(p.placementRatePercent).trim() !== "") {
      rate = Number(p.placementRatePercent);
      if (!Number.isFinite(rate) || rate < 0 || rate > 100) throw new InputError("Placement rate must be a number from 0 to 100.");
    }
    set.placements = {
      placementRatePercent: rate,
      topRecruiters: cleanList(p.topRecruiters, 25, 60),
      avgPackage: text(p.avgPackage, "the average package", 40),
      highestPackage: text(p.highestPackage, "the highest package", 40),
      internshipDetails: text(p.internshipDetails, "internship details", 500),
    };
  }
  if (body.videoUrls !== undefined) {
    const urls = (Array.isArray(body.videoUrls) ? body.videoUrls : []).map((v) => String(v || "").trim()).filter(Boolean);
    if (urls.length > MAX_VIDEOS) throw new InputError(`Add up to ${MAX_VIDEOS} videos.`);
    set["media.videoUrls"] = urls.map((v) => {
      const url = cleanUrl(v);
      if (!url) throw new InputError(`“${v}” is not a valid video link.`);
      return url;
    });
  }
  return set;
}

/** GET /api/colleges/me */
exports.getMyCollege = async (req, res) => {
  try {
    const college = await myCollege(req, res);
    if (!college) return;
    await respond(res, college);
  } catch (err) {
    fail(res, err, "Could not load your college.");
  }
};

/** PUT /api/colleges/me/profile */
exports.updateMyCollege = async (req, res) => {
  try {
    const college = await myCollege(req, res);
    if (!college) return;
    const set = profileUpdate(req.body || {});
    const updated = await College.findByIdAndUpdate(college._id, { $set: set }, { new: true, runValidators: true });
    if (set.representative) await User.updateOne({ _id: uid(req) }, { $set: { name: set.representative.name } });
    if (set.phone) await User.updateOne({ _id: uid(req) }, { $set: { phone: set.phone } });
    await respond(res, updated, "College profile saved.");
  } catch (err) {
    fail(res, err, "Could not save your college profile.");
  }
};

/** POST /api/colleges/me/photo { kind: logo | cover | gallery, imageBase64 } */
exports.uploadMyCollegePhoto = async (req, res) => {
  try {
    const college = await myCollege(req, res);
    if (!college) return;
    const kind = String(req.body?.kind || "");
    if (!PHOTO_KINDS[kind]) throw new InputError("Choose logo, cover or gallery.");
    if (kind === "gallery" && (college.media?.galleryPhotos || []).length >= MAX_GALLERY) {
      throw new InputError(`You can add up to ${MAX_GALLERY} gallery photos. Remove one first.`);
    }
    const url = await uploadImage(req.body?.imageBase64, { folder: "educa/college-photos", transformation: PHOTO_KINDS[kind].transformation });
    let old = null;
    if (kind === "logo") [old, college.logo] = [college.logo, url];
    else if (kind === "cover") [old, college.coverImage] = [college.coverImage, url];
    else {
      college.media = college.media || {};
      college.media.galleryPhotos = [...(college.media.galleryPhotos || []), url];
    }
    await college.save();
    deleteOldPhoto(old);
    await respond(res, college, "Photo added.");
  } catch (err) {
    fail(res, err, "Could not upload the photo.");
  }
};

/** POST /api/colleges/me/photo/remove { kind: logo | cover | gallery, url (gallery only) } */
exports.removeMyCollegePhoto = async (req, res) => {
  try {
    const college = await myCollege(req, res);
    if (!college) return;
    const kind = String(req.body?.kind || "");
    let old = null;
    if (kind === "logo") [old, college.logo] = [college.logo, ""];
    else if (kind === "cover") [old, college.coverImage] = [college.coverImage, ""];
    else if (kind === "gallery") {
      const list = college.media?.galleryPhotos || [];
      const url = String(req.body?.url || "");
      if (!list.includes(url)) return res.status(404).json({ success: false, message: "Photo not found." });
      college.media.galleryPhotos = list.filter((u) => u !== url);
      old = url;
    } else throw new InputError("Choose logo, cover or gallery.");
    await college.save();
    deleteOldPhoto(old);
    await respond(res, college, "Photo removed.");
  } catch (err) {
    fail(res, err, "Could not remove the photo.");
  }
};

/* Own community posts (GET/POST /me/posts, PUT/DELETE /me/posts/:id) and reviews (GET /me/reviews?page=). */
const feed = makeOwnFeedHandlers({ mine: myCollege, PostModel: CollegePost, ownerField: "collegeId", kind: "college" });
exports.listMyPosts = feed.listPosts;
exports.createMyPost = feed.createPost;
exports.updateMyPost = feed.updatePost;
exports.deleteMyPost = feed.deletePost;
exports.listMyReviews = feed.listReviews;
