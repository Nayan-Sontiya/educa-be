// utils/streams.js — streams and class levels used by Streams Info (student) and the career path editor (admin).

/** Stream a student can be in, or that a career path can describe. */
const STREAMS = [
  { id: "pcm", label: "Science (PCM)", subjects: "Physics, Chemistry, Maths", keepsOpen: "Engineering, computing, architecture, pure sciences — and most commerce and arts degrees" },
  { id: "pcb", label: "Science (PCB)", subjects: "Physics, Chemistry, Biology", keepsOpen: "Medicine, allied health, life sciences, agriculture — and most arts degrees" },
  { id: "commerce_maths", label: "Commerce with Maths", subjects: "Accountancy, Business Studies, Economics, Maths", keepsOpen: "CA, economics, statistics, finance, management and many computing degrees" },
  { id: "commerce", label: "Commerce without Maths", subjects: "Accountancy, Business Studies, Economics", keepsOpen: "CA, B.Com, management, law, design and media" },
  { id: "arts", label: "Arts / Humanities", subjects: "History, Political Science, Psychology, Economics and more", keepsOpen: "Law, civil services, psychology, teaching, design and media" },
  { id: "diploma", label: "Diploma / Vocational", subjects: "Polytechnic or skill-based course after Class 10", keepsOpen: "Skilled jobs early, and engineering degrees through lateral entry" },
];
const STREAM_IDS = STREAMS.map((s) => s.id);
const STREAM_BY_ID = Object.fromEntries(STREAMS.map((s) => [s.id, s]));

/** What a student can pick as their own stream: the above plus PCMB (counts as both PCM and PCB). */
const STUDENT_STREAMS = [
  ...STREAMS.slice(0, 2).map(({ id, label }) => ({ id, label })),
  { id: "pcmb", label: "Science (PCMB)" },
  ...STREAMS.slice(2).map(({ id, label }) => ({ id, label })),
];
const STUDENT_STREAM_IDS = STUDENT_STREAMS.map((s) => s.id);
const studentStreamLabel = (id) => STUDENT_STREAMS.find((s) => s.id === id)?.label || "";

/** Streams whose eligibility a student has. */
function eligibleStreams(streamId) {
  if (streamId === "pcmb") return ["pcm", "pcb"];
  if (streamId === "commerce_maths") return ["commerce_maths", "commerce"];
  return streamId ? [streamId] : [];
}

/** phase decides which "What to do now" list is shown; asksStream = the student already has a stream. */
const CLASS_LEVELS = [
  { id: "class_8", label: "Class 8 or below", phase: "early", asksStream: false },
  { id: "class_9", label: "Class 9", phase: "early", asksStream: false },
  { id: "class_10", label: "Class 10", phase: "class_10", asksStream: false },
  { id: "class_11", label: "Class 11", phase: "senior", asksStream: true },
  { id: "class_12", label: "Class 12", phase: "senior", asksStream: true },
  { id: "after_12", label: "Completed Class 12", phase: "after_12", asksStream: true },
];
const CLASS_BY_ID = Object.fromEntries(CLASS_LEVELS.map((c) => [c.id, c]));
const PHASES = ["early", "class_10", "senior", "after_12"];

module.exports = { STREAMS, STREAM_IDS, STREAM_BY_ID, STUDENT_STREAMS, STUDENT_STREAM_IDS, studentStreamLabel, eligibleStreams, CLASS_LEVELS, CLASS_BY_ID, PHASES };
