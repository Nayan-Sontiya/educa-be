// scripts/seedDiscoveryActivities.js
const path = require("path");
require("dotenv").config({ path: path.join(__dirname, "..", ".env"), override: true });
const mongoose = require("mongoose");
const connectDB = require("../config/db");
const DiscoveryActivity = require("../models/DiscoveryActivity");

const SAMPLE_ACTIVITIES = [
  // 1. Technology
  {
    activityId: "act_tech_1",
    category: "technology",
    title: "Scratch Programming & Algorithm Logic",
    description: "Test your sequential logic skills by arranging command blocks in proper order.",
    estimatedMinutes: 10,
    difficulty: "beginner",
    learningObjective: "Understand conditional branching and algorithmic sequences.",
    questions: [
      {
        questionIndex: 0,
        questionText: "What is the primary function of a loop in programming?",
        options: [
          "To repeat a set of instructions until a condition is met",
          "To format visual colors on screen",
          "To turn off the computer automatically",
          "To change the internet connection speed",
        ],
        correctAnswerIndex: 0,
        explanation: "Loops repeat actions efficiently without writing duplicate code.",
      },
      {
        questionIndex: 1,
        questionText: "If x = 5 and y = 10, what will (x * 2) == y evaluate to?",
        options: ["false", "true", "undefined", "15"],
        correctAnswerIndex: 1,
        explanation: "5 * 2 equals 10, which matches y = 10.",
      },
    ],
  },
  {
    activityId: "act_tech_2",
    category: "technology",
    title: "Artificial Intelligence Concepts",
    description: "Explore how machine learning models learn from patterns in big data.",
    estimatedMinutes: 12,
    difficulty: "intermediate",
    learningObjective: "Learn basic AI model training and data classification.",
    questions: [
      {
        questionIndex: 0,
        questionText: "What type of learning uses labeled examples to train AI algorithms?",
        options: ["Supervised Learning", "Unsupervised Learning", "Random Guessing", "Static Coding"],
        correctAnswerIndex: 0,
        explanation: "Supervised learning trains models using tagged input-output pairs.",
      },
    ],
  },

  // 2. Business & Entrepreneurship
  {
    activityId: "act_bus_1",
    category: "business",
    title: "Product Pricing & Profit Margin Challenge",
    description: "Analyze production costs and market demand to set an optimal product price.",
    estimatedMinutes: 10,
    difficulty: "beginner",
    learningObjective: "Master profit margins and competitive pricing strategies.",
    questions: [
      {
        questionIndex: 0,
        questionText: "If a product costs ₹100 to make and sells for ₹150, what is the profit margin percentage?",
        options: ["33.3%", "50%", "25%", "150%"],
        correctAnswerIndex: 0,
        explanation: "Profit (₹50) divided by Revenue (₹150) equals 33.3%.",
      },
    ],
  },
  {
    activityId: "act_bus_2",
    category: "business",
    title: "Startup Pitch & Value Proposition Scenario",
    description: "Evaluate customer pain points to create a compelling startup pitch.",
    estimatedMinutes: 15,
    difficulty: "intermediate",
    learningObjective: "Understand target markets and unique value propositions.",
    questions: [
      {
        questionIndex: 0,
        questionText: "What is a 'Unique Value Proposition' (UVP)?",
        options: [
          "A statement explaining how your product solves a problem distinctly better than competitors",
          "The legal contract signed by co-founders",
          "The tax identification number of a startup",
          "The discount price offered to first-time buyers",
        ],
        correctAnswerIndex: 0,
        explanation: "A UVP clearly articulates unique customer benefits.",
      },
    ],
  },

  // 3. Science
  {
    activityId: "act_sci_1",
    category: "science",
    title: "Scientific Method & Observation Analysis",
    description: "Formulate hypotheses and analyze experimental observations.",
    estimatedMinutes: 10,
    difficulty: "beginner",
    learningObjective: "Apply the scientific method to test real-world phenomena.",
    questions: [
      {
        questionIndex: 0,
        questionText: "What is the first step of the scientific method?",
        options: [
          "Making an observation and asking a question",
          "Writing the final conclusion report",
          "Publishing in a scientific journal",
          "Buying laboratory equipment",
        ],
        correctAnswerIndex: 0,
        explanation: "Scientific inquiry always starts with keen observation and questions.",
      },
    ],
  },

  // 4. Design & Creativity
  {
    activityId: "act_des_1",
    category: "design",
    title: "UI Design & Visual Hierarchy Basics",
    description: "Learn how color contrast, typography, and spacing guide user attention.",
    estimatedMinutes: 10,
    difficulty: "beginner",
    learningObjective: "Understand digital visual hierarchy and layout principles.",
    questions: [
      {
        questionIndex: 0,
        questionText: "Which visual element is most effective for drawing immediate user focus to a CTA button?",
        options: ["High contrast color", "Tiny font size", "Low opacity gray background", "Blurry borders"],
        correctAnswerIndex: 0,
        explanation: "High contrast makes call-to-action elements instantly noticeable.",
      },
    ],
  },

  // 5. Communication
  {
    activityId: "act_com_1",
    category: "communication",
    title: "Public Speaking & Storytelling Prompts",
    description: "Structure persuasive arguments using the Hook, Story, Offer framework.",
    estimatedMinutes: 12,
    difficulty: "beginner",
    learningObjective: "Build structured presentation and persuasive speaking skills.",
    questions: [
      {
        questionIndex: 0,
        questionText: "What is the primary purpose of a speech 'Hook'?",
        options: [
          "To grab audience attention within the first 10 seconds",
          "To summarize the entire bibliography",
          "To thank the technical audio team",
          "To announce the speech duration",
        ],
        correctAnswerIndex: 0,
        explanation: "The hook engages listeners right from the opening moment.",
      },
    ],
  },

  // 6. Mathematics & Logic
  {
    activityId: "act_math_1",
    category: "mathematics",
    title: "Pattern Recognition & Logic Puzzles",
    description: "Solve complex numerical sequences and deductive reasoning puzzles.",
    estimatedMinutes: 10,
    difficulty: "beginner",
    learningObjective: "Enhance deductive reasoning and mathematical pattern analysis.",
    questions: [
      {
        questionIndex: 0,
        questionText: "What is the next number in the sequence: 2, 4, 8, 16, 32, __?",
        options: ["64", "48", "36", "128"],
        correctAnswerIndex: 0,
        explanation: "Each number is multiplied by 2 (32 * 2 = 64).",
      },
    ],
  },

  // 7. Arts & Culture
  {
    activityId: "act_art_1",
    category: "arts",
    title: "Creative Writing & Narrative Worldbuilding",
    description: "Develop rich character arcs and immersive storytelling environments.",
    estimatedMinutes: 15,
    difficulty: "beginner",
    learningObjective: "Master narrative structure and descriptive prose.",
    questions: [
      {
        questionIndex: 0,
        questionText: "In narrative structure, what is the 'Climax' of a story?",
        options: [
          "The peak turning point of maximum tension and conflict",
          "The copyright page at the beginning",
          "The table of contents",
          "The author biography",
        ],
        correctAnswerIndex: 0,
        explanation: "The climax is the dramatic turning point of the plot.",
      },
    ],
  },

  // 8. Social Impact
  {
    activityId: "act_soc_1",
    category: "social_impact",
    title: "Community Problem Solving & Eco Challenge",
    description: "Brainstorm sustainable solutions for local waste management and clean energy.",
    estimatedMinutes: 15,
    difficulty: "beginner",
    learningObjective: "Develop social leadership and environmental problem-solving skills.",
    questions: [
      {
        questionIndex: 0,
        questionText: "What does the 'Circular Economy' model aim to minimize?",
        options: [
          "Resource waste and pollution by keeping products in use",
          "International trade agreements",
          "Employee team meetings",
          "Digital cloud storage space",
        ],
        correctAnswerIndex: 0,
        explanation: "Circular economies eliminate waste by design and reuse materials.",
      },
    ],
  },
];

async function seed() {
  await connectDB();
  console.log("Seeding discovery activities...");

  for (const act of SAMPLE_ACTIVITIES) {
    await DiscoveryActivity.findOneAndUpdate(
      { activityId: act.activityId },
      act,
      { upsert: true, new: true }
    );
    console.log(`Seeded activity: ${act.activityId} (${act.category})`);
  }

  console.log("Done seeding discovery activities!");
  process.exit(0);
}

seed().catch((err) => {
  console.error("Seeding error:", err);
  process.exit(1);
});
