// controllers/expertDashboardController.js — the logged-in industry expert's own workspace
// (overview, profile, photo, community posts, ratings & reviews). Shared parts: utils/professionalDashboard.js.
// Sessions: controllers/bookingController.js.
const IndustryExpert = require("../models/IndustryExpert");
const ExpertPost = require("../models/ExpertPost");
const { cleanList } = require("../utils/expertProfileFields");
const { professionalCounts } = require("../utils/bookingService");
const { fail, commonProfileUpdate, makeProfessionalDashboard } = require("../utils/professionalDashboard");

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

/** Profession is set by the super admin and cannot be edited here. */
function profileUpdate(body) {
  const set = commonProfileUpdate(body, [
    ["fullName", "Full name", { required: true, max: 100 }],
    ["headline", "Headline", { required: true, max: 120 }],
    ["bio", "Bio", { required: true, max: 1000 }],
    ["jobTitle", "Job title", { required: true, max: 100 }],
    ["company", "Company", { required: true, max: 100 }],
    ["primaryExpertise", "Primary expertise", { required: true, max: 100 }],
    ["city", "City", { required: true, max: 60 }],
    ["education", "Education", { max: 200 }],
  ]);
  if (body.skills !== undefined) set.skills = cleanList(body.skills, 15, 40);
  return set;
}

const dash = makeProfessionalDashboard({
  Model: IndustryExpert,
  PostModel: ExpertPost,
  ownerField: "expertId",
  kind: "expert",
  checklist: profileChecklist,
  profileUpdate,
  label: "Expert",
});

/** GET /api/experts/dashboard/overview */
exports.getExpertDashboardOverview = async (req, res) => {
  try {
    const expert = await dash.mine(req, res);
    if (!expert) return;
    const overview = await dash.overview(expert, professionalCounts);
    res.json({ success: true, data: { expert, overview } });
  } catch (err) {
    fail(res, err, "Unable to load dashboard overview.");
  }
};

exports.updateExpertProfileFull = dash.handlers.updateProfile;
exports.uploadExpertPhoto = dash.handlers.uploadPhoto;
exports.getExpertPosts = dash.handlers.listPosts;
exports.createExpertPost = dash.handlers.createPost;
exports.updateExpertPost = dash.handlers.updatePost;
exports.deleteExpertPost = dash.handlers.deletePost;
exports.getExpertReviews = dash.handlers.listReviews;
