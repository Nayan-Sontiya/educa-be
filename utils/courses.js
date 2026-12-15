// utils/courses.js — fixed list of courses. Colleges say which of these they offer, and each career
// route (Streams & Path) lists the courses that lead to it. That link is how Explore Colleges
// suggests colleges for a student's locked career.

/** [id, name, level, group] — level: diploma | ug | integrated | pg */
const RAW = [
  // Engineering and computing
  ["btech_cse", "B.Tech Computer Science", "ug", "Engineering"],
  ["btech_it", "B.Tech Information Technology", "ug", "Engineering"],
  ["btech_ai_ds", "B.Tech AI & Data Science", "ug", "Engineering"],
  ["btech_cyber", "B.Tech Cyber Security", "ug", "Engineering"],
  ["btech_ece", "B.Tech Electronics & Communication", "ug", "Engineering"],
  ["btech_mech", "B.Tech Mechanical Engineering", "ug", "Engineering"],
  ["btech_civil", "B.Tech Civil Engineering", "ug", "Engineering"],
  ["btech_env", "B.Tech Environmental Engineering", "ug", "Engineering"],
  ["btech_agri", "B.Tech Agricultural Engineering", "ug", "Engineering"],
  ["diploma_cs", "Diploma in Computer Engineering", "diploma", "Engineering"],
  ["mtech_cse", "M.Tech Computer Science", "pg", "Engineering"],
  ["bca", "BCA", "ug", "Computing"],
  ["mca", "MCA", "pg", "Computing"],
  ["bsc_cs", "B.Sc. Computer Science", "ug", "Computing"],
  ["bsc_data", "B.Sc. / BS Data Science", "ug", "Computing"],
  // Sciences
  ["bsc_physics", "B.Sc. Physics", "ug", "Science"],
  ["bsc_chem", "B.Sc. Chemistry", "ug", "Science"],
  ["bsc_maths", "B.Sc. Mathematics", "ug", "Science"],
  ["bsc_stats", "B.Sc. Statistics", "ug", "Science"],
  ["bsc_env", "B.Sc. Environmental Science", "ug", "Science"],
  ["bs_ms", "BS-MS (5-year integrated)", "integrated", "Science"],
  ["msc", "M.Sc.", "pg", "Science"],
  ["bsc_ag", "B.Sc. (Hons.) Agriculture", "ug", "Agriculture"],
  ["diploma_ag", "Diploma in Agriculture", "diploma", "Agriculture"],
  // Health
  ["mbbs", "MBBS", "ug", "Medical & Health"],
  ["bds", "BDS (Dental)", "ug", "Medical & Health"],
  ["bams", "BAMS (Ayurveda)", "ug", "Medical & Health"],
  ["bsc_nursing", "B.Sc. Nursing", "ug", "Medical & Health"],
  ["bpt", "BPT (Physiotherapy)", "ug", "Medical & Health"],
  // Business and commerce
  ["bba", "BBA", "ug", "Business & Commerce"],
  ["bcom", "B.Com", "ug", "Business & Commerce"],
  ["ipm", "IPM (5-year BBA + MBA)", "integrated", "Business & Commerce"],
  ["mba", "MBA", "pg", "Business & Commerce"],
  // Design and media
  ["bdes", "B.Des (Design)", "ug", "Design & Media"],
  ["bfa", "BFA (Applied Art)", "ug", "Design & Media"],
  ["diploma_design", "Diploma in Design / Animation", "diploma", "Design & Media"],
  ["bjmc", "BJMC / B.A. Journalism", "ug", "Design & Media"],
  ["pg_journalism", "PG Diploma in Journalism", "pg", "Design & Media"],
  ["diploma_media", "Diploma in Media / Photography", "diploma", "Design & Media"],
  // Arts, law, teaching, sports
  ["ba", "B.A. (Humanities)", "ug", "Arts & Humanities"],
  ["ba_eco", "B.A. / B.Sc. Economics", "ug", "Arts & Humanities"],
  ["ba_psych", "B.A. / B.Sc. Psychology", "ug", "Arts & Humanities"],
  ["ma", "M.A.", "pg", "Arts & Humanities"],
  ["ma_psych", "M.A. / M.Sc. Psychology", "pg", "Arts & Humanities"],
  ["ba_llb", "B.A. LL.B. (5-year)", "integrated", "Law"],
  ["llb", "LL.B. (3-year)", "ug", "Law"],
  ["itep", "Integrated B.Ed (ITEP)", "integrated", "Teaching"],
  ["bed", "B.Ed", "pg", "Teaching"],
  ["deled", "D.El.Ed", "diploma", "Teaching"],
  ["bsc_sports", "B.Sc. Sports Science", "ug", "Sports"],
  ["bped", "B.P.Ed (Physical Education)", "ug", "Sports"],
];

const LEVEL_LABELS = { diploma: "Diploma", ug: "Undergraduate", integrated: "Integrated", pg: "Postgraduate" };

const COURSES = RAW.map(([id, name, level, group]) => ({ id, name, level, group }));
const COURSE_IDS = COURSES.map((c) => c.id);
const COURSE_BY_ID = Object.fromEntries(COURSES.map((c) => [c.id, c]));
const courseName = (id) => COURSE_BY_ID[id]?.name || "";

module.exports = { COURSES, COURSE_IDS, COURSE_BY_ID, LEVEL_LABELS, courseName };
