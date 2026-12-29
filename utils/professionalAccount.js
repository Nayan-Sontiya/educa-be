// utils/professionalAccount.js — the account behind an industry expert's or counsellor's workspace:
// which models belong to each role, and removing everything when the account is deleted.
const User = require("../models/User");
const IndustryExpert = require("../models/IndustryExpert");
const Counsellor = require("../models/Counsellor");
const ExpertPost = require("../models/ExpertPost");
const CounsellorPost = require("../models/CounsellorPost");
const PostReaction = require("../models/PostReaction");
const ProfileReview = require("../models/ProfileReview");
const ProfessionalAvailability = require("../models/ProfessionalAvailability");
const GuidanceSessionBooking = require("../models/GuidanceSessionBooking");
const ProfessionalPayout = require("../models/ProfessionalPayout");
const { deleteOldPhoto } = require("./professionalDashboard");
const { removeUserFeedback } = require("./profileReviews");
const { removeMeetingsOf } = require("./meetService");

const ROLES = {
  industry_expert: { Profile: IndustryExpert, Post: ExpertPost, postField: "expertId", type: "expert", label: "Industry expert" },
  counsellor: { Profile: Counsellor, Post: CounsellorPost, postField: "counsellorId", type: "counsellor", label: "Counsellor" },
};
const PROFESSIONAL_ROLES = Object.keys(ROLES);

/** Bookings a deleted account still owes students: every request, and accepted sessions not yet started. */
const openBookings = (userId, now) => ({
  professionalUserId: userId,
  $or: [{ status: "Pending" }, { status: "Accepted", startAt: { $gt: now } }],
});

/** What deleting the account would remove, so the app can warn first. */
async function deletionImpact(user, profile, now = new Date()) {
  const cfg = ROLES[user.role];
  const [openSessions, posts, reviews] = await Promise.all([
    GuidanceSessionBooking.countDocuments(openBookings(user._id, now)),
    profile ? cfg.Post.countDocuments({ [cfg.postField]: profile._id }) : 0,
    profile ? ProfileReview.countDocuments({ targetType: cfg.type, targetId: profile._id }) : 0,
  ]);
  return { openSessions, posts, reviews };
}

/**
 * Delete an industry expert or counsellor: open requests and upcoming sessions are cancelled with a
 * reason the student can see (past sessions stay in the student's history as "Removed profile"),
 * then posts and their likes, reviews of them, the weekly schedule, the photo, the profile and the login.
 */
async function removeProfessional(user, now = new Date()) {
  const cfg = ROLES[user.role];
  if (!cfg) throw new Error(`Not a professional account: ${user.role}`);
  const profile = await cfg.Profile.findOne({ userId: user._id });
  const name = profile?.fullName || user.name || "This " + cfg.label.toLowerCase();

  await removeMeetingsOf(GuidanceSessionBooking, openBookings(user._id, now));
  const cancelled = await GuidanceSessionBooking.updateMany(openBookings(user._id, now), {
    $set: { status: "Cancelled", cancelledBy: "professional", cancelReason: `${name} closed their UtthanAI account.`, cancelledAt: now },
    $unset: { slotLock: 1 },
  });

  if (profile) {
    const postIds = (await cfg.Post.find({ [cfg.postField]: profile._id }).select("_id").lean()).map((p) => p._id);
    await Promise.all([
      PostReaction.deleteMany({ postType: cfg.type, postId: { $in: postIds } }),
      cfg.Post.deleteMany({ [cfg.postField]: profile._id }),
      ProfileReview.deleteMany({ targetType: cfg.type, targetId: profile._id }),
    ]);
    deleteOldPhoto(profile.profilePhoto);
    await cfg.Profile.deleteOne({ _id: profile._id });
  }
  await ProfessionalAvailability.deleteMany({ userId: user._id });
  // Our copy of the payout details (last 4 digits only). Razorpay keeps its own record as the law requires.
  await ProfessionalPayout.deleteMany({ userId: user._id });
  await removeUserFeedback(user._id).catch((err) => console.error("removeUserFeedback error:", err));
  await User.deleteOne({ _id: user._id });
  return { cancelledSessions: cancelled.modifiedCount };
}

module.exports = { ROLES, PROFESSIONAL_ROLES, deletionImpact, removeProfessional };
