// scripts/seedCareerJourneyMissions.js
const path = require("path");
require("dotenv").config({ path: path.join(__dirname, "..", ".env"), override: true });
const mongoose = require("mongoose");
const connectDB = require("../config/db");
const CareerJourneyMission = require("../models/CareerJourneyMission");

const SAMPLE_MISSIONS = [
  // Software Engineer Missions
  {
    careerId: "software_engineer",
    missionId: "se_mission_1",
    order: 1,
    stage: "Foundation",
    missionName: "Think Like a Programmer",
    objective: "Solve 3 algorithmic logic puzzles and analyze control flow decisions.",
    whyItMatters: "Algorithmic thinking is the core foundation for building efficient software systems.",
    estimatedMinutes: 30,
    difficulty: "Beginner",
    skillsDeveloped: ["Logic Sequencing", "Algorithmic Thinking", "Problem Decomposition"],
    rewardBadge: {
      badgeId: "badge_prog_foundations",
      name: "Programming Foundations Badge",
      icon: "head-lightbulb",
    },
    questions: [
      {
        questionIndex: 0,
        questionText: "Which statement best describes an 'Algorithm'?",
        options: [
          "A step-by-step sequence of instructions to solve a problem",
          "A hardware component inside a graphics card",
          "A brand name of a software company",
          "A type of computer screen display",
        ],
        correctAnswerIndex: 0,
        explanation: "Algorithms are precise step-by-step instructions for computing results.",
      },
    ],
    projectArtifact: {
      title: "Algorithmic Logic Flowchart",
      description: "Mapped out problem decomposition logic for automated decision trees.",
      projectType: "Small Project",
    },
  },

  {
    careerId: "software_engineer",
    missionId: "se_mission_2",
    order: 2,
    stage: "HTML & Web Basics",
    missionName: "Build Your First Webpage",
    objective: "Structure semantic HTML elements for a personal developer profile page.",
    whyItMatters: "HTML forms the structural backbone of every modern web application on the internet.",
    estimatedMinutes: 35,
    difficulty: "Beginner",
    skillsDeveloped: ["Semantic HTML5", "Web Page Structuring", "Content Layout"],
    rewardBadge: {
      badgeId: "badge_web_explorer",
      name: "Web Explorer Badge",
      icon: "earth",
    },
    questions: [
      {
        questionIndex: 0,
        questionText: "Which semantic HTML element should be used for the primary top-level page heading?",
        options: ["<h1>", "<p>", "<header>", "<div>"],
        correctAnswerIndex: 0,
        explanation: "<h1> defines the primary heading for document hierarchy and SEO.",
      },
    ],
    projectArtifact: {
      title: "Personal Developer Portfolio Page",
      description: "Semantic HTML5 webpage showcasing developer bio and social links.",
      projectType: "Portfolio Project",
    },
  },

  {
    careerId: "software_engineer",
    missionId: "se_mission_3",
    order: 3,
    stage: "CSS & Styling",
    missionName: "Style Your Web Application",
    objective: "Apply CSS Flexbox and modern color variables to enhance developer portfolio aesthetics.",
    whyItMatters: "Great software user interfaces rely on visual hierarchy, contrast, and responsive layout.",
    estimatedMinutes: 40,
    difficulty: "Developing",
    skillsDeveloped: ["CSS3", "Flexbox Layout", "Visual Aesthetics"],
    rewardBadge: {
      badgeId: "badge_ui_styler",
      name: "UI Styler Badge",
      icon: "palette",
    },
    questions: [
      {
        questionIndex: 0,
        questionText: "Which CSS Flexbox property aligns flex items along the primary main axis?",
        options: ["justify-content", "align-items", "flex-direction", "display-grid"],
        correctAnswerIndex: 0,
        explanation: "justify-content controls alignment along the main axis of a flex container.",
      },
    ],
    projectArtifact: {
      title: "Responsive Flexbox Developer Theme",
      description: "Sleek dark mode CSS styling with responsive breakpoints.",
      projectType: "Portfolio Project",
    },
  },
];

async function seed() {
  await connectDB();
  console.log("Seeding career journey missions...");

  for (const m of SAMPLE_MISSIONS) {
    await CareerJourneyMission.findOneAndUpdate(
      { missionId: m.missionId },
      m,
      { upsert: true, new: true }
    );
    console.log(`Seeded mission: ${m.missionId} (${m.missionName})`);
  }

  console.log("Done seeding career journey missions!");
  process.exit(0);
}

seed().catch((err) => {
  console.error("Seeding error:", err);
  process.exit(1);
});
