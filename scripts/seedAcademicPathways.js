// scripts/seedAcademicPathways.js
const path = require("path");
require("dotenv").config({ path: path.join(__dirname, "..", ".env"), override: true });
const mongoose = require("mongoose");
const connectDB = require("../config/db");
const AcademicPathwayCatalog = require("../models/AcademicPathwayCatalog");

const SAMPLE_PATHWAY_CATALOGS = [
  {
    careerId: "software_engineer",
    careerTitle: "Software Engineer",
    recommendedStreams: [
      {
        streamName: "Science (PCM)",
        isPrimary: true,
        reason: "Mandatory foundation in Physics, Chemistry, and Mathematics required for Tier-1 engineering admissions and algorithms.",
      },
      {
        streamName: "Computer Vocational / Diploma",
        isPrimary: false,
        reason: "Alternative application-oriented route allowing polytechnic diploma after Class 10 followed by lateral entry into B.Tech CSE.",
      },
    ],
    pathways: [
      {
        pathwayId: "path_se_1",
        title: "Pathway 1: Regular School + JEE Preparation + Tier 1/2 B.Tech",
        overview: "Follow traditional Class 11-12 Science (PCM) board curriculum alongside targeted entrance coaching for JEE Main & Advanced.",
        advantages: [
          "Direct access to top IITs, NITs, and IIITs",
          "Comprehensive mathematical rigor",
          "Highest campus placement salary packages",
        ],
        challenges: [
          "High competition and academic stress",
          "Requires 25-30 hrs weekly dedicated problem solving",
        ],
        timeCommitment: "4 Years B.Tech (Post Class 12)",
        costRange: "₹2,00,000 - ₹10,00,000 Total Degree Cost",
        idealStudentProfile: "Students strong in logical reasoning, math, and analytical problem solving",
        suitableLearningStyle: "Structured academic study with intensive problem-solving drills",
        difficulty: "High",
      },
      {
        pathwayId: "path_se_2",
        title: "Pathway 2: Integrated Coaching School + JEE",
        overview: "Enroll in an integrated school where coaching classes are embedded within regular school hours to maximize study focus.",
        advantages: [
          "Optimized time management without dual commute",
          "Single focused curriculum alignment",
        ],
        challenges: [
          "Limited extracurricular school experience",
          "Higher tuition fee structure",
        ],
        timeCommitment: "4 Years B.Tech (Post Class 12)",
        costRange: "₹4,00,000 - ₹14,00,000 Total Cost",
        idealStudentProfile: "Hyper-focused competitive exam aspirants",
        suitableLearningStyle: "Intensive exam-centric coaching environment",
        difficulty: "Challenging",
      },
      {
        pathwayId: "path_se_3",
        title: "Pathway 3: Regular School + Skill Dev + Private University Entrance",
        overview: "Focus on board exams while independently building coding skills (Python/Web Dev) and preparing for CUET / private university entrances (BITSAT, VITEEE, SRMJEEE).",
        advantages: [
          "Balanced lifestyle with rich school activities",
          "Early practical portfolio building",
          "Multiple university options",
        ],
        challenges: [
          "Requires self-discipline for coding practice",
        ],
        timeCommitment: "4 Years B.Tech or 3 Years BCA",
        costRange: "₹6,00,000 - ₹18,00,000 Total Cost",
        idealStudentProfile: "Creative builders who enjoy hands-on project creation",
        suitableLearningStyle: "Self-paced practical learning + project portfolios",
        difficulty: "Moderate",
      },
      {
        pathwayId: "path_se_4",
        title: "Pathway 4: Diploma after Class 10 → Lateral Entry B.Tech",
        overview: "Complete 3-year Polytechnic Diploma in Computer Science after Class 10, then enter 2nd year B.Tech via Lateral Entry (LEET).",
        advantages: [
          "Early practical technical exposure",
          "No 12th board pressure",
          "Earns recognized diploma credential early",
        ],
        challenges: [
          "Limited seats in top-tier government institutes via lateral entry",
        ],
        timeCommitment: "3 Yrs Diploma + 3 Yrs B.Tech",
        costRange: "₹1,50,000 - ₹5,00,000 Total Cost",
        idealStudentProfile: "Hands-on learners who prefer vocational technical skills early",
        suitableLearningStyle: "Practical workshop & lab-based learning",
        difficulty: "Moderate",
      },
    ],
    entranceExams: [
      {
        examId: "jee_main",
        examName: "JEE Main",
        purpose: "National engineering entrance for NITs, IIITs, CFTIs, and qualifying for JEE Advanced.",
        eligibility: "Class 12 Passed/Appearing with Physics, Chemistry, Maths",
        prepStage: "Class 11 & 12",
      },
      {
        examId: "jee_adv",
        examName: "JEE Advanced",
        purpose: "Exclusive entrance exam for admission into the Indian Institutes of Technology (IITs).",
        eligibility: "Top 2,50,000 rank holders in JEE Main",
        prepStage: "Class 11 & 12",
      },
      {
        examId: "cuet_ug",
        examName: "CUET UG",
        purpose: "Common entrance test for Central Universities (B.Sc Computer Science / BCA).",
        eligibility: "Class 12 Passed/Appearing in any stream with Maths/CS",
        prepStage: "Class 12",
      },
      {
        examId: "leet",
        examName: "Lateral Entry Entrance Test (LEET)",
        purpose: "Direct entry into 2nd year B.Tech programs for diploma holders.",
        eligibility: "3-Year Polytechnic Diploma",
        prepStage: "Diploma Final Year",
      },
    ],
    timeline: [
      {
        stage: "Class 10",
        title: "Board Examination & Stream Selection",
        description: "Focus on strong Mathematics and Science fundamentals. Choose Science (PCM) or Polytechnic Diploma.",
      },
      {
        stage: "Class 11",
        title: "Foundation & Entrance Prep",
        description: "Master Physics, Chemistry, and Advanced Mathematics. Start coding basics (Python/C++).",
      },
      {
        stage: "Class 12",
        title: "Board Revision & Mock Tests",
        description: "Balance Board exam preparation with full-length JEE Main / University mock tests.",
      },
      {
        stage: "Post Class 12",
        title: "College Counseling & Skill Development",
        description: "Participate in JoSAA/CSAB counseling, select CSE specialization, and build GitHub portfolio.",
      },
    ],
  },
];

async function seed() {
  await connectDB();
  console.log("Seeding academic pathway catalog...");

  for (const item of SAMPLE_PATHWAY_CATALOGS) {
    await AcademicPathwayCatalog.findOneAndUpdate(
      { careerId: item.careerId },
      item,
      { upsert: true, new: true }
    );
    console.log(`Seeded academic pathways for: ${item.careerId}`);
  }

  console.log("Done seeding academic pathway catalog!");
  process.exit(0);
}

seed().catch((err) => {
  console.error("Seeding error:", err);
  process.exit(1);
});
