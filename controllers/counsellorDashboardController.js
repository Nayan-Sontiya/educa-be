// controllers/counsellorDashboardController.js — the logged-in counsellor's own workspace
// (overview, profile, photo, community posts, ratings & reviews). Shared parts: utils/professionalDashboard.js.
// Sessions: controllers/bookingController.js.
const Counsellor = require("../models/Counsellor");
const CounsellorPost = require("../models/CounsellorPost");
const { professionalCounts } = require("../utils/bookingService");
const { COUNSELLOR_TYPES, COUNSELLOR_SPECIALISATIONS } = require("../utils/counsellorProfileFields");
const { fail, commonProfileUpdate, pickFromList, makeProfessionalDashboard } = require("../utils/professionalDashboard");

/** What students see on the profile; each item counts equally towards the completion percentage. */
function profileChecklist(c) {
  return [
    { key: "photo", label: "Add a profile photo", done: Boolean(c.profilePhoto) },
    { key: "headline", label: "Write a headline", done: Boolean(c.headline) },
    { key: "bio", label: "Write your bio", done: Boolean(c.bio) },
    { key: "specialisations", label: "Choose what you help with", done: (c.specialisations || []).length > 0 },
    { key: "languages", label: "Choose languages you speak", done: (c.languages || []).length > 0 },
    { key: "links", label: "Add your LinkedIn or website", done: Boolean(c.linkedInUrl || c.websiteUrl) },
  ];
}

function profileUpdate(body) {
  const set = commonProfileUpdate(body, [
    ["fullName", "Full name", { required: true, max: 100 }],
    ["headline", "Headline", { required: true, max: 120 }],
    ["bio", "Bio", { required: true, max: 1000 }],
    ["qualification", "Qualification", { required: true, max: 150 }],
    ["organisation", "Organisation", { max: 100 }],
    ["city", "City", { required: true, max: 60 }],
  ]);
  if (body.counsellorTypes !== undefined) {
    set.counsellorTypes = pickFromList(body.counsellorTypes, COUNSELLOR_TYPES, { label: "counsellor type", min: 1, max: 3 });
  }
  if (body.specialisations !== undefined) {
    set.specialisations = pickFromList(body.specialisations, COUNSELLOR_SPECIALISATIONS, { label: "specialisation", min: 1, max: 5 });
  }
  return set;
}

const dash = makeProfessionalDashboard({
  Model: Counsellor,
  PostModel: CounsellorPost,
  ownerField: "counsellorId",
  kind: "counsellor",
  checklist: profileChecklist,
  profileUpdate,
  label: "Counsellor",
});

/** GET /api/counsellors/dashboard/overview — also returns the lists the profile form picks from */
exports.getCounsellorDashboardOverview = async (req, res) => {
  try {
    const counsellor = await dash.mine(req, res);
    if (!counsellor) return;
    const overview = await dash.overview(counsellor, professionalCounts);
    res.json({
      success: true,
      data: { counsellor, overview, options: { counsellorTypes: COUNSELLOR_TYPES, specialisations: COUNSELLOR_SPECIALISATIONS } },
    });
  } catch (err) {
    fail(res, err, "Unable to load dashboard overview.");
  }
};

exports.updateCounsellorProfileFull = dash.handlers.updateProfile;
exports.uploadCounsellorPhoto = dash.handlers.uploadPhoto;
exports.getCounsellorPosts = dash.handlers.listPosts;
exports.createCounsellorPost = dash.handlers.createPost;
exports.updateCounsellorPost = dash.handlers.updatePost;
exports.deleteCounsellorPost = dash.handlers.deletePost;
exports.getCounsellorReviews = dash.handlers.listReviews;
