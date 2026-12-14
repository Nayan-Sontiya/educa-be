// controllers/student/streamsInfoController.js
// Streams Info (student): for the locked career — which stream fits, routes to reach it, exams,
// future options and what to do now — personalised by the student's class and stream.
const AcademicPathwayCatalog = require("../../models/AcademicPathwayCatalog");
const StudentAcademicProfile = require("../../models/StudentAcademicProfile");
const StudentCareerProfile = require("../../models/StudentCareerProfile");
const CareerCatalog = require("../../models/CareerCatalog");
const User = require("../../models/User");
const { STREAM_BY_ID, STUDENT_STREAMS, STUDENT_STREAM_IDS, studentStreamLabel, eligibleStreams, CLASS_LEVELS, CLASS_BY_ID } = require("../../utils/streams");

const MSG = {
  noLock: "Lock a career in Explore Careers to see your streams and path.",
  load: "Unable to load Streams Info. Please try again.",
};
const FIT_ORDER = { best: 0, possible: 1, difficult: 2 };

const uid = (req) => req.user._id || req.user.id;
const bad = (res, message, status = 400) => res.status(status).json({ success: false, message });

async function lockedCareer(userId) {
  const p = await StudentCareerProfile.findOne({ userId }).select("lockedCareerId").lean();
  return p?.lockedCareerId ? CareerCatalog.findOne({ careerId: p.lockedCareerId, isActive: true }).lean() : null;
}

/** Can this student take the route now? Students up to Class 10 can still choose any stream. */
function routeStatus(route, cls, stream) {
  if (!cls?.asksStream || !stream) return { status: "open", note: "" };
  const mine = eligibleStreams(stream);
  if (route.openTo.some((s) => mine.includes(s))) return { status: "open", note: "" };
  if (route.startsAfter === "class_10") return { status: "not_usual", note: "Usually started after Class 10." };
  return { status: "not_usual", note: `Usually needs ${route.openTo.map((s) => STREAM_BY_ID[s]?.label).filter(Boolean).join(" or ")}.` };
}

/** One clear answer for the student: which stream to take, or whether their stream can reach the career. */
function buildVerdict(career, path, cls, stream, routes) {
  if (!cls) return null;
  if (!cls.asksStream) {
    const best = path.streams.filter((s) => s.fit === "best").map((s) => STREAM_BY_ID[s.streamId].label);
    if (!best.length) return null;
    const title = best.length > 2 ? "Many streams can take you there" : `Best stream: ${best.join(" or ")}`;
    return { fit: "best", title, message: `You choose your stream after Class 10. For ${career.title}, ${best.length > 1 ? "good choices are" : "the best choice is"} ${best.join(", ")}.` };
  }
  if (!stream) return null;
  const mine = path.streams.filter((s) => eligibleStreams(stream).includes(s.streamId) && (stream !== "commerce_maths" || s.streamId === stream));
  const top = mine.sort((a, b) => FIT_ORDER[a.fit] - FIT_ORDER[b.fit])[0];
  if (!top) return null;
  const open = routes.filter((r) => r.status === "open").length;
  const ways = open === 1 ? "1 route is" : `${open} routes are`;
  const label = studentStreamLabel(stream);
  if (top.fit === "best") return { fit: "best", title: "You're in the right stream", message: `${label} is a great fit for ${career.title}. ${top.reason}` };
  if (open) {
    return {
      fit: top.fit,
      title: top.fit === "possible" ? "Yes, you can still get there" : "It's harder, but there is a way",
      message: `${top.reason} ${ways} open to you from ${label}.`,
    };
  }
  return { fit: "difficult", title: "The usual routes need another stream", message: `${top.reason} Talk to a teacher or counsellor about your options, or look at the related careers below.` };
}

function guideMessage(name, career, cls, myRoute) {
  const first = (name || "").split(" ")[0] || "there";
  if (!cls) return `Hi ${first}! Tell me your class and I'll show the path to ${career.title} that fits you.`;
  if (myRoute) return `${first}, your path is "${myRoute.title}". Follow the steps one at a time. You can change it anytime.`;
  return cls.asksStream
    ? `${first}, here is how you can reach ${career.title} from where you are now. Open a route and choose the one you like.`
    : `${first}, choosing the right stream makes ${career.title} easier to reach. Let's see what fits.`;
}

async function buildData(userId) {
  const options = { classLevels: CLASS_LEVELS.map(({ id, label, asksStream }) => ({ id, label, asksStream })), streams: STUDENT_STREAMS };
  const career = await lockedCareer(userId);
  if (!career) return { hasLockedCareer: false, message: MSG.noLock };

  const [path, profile, user] = await Promise.all([
    AcademicPathwayCatalog.findOne({ careerId: career.careerId }).lean(),
    StudentAcademicProfile.findOne({ userId }).lean(),
    User.findById(userId).select("name").lean(),
  ]);
  const base = { hasLockedCareer: true, career: { careerId: career.careerId, title: career.title } };
  if (!path || !path.streams?.length) return { ...base, hasContent: false, message: `The path for ${career.title} is being prepared. Please check back soon.` };

  const cls = CLASS_BY_ID[profile?.classLevel] || null;
  const stream = cls?.asksStream ? profile?.stream || null : null;
  const routes = path.routes
    .map((r) => ({ ...r, openToLabels: r.openTo.map((s) => STREAM_BY_ID[s]?.label).filter(Boolean), ...routeStatus(r, cls, stream) }))
    .sort((a, b) => (a.status === "open" ? 0 : 1) - (b.status === "open" ? 0 : 1) || Number(b.isPopular) - Number(a.isPopular));
  const myRouteId = (profile?.myRoutes || []).find((m) => m.careerId === career.careerId)?.routeId;
  const myRoute = routes.find((r) => r.routeId === myRouteId) || null;
  const mine = eligibleStreams(stream);
  const related = await CareerCatalog.find({ careerId: { $in: career.relatedCareerIds || [] }, isActive: true }).select("careerId title shortDescription").lean();
  const best = path.streams.filter((s) => s.fit === "best").map((s) => STREAM_BY_ID[s.streamId].label);

  return {
    ...base,
    hasContent: true,
    student: { classLevel: cls?.id || null, classLabel: cls?.label || "", stream, streamLabel: studentStreamLabel(stream), asksStream: !!cls?.asksStream },
    needsProfile: !cls || (cls.asksStream && !stream),
    options,
    bestStreamText: best.length > 2 ? "Many streams work" : best.join(" or "),
    verdict: buildVerdict(career, path, cls, stream, routes),
    guideMessage: guideMessage(user?.name, career, cls, myRoute),
    keySubjects: path.keySubjects,
    streams: path.streams
      .map((s) => ({ ...s, label: STREAM_BY_ID[s.streamId].label, subjects: STREAM_BY_ID[s.streamId].subjects, keepsOpen: STREAM_BY_ID[s.streamId].keepsOpen, isMine: mine.includes(s.streamId) && (stream !== "commerce_maths" || s.streamId === stream) }))
      .sort((a, b) => FIT_ORDER[a.fit] - FIT_ORDER[b.fit]),
    routes,
    myRouteId: myRoute?.routeId || null,
    myRouteTitle: myRoute?.title || null,
    exams: path.exams,
    future: { jobRoles: path.jobRoles, higherStudies: path.higherStudies, careerGrowth: career.careerGrowth || "", relatedCareers: related.map(({ careerId, title, shortDescription }) => ({ careerId, title, shortDescription })) },
    nextSteps: cls ? path.nextSteps?.[cls.phase] || [] : [],
  };
}

async function respond(res, userId, message) {
  res.json({ success: true, ...(message && { message }), data: await buildData(userId) });
}

/** GET /api/streams-info */
exports.getStreamsInfo = async (req, res) => {
  try {
    await respond(res, uid(req));
  } catch (err) {
    console.error("getStreamsInfo error:", err);
    bad(res, MSG.load, 500);
  }
};

/** PUT /api/streams-info/profile { classLevel, stream? } — stream is needed from Class 11 */
exports.saveAcademicProfile = async (req, res) => {
  try {
    const cls = CLASS_BY_ID[req.body?.classLevel];
    if (!cls) return bad(res, "Please choose your class.");
    const stream = cls.asksStream ? req.body?.stream : null;
    if (cls.asksStream && !STUDENT_STREAM_IDS.includes(stream)) return bad(res, "Please choose your stream.");

    const group = ["pcm", "pcb", "pcmb"].includes(stream) ? "Science" : stream?.startsWith("commerce") ? "Commerce" : stream === "arts" ? "Arts" : "Vocational";
    const legacy = cls.phase === "early" ? "Below Class 10" : cls.id === "class_10" ? "Class 10" : cls.id === "after_12" ? "College Student" : `${cls.label} ${group}`;
    const userId = uid(req);
    await StudentAcademicProfile.updateOne(
      { userId },
      { $set: { classLevel: cls.id, currentAcademicLevel: legacy, ...(stream && { stream }) }, ...(!stream && { $unset: { stream: "" } }) },
      { upsert: true, runValidators: true }
    );
    await respond(res, userId, "Saved.");
  } catch (err) {
    console.error("saveAcademicProfile error:", err);
    bad(res, "Could not save your class. Please try again.", 500);
  }
};

/** PUT /api/streams-info/my-route { routeId } — null clears it */
exports.saveMyRoute = async (req, res) => {
  try {
    const userId = uid(req);
    const career = await lockedCareer(userId);
    if (!career) return bad(res, MSG.noLock);
    const routeId = req.body?.routeId || null;
    if (routeId && !(await AcademicPathwayCatalog.exists({ careerId: career.careerId, "routes.routeId": String(routeId) }))) {
      return bad(res, "This route was not found.", 404);
    }
    let profile = await StudentAcademicProfile.findOne({ userId });
    if (!profile) profile = new StudentAcademicProfile({ userId });
    profile.myRoutes = profile.myRoutes.filter((m) => m.careerId !== career.careerId);
    if (routeId) profile.myRoutes.push({ careerId: career.careerId, routeId: String(routeId) });
    await profile.save();
    await respond(res, userId, routeId ? "This is now your path." : "Path removed.");
  } catch (err) {
    console.error("saveMyRoute error:", err);
    bad(res, "Could not save your path. Please try again.", 500);
  }
};
