// utils/accountDeletion.js — closing a student's, parent's or teacher's account.
// Students sign up themselves, so their account and career data go at once. Parents and teachers hold
// school records, so they only ask: the school admin (or the super admin) completes or declines the
// request, and the account is locked until then. Experts and counsellors: see utils/professionalAccount.js.
const crypto = require("crypto");
const User = require("../models/User");
const School = require("../models/School");
const AccountDeletionRequest = require("../models/AccountDeletionRequest");
const GuidanceSessionBooking = require("../models/GuidanceSessionBooking");
const { removeUserFeedback } = require("./profileReviews");
const { removeMeetingsOf } = require("./meetService");
const { resolveSchoolIdForUser } = require("./resolveSchoolId");

/** Everything a student keeps in the career app, by userId. */
const STUDENT_DATA = [
  "StudentAcademicProfile",
  "StudentCareerProfile",
  "StudentDashboardProfile",
  "StudentCareerJourney",
  "StudentInterestConfidence",
  "DiscoveryProgress",
];
const REQUEST_ROLES = ["parent", "teacher"];
const ROLE_LABEL = { parent: "parent", teacher: "teacher" };

const openStudentBookings = (userId, now) => ({
  studentId: userId,
  $or: [{ status: "Pending" }, { status: "Accepted", startAt: { $gt: now } }],
});

/** What deleting a student account takes away (shown before they confirm). */
async function studentImpact(user, now = new Date()) {
  const ProfileReview = require("../models/ProfileReview");
  const PostReaction = require("../models/PostReaction");
  const [openSessions, reviews, likes] = await Promise.all([
    GuidanceSessionBooking.countDocuments(openStudentBookings(user._id, now)),
    ProfileReview.countDocuments({ userId: user._id }),
    PostReaction.countDocuments({ userId: user._id }),
  ]);
  return { openSessions, reviews, likes };
}

/** Delete a student account and its career data; open sessions are cancelled with a reason. */
async function removeStudent(user, now = new Date()) {
  await removeMeetingsOf(GuidanceSessionBooking, openStudentBookings(user._id, now));
  const cancelled = await GuidanceSessionBooking.updateMany(openStudentBookings(user._id, now), {
    $set: { status: "Cancelled", cancelledBy: "student", cancelReason: "The student closed their UtthanAI account.", cancelledAt: now },
    $unset: { slotLock: 1 },
  });
  await Promise.all(STUDENT_DATA.map((name) => require(`../models/${name}`).deleteMany({ userId: user._id })));
  await removeUserFeedback(user._id).catch((err) => console.error("removeUserFeedback error:", err));
  await User.deleteOne({ _id: user._id });
  return { cancelledSessions: cancelled.modifiedCount };
}

/** The school that decides a parent's or teacher's request (null = super admin). */
async function schoolFor(user) {
  const id = await resolveSchoolIdForUser(user);
  if (!id) return null;
  return School.findById(id).select("name").lean();
}

/** Shown when a locked account tries to log in or call the API. */
function lockMessage(schoolName) {
  return `You asked to delete this account. ${schoolName || "UtthanAI"} is handling your request — contact ${schoolName ? "the school" : "UtthanAI support"} if you want to keep it.`;
}

async function lockedResponse(user) {
  const school = await schoolFor(user);
  return { message: lockMessage(school?.name), code: "ACCOUNT_DELETION_PENDING" };
}

/** A parent or teacher asks; the account is locked until the school decides. */
async function requestDeletion(user, reason = "") {
  if (!REQUEST_ROLES.includes(user.role)) throw new Error(`No deletion request for role ${user.role}`);
  const school = await schoolFor(user);
  const existing = await AccountDeletionRequest.findOne({ userId: user._id, status: "pending" });
  const request =
    existing ||
    (await AccountDeletionRequest.create({
      userId: user._id,
      role: user.role,
      name: user.name,
      contact: [user.email, user.phone, user.username].filter(Boolean).join(" · "),
      schoolId: school?._id || null,
      reason: String(reason || "").trim().slice(0, 500),
    }));
  await User.updateOne({ _id: user._id }, { $set: { deletionRequestedAt: new Date() } });
  return { request, school };
}

/**
 * Completed: wipe the login and personal details; school records (children, attendance, leaves,
 * messages) stay with the school and show a "Deleted parent / teacher" name.
 */
async function completeRequest(request, adminUserId) {
  const user = await User.findById(request.userId);
  if (user) {
    const label = `Deleted ${ROLE_LABEL[request.role]}`;
    user.set({
      name: label,
      password: crypto.randomBytes(24).toString("hex"),
      isBlocked: true,
      deletionRequestedAt: undefined,
      email: undefined,
      phone: undefined,
      phoneNormalized: undefined,
      gender: undefined,
      dateOfBirth: undefined,
      address: undefined,
      city: undefined,
      state: undefined,
      pendingContactChange: undefined,
      authOtp: undefined,
      pendingPasswordChange: undefined,
      // Parents must keep a username; make it one nobody can log in with.
      username: user.username ? `deleted_${user._id}` : undefined,
    });
    await user.save({ validateBeforeSave: false });
    if (request.role === "teacher") {
      await require("../models/Teacher").updateMany({ userId: user._id }, { $unset: { phone: 1 } });
    }
  }
  // The request keeps only the name and dates for the school's record; contact details go too.
  Object.assign(request, { status: "completed", decidedBy: adminUserId, decidedAt: new Date(), contact: "" });
  await request.save();
  return request;
}

/** Declined: the account works again; the reason is kept on the request. */
async function declineRequest(request, adminUserId, reason) {
  await User.updateOne({ _id: request.userId }, { $unset: { deletionRequestedAt: 1 } });
  Object.assign(request, { status: "declined", decidedBy: adminUserId, decidedAt: new Date(), declineReason: reason });
  await request.save();
  return request;
}

module.exports = {
  REQUEST_ROLES,
  studentImpact,
  removeStudent,
  schoolFor,
  lockMessage,
  lockedResponse,
  requestDeletion,
  completeRequest,
  declineRequest,
};
