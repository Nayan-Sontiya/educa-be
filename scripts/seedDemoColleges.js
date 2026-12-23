// scripts/seedDemoColleges.js
// Adds sample colleges (made-up names, isDemo: true) so Explore Colleges has data before
// real colleges register. Photos are placeholder images from picsum.photos.
//   node scripts/seedDemoColleges.js              add missing sample colleges (existing ones kept)
//   node scripts/seedDemoColleges.js --overwrite  reset sample colleges to this data
//   node scripts/seedDemoColleges.js --remove     delete all sample colleges and their posts
const path = require("path");
require("dotenv").config({ path: path.join(__dirname, "..", ".env"), override: true });
const connectDB = require("../config/db");
const College = require("../models/College");
const CollegePost = require("../models/CollegePost");
const PostReaction = require("../models/PostReaction");
const ProfileReview = require("../models/ProfileReview");
const { COURSE_BY_ID } = require("../utils/courses");
const { COURSE_INFO, FEE_FACTOR, COLLEGES } = require("./data/demoColleges");

const OVERWRITE = process.argv.includes("--overwrite");
const REMOVE = process.argv.includes("--remove");

const slug = (name) => name.toLowerCase().replace(/&/g, "and").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const rupees = (n) => `₹${(Math.round(n / 1000) * 1000).toLocaleString("en-IN")} / year`;
const photo = (s, i) => `https://picsum.photos/seed/${s}-${i}/960/600`;

function buildCollege([name, city, state, type, year, accreditation, courseIds, rate, avg, highest, recruiters, facilities, status = "Verified"]) {
  const s = slug(name);
  const groups = [...new Set(courseIds.map((id) => COURSE_BY_ID[id].group))];
  const courses = courseIds.map((id, i) => {
    if (!COURSE_INFO[id]) throw new Error(`${name}: no details for course "${id}"`);
    const [fee, duration, eligibility, admission] = COURSE_INFO[id];
    return {
      courseId: id,
      name: COURSE_BY_ID[id].name,
      department: COURSE_BY_ID[id].group,
      duration,
      eligibility,
      admissionProcess: admission,
      intakeCapacity: [60, 120, 90, 180, 40][(i + year) % 5],
      feePerYear: rupees(fee * FEE_FACTOR[type]),
    };
  });
  return {
    name,
    officialEmail: `demo.${s}@utthan.test`,
    phone: `98${String(10000000 + ((year * 7919) % 89999999)).slice(0, 8)}`,
    city,
    state,
    representative: { name: "Admissions Office", designation: "Admissions Head" },
    verificationStatus: status,
    collegeType: type,
    isDemo: true,
    coverImage: photo(s, 0),
    about: `${name} is ${type === "Deemed University" ? "a deemed university" : `${type === "Autonomous" ? "an" : "a"} ${type.toLowerCase()} college`} in ${city}, ${state}, started in ${year}. It offers ${courses.length} courses in ${groups.join(", ")}.`,
    vision: "To help every student build skills, confidence and a career they care about.",
    mission: "Practical teaching, strong mentoring and real industry exposure from the first year.",
    yearEstablished: String(year),
    accreditation,
    website: "",
    address: `Main Campus Road, ${city}, ${state}`,
    courses,
    feeDetails: {
      hostelFeePerYear: rupees((type === "Government" ? 30000 : 90000) + (year % 5) * 5000),
      scholarshipInfo: "Merit scholarships for top scorers, and fee waivers under government schemes for eligible students.",
      otherCharges: "One-time admission fee and yearly exam fee.",
    },
    campusInfo: {
      facilities,
      libraryInfo: "Central library with books, journals and digital resources.",
      labsInfo: "Subject labs used for practicals and projects.",
      hostelInfo: facilities.includes("Hostel") ? "Separate hostels for boys and girls, with mess." : "",
      sportsFacilities: "Indoor games and an outdoor ground.",
      campusPhotos: [],
    },
    placements: {
      placementRatePercent: rate,
      topRecruiters: recruiters,
      avgPackage: avg,
      highestPackage: highest,
      internshipDetails: "Students are helped to find internships in the summer breaks.",
    },
    media: { galleryPhotos: [1, 2, 3, 4].map((i) => photo(s, i)), videoUrls: [], brochurePdfUrl: "" },
    profileCompletionPercent: 90,
  };
}

async function run() {
  const docs = COLLEGES.map(buildCollege);
  await connectDB();

  if (REMOVE) {
    const ids = await College.find({ isDemo: true }).distinct("_id");
    const postIds = await CollegePost.find({ collegeId: { $in: ids } }).distinct("_id");
    const posts = await CollegePost.deleteMany({ _id: { $in: postIds } });
    await PostReaction.deleteMany({ postType: "college", postId: { $in: postIds } });
    await ProfileReview.deleteMany({ targetType: "college", targetId: { $in: ids } });
    const r = await College.deleteMany({ _id: { $in: ids } });
    console.log(`Sample colleges removed: ${r.deletedCount} (and ${posts.deletedCount} posts).`);
    return;
  }

  let added = 0;
  let reset = 0;
  for (const d of docs) {
    const r = await College.updateOne({ officialEmail: d.officialEmail }, OVERWRITE ? { $set: d } : { $setOnInsert: d }, { upsert: true, runValidators: true });
    if (r.upsertedCount) added++;
    else if (OVERWRITE) reset++;
  }
  console.log(`Sample colleges: ${added} added, ${reset} reset, ${docs.length - added - reset} kept.`);
}

run()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error("Seeding sample colleges failed:", err.message);
    process.exit(1);
  });
