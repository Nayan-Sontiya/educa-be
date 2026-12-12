// scripts/seedCareerCatalog.js
// Seeds starter career content: interests, professions and careers.
// By default only missing items are added, so super-admin edits are kept.
// `node scripts/seedCareerCatalog.js --overwrite` resets seeded items to the starter content.
const path = require("path");
require("dotenv").config({ path: path.join(__dirname, "..", ".env"), override: true });
const mongoose = require("mongoose");
const connectDB = require("../config/db");
const CareerCatalog = require("../models/CareerCatalog");
const CareerInterest = require("../models/CareerInterest");
const Profession = require("../models/Profession");
const IndustryExpert = require("../models/IndustryExpert");
const STARTER_INTERESTS = require("./data/careerInterests");
const { PROFESSIONS, CAREER_PROFESSIONS } = require("./data/professions");
const MORE_CAREERS = require("./data/careerCatalogMore");
const EXTRA_QUESTIONS = require("./data/careerQuestionsExtra");

// Interest tags for the original careers (CareerInterest ids, see scripts/data/careerInterests.js).
const INTEREST_TAGS = {
  software_engineer: ["technology"],
  ai_researcher: ["technology", "science"],
  data_scientist: ["technology", "science", "finance"],
  product_manager: ["business", "entrepreneurship", "technology"],
  business_analyst: ["business", "finance"],
  ux_designer: ["art_design", "technology"],
};

const SAMPLE_CAREERS = [
  {
    careerId: "software_engineer",
    title: "Software Engineer",
    category: "technology",
    shortDescription: "Design, develop, and maintain high-performance software applications and systems.",
    overview: "Software Engineers apply computer science principles to build web applications, mobile apps, operating systems, and cloud infrastructure.",
    dailyResponsibilities: [
      "Write clean, scalable, and efficient code",
      "Collaborate with product designers and system architects",
      "Debug and optimize software application performance",
      "Participate in code reviews and automated testing",
    ],
    requiredSkills: ["Data Structures & Algorithms", "Python / JavaScript / C++", "Git & System Architecture", "Problem Solving"],
    recommendedSubjects: ["Mathematics", "Computer Science / IP", "Physics"],
    streamRequirements: "Science (PCM)",
    degreeOptions: ["B.Tech Computer Science (CSE)", "BCA + MCA", "B.Sc Data Science & Computing"],
    careerGrowth: "Junior Developer → Senior Engineer → Tech Lead → Software Architect / CTO",
    futureDemand: "Exponential Growth (+25% annual hiring demand globally driven by AI & Cloud Automation)",
    workEnvironment: "Tech Innovation Hubs, Remote Flexible, Fast-paced Startup / Enterprise environments",
    industries: ["Technology & SaaS", "FinTech & Banking", "E-Commerce", "Artificial Intelligence"],
    relatedCareerIds: ["ai_researcher", "data_scientist", "cyber_security_specialist"],
    previewChallenge: {
      title: "Software System Design Mini Challenge",
      description: "Evaluate system scalability and database query efficiency for a high-traffic mobile app.",
      questions: [
        {
          questionIndex: 0,
          questionText: "What is the primary benefit of caching frequently accessed database data in RAM (e.g. Redis)?",
          options: [
            "Drastically reduces database query latency and server load",
            "Increases permanent disk storage capacity",
            "Encrypts user passwords automatically",
            "Prevents mobile app battery draining",
          ],
          correctAnswerIndex: 0,
          explanation: "In-memory caching serves data in milliseconds, reducing disk I/O.",
        },
      ],
    },
  },

  {
    careerId: "ai_researcher",
    title: "AI & Machine Learning Researcher",
    category: "technology",
    shortDescription: "Build state-of-the-art neural networks, deep learning models, and autonomous AI systems.",
    overview: "AI Researchers pioneer mathematical models that enable computers to understand natural language, process vision, and solve complex reasoning tasks.",
    dailyResponsibilities: [
      "Design neural network architectures (Transformers, CNNs, Diffusion)",
      "Train models on massive datasets using GPUs/TPUs",
      "Publish research papers and evaluate benchmarks",
    ],
    requiredSkills: ["Linear Algebra & Calculus", "PyTorch / TensorFlow", "Python & CUDA", "Model Evaluation"],
    recommendedSubjects: ["Mathematics", "Statistics", "Computer Science"],
    streamRequirements: "Science (PCM)",
    degreeOptions: ["B.Tech AI & Data Science", "B.Sc Mathematics & Computing", "Ph.D. Computer Science / Machine Learning"],
    careerGrowth: "Research Assistant → AI Scientist → Lead ML Researcher → Chief AI Officer",
    futureDemand: "Hyper-High Demand (+40% growth with Generative AI and Robotics expansion)",
    workEnvironment: "AI Research Labs (DeepMind, OpenAI, Microsoft), University R&D centers",
    industries: ["Artificial Intelligence", "Autonomous Vehicles", "Healthcare Tech", "Robotics"],
    relatedCareerIds: ["software_engineer", "data_scientist"],
    previewChallenge: {
      title: "Neural Network Optimization Challenge",
      description: "Analyze loss function convergence and learning rate tuning.",
      questions: [
        {
          questionIndex: 0,
          questionText: "What happens if the learning rate during neural network training is set too high?",
          options: [
            "The model parameters overshoot the optimal minimum and training diverges",
            "Training completes instantly with 100% accuracy",
            "The model runs out of hard drive space",
            "GPU hardware overheats and shuts down",
          ],
          correctAnswerIndex: 0,
          explanation: "Excessive learning rates cause unstable updates that miss optimal weights.",
        },
      ],
    },
  },

  {
    careerId: "data_scientist",
    title: "Data Scientist & Analytics Architect",
    category: "technology",
    shortDescription: "Transform big data into actionable strategic business intelligence and predictive insights.",
    overview: "Data Scientists analyze raw data using statistical models, machine learning, and visualization tools to solve complex commercial and scientific challenges.",
    dailyResponsibilities: [
      "Clean, transform, and explore structured/unstructured data",
      "Build predictive forecasting models and A/B test experiments",
      "Present executive insights via interactive visual dashboards",
    ],
    requiredSkills: ["Python & R", "SQL Database Querying", "Probability & Statistics", "Data Visualization (Tableau/PowerBI)"],
    recommendedSubjects: ["Mathematics", "Statistics", "Computer Science", "Economics"],
    streamRequirements: "Science (PCM) or Commerce with Maths",
    degreeOptions: ["B.Sc Statistics", "B.Tech Data Science", "B.S. Analytics"],
    careerGrowth: "Data Analyst → Senior Data Scientist → Lead Data Architect → VP of Analytics",
    futureDemand: "Very High Demand (+30% growth across enterprises)",
    workEnvironment: "Corporate HQs, Analytics Consultancies, Remote Data Hubs",
    industries: ["FinTech", "E-Commerce", "Healthcare", "Consulting"],
    relatedCareerIds: ["software_engineer", "ai_researcher", "business_analyst"],
    previewChallenge: {
      title: "Predictive Analytics Challenge",
      description: "Analyze customer churn patterns using correlation matrices.",
      questions: [
        {
          questionIndex: 0,
          questionText: "Which statistical metric measures the strength and direction of a linear relationship between two variables?",
          options: ["Correlation Coefficient (r)", "Standard Deviation", "Sample Median", "Variance Ratio"],
          correctAnswerIndex: 0,
          explanation: "Correlation coefficient ranges from -1 to +1 indicating relationship strength.",
        },
      ],
    },
  },

  {
    careerId: "product_manager",
    title: "Product Manager (Tech & Growth)",
    category: "business",
    shortDescription: "Lead cross-functional engineering, design, and marketing teams to launch successful products.",
    overview: "Product Managers act as the 'CEO of the Product', defining vision, strategy, user roadmaps, and business metrics for technology platforms.",
    dailyResponsibilities: [
      "Define product strategy, features, and user roadmaps",
      "Conduct user research and analyze competitive landscapes",
      "Prioritize sprint backlog with engineering and UI/UX teams",
    ],
    requiredSkills: ["Product Strategy & Roadmap", "User Empathy & UX", "Agile / Scrum", "Data-Driven Decision Making"],
    recommendedSubjects: ["Business Studies", "Mathematics", "Computer Science", "Economics"],
    streamRequirements: "Open to All Streams (Science/Commerce/Humanities)",
    degreeOptions: ["B.Tech + MBA", "BBA / BMS", "B.Sc Business Analytics"],
    careerGrowth: "Associate PM → Product Manager → VP of Product → Chief Product Officer (CPO)",
    futureDemand: "Strong Demand (+20% annual expansion in Tech & Startup ecosystems)",
    workEnvironment: "Product-led Tech Companies, Agile Startup War Rooms",
    industries: ["Consumer Internet", "SaaS & Cloud", "EdTech", "FinTech"],
    relatedCareerIds: ["business_analyst", "ux_designer"],
    previewChallenge: {
      title: "Product Roadmap Prioritization Scenario",
      description: "Evaluate user feedback vs engineering effort to prioritize Q3 features.",
      questions: [
        {
          questionIndex: 0,
          questionText: "When using the RICE prioritization framework, what does 'Reach' measure?",
          options: [
            "The number of users impacted by a feature over a specific time period",
            "The salary paid to software developers",
            "The geographical size of the office building",
            "The total number of competitor products",
          ],
          correctAnswerIndex: 0,
          explanation: "Reach estimates how many users will experience the product improvement.",
        },
      ],
    },
  },

  {
    careerId: "business_analyst",
    title: "Business Analyst & Strategy Consultant",
    category: "business",
    shortDescription: "Analyze business processes, financial models, and operational strategies to maximize growth.",
    overview: "Business Analysts bridge commercial objectives and technological solutions, identifying inefficiencies and leading organizational transformations.",
    dailyResponsibilities: [
      "Gather business requirements and create process flowcharts",
      "Perform cost-benefit analysis and financial modeling",
      "Present strategic recommendations to C-suite executives",
    ],
    requiredSkills: ["Business Process Modeling", "Excel & Financial Analysis", "SQL", "Stakeholder Communication"],
    recommendedSubjects: ["Economics", "Accountancy", "Business Studies", "Mathematics"],
    streamRequirements: "Commerce or Science or Arts with Economics",
    degreeOptions: ["B.Com (Hons)", "BBA Finance", "B.A. Economics (Hons)"],
    careerGrowth: "Junior Analyst → Senior Consultant → Engagement Manager → Strategy Partner",
    futureDemand: "Steady High Demand (+18% growth)",
    workEnvironment: "Management Consulting Firms (McKinsey, BCG, Deloitte), Corporate Strategy Departments",
    industries: ["Management Consulting", "Banking & Finance", "Healthcare", "Retail"],
    relatedCareerIds: ["product_manager", "data_scientist"],
    previewChallenge: {
      title: "Cost-Benefit Decision Simulation",
      description: "Evaluate ROI for upgrading corporate supply chain software.",
      questions: [
        {
          questionIndex: 0,
          questionText: "What does a Return on Investment (ROI) of 150% indicate?",
          options: [
            "The financial gain generated exceeds the cost by 1.5 times",
            "The company lost 50% of its invested capital",
            "The project completed 150 days late",
            "Product prices increased by 150%",
          ],
          correctAnswerIndex: 0,
          explanation: "ROI > 100% means net profits exceed original investment cost.",
        },
      ],
    },
  },

  {
    careerId: "ux_designer",
    title: "UI/UX Designer & Product Experience Architect",
    category: "design",
    shortDescription: "Create intuitive, visually beautiful, and human-centered digital experiences for apps and websites.",
    overview: "UI/UX Designers blend artistic creativity with psychological principles to craft user interfaces that are delightful, easy to navigate, and accessible.",
    dailyResponsibilities: [
      "Create wireframes, user flows, and high-fidelity visual mockups",
      "Conduct usability testing and user research interviews",
      "Design design systems, typography, and interactive micro-animations",
    ],
    requiredSkills: ["Figma / Adobe XD", "User Research & Usability Testing", "Visual Design & Typography", "Wireframing & Prototyping"],
    recommendedSubjects: ["Fine Arts / Graphic Design", "Psychology", "Computer Science"],
    streamRequirements: "Open to All Streams (Arts/Science/Commerce)",
    degreeOptions: ["B.Des (User Experience / Interaction Design)", "B.Sc Graphic Communication", "B.FA Visual Arts"],
    careerGrowth: "UI/UX Designer → Lead Product Designer → Design Director → Chief Design Officer",
    futureDemand: "Rapid Growth (+22% demand in digital product innovation)",
    workEnvironment: "Design Studios, Tech Enterprise Product Teams, Creative Agencies",
    industries: ["Digital Media & Apps", "E-Commerce", "Gaming", "Consumer Tech"],
    relatedCareerIds: ["product_manager", "software_engineer"],
    previewChallenge: {
      title: "User Accessibility & Flow Challenge",
      description: "Redesign an e-commerce checkout flow to minimize user drop-off.",
      questions: [
        {
          questionIndex: 0,
          questionText: "According to Fitts's Law, how can UI designers make important interactive buttons easier to click?",
          options: [
            "Make them larger and position them closer to the user's cursor / thumb zone",
            "Hide them inside collapsible dropdown menus",
            "Use light gray text on white backgrounds",
            "Make the button animate constantly",
          ],
          correctAnswerIndex: 0,
          explanation: "Fitts's Law states larger, closer targets are faster and easier to acquire.",
        },
      ],
    },
  },
];

const OVERWRITE = process.argv.includes("--overwrite");

/** Insert if missing; replace only with --overwrite. */
async function upsert(Model, filter, doc) {
  const update = OVERWRITE ? { $set: doc } : { $setOnInsert: doc };
  const r = await Model.updateOne(filter, update, { upsert: true, runValidators: true });
  return r.upsertedCount ? "added" : OVERWRITE ? "updated" : "kept";
}

/** Experts registered before professions existed: map their typed industry to a profession. */
const INDUSTRY_HINTS = [
  [/artificial intelligence|\bai\b|machine learning|data/i, "ai_data_science"],
  [/cyber|security/i, "cyber_security"],
  [/software|technology|tech|it\b|developer|engineering/i, "software_development"],
  [/design|ux|ui/i, "design_creative"],
  [/finance|account|bank/i, "finance_accounting"],
  [/medic|health|doctor/i, "medicine_healthcare"],
  [/law|legal/i, "law_legal"],
  [/media|journal/i, "media_journalism"],
  [/teach|educat/i, "education_teaching"],
];

async function seed() {
  await connectDB();
  console.log(`Seeding career content${OVERWRITE ? " (overwrite)" : ""}...`);

  for (const [order, i] of STARTER_INTERESTS.entries()) {
    const r = await upsert(CareerInterest, { interestId: i.id }, { interestId: i.id, label: i.label, icon: i.icon, description: i.description, order, isActive: true });
    console.log(`Interest ${i.id}: ${r}`);
  }
  for (const [order, p] of PROFESSIONS.entries()) {
    const r = await upsert(Profession, { professionId: p.id }, { professionId: p.id, name: p.name, description: p.description, order, isActive: true });
    console.log(`Profession ${p.id}: ${r}`);
  }

  const all = [...SAMPLE_CAREERS.map((c) => ({
      ...c,
      interestTags: c.interestTags || INTEREST_TAGS[c.careerId] || [],
      previewChallenge: c.previewChallenge && {
        ...c.previewChallenge,
        questions: [...(c.previewChallenge.questions || []).slice(0, 1), ...(EXTRA_QUESTIONS[c.careerId] || [])],
      },
    })), ...MORE_CAREERS].map((c) => ({ ...c, professionIds: CAREER_PROFESSIONS[c.careerId] || [] }));
  for (const c of all) {
    const r = await upsert(CareerCatalog, { careerId: c.careerId }, c);
    // Careers seeded before professions existed get their links without touching other fields.
    await CareerCatalog.updateOne({ careerId: c.careerId, $or: [{ professionIds: { $exists: false } }, { professionIds: { $size: 0 } }] }, { $set: { professionIds: c.professionIds } });
    console.log(`Career ${c.careerId} (${c.title}): ${r}`);
  }

  const names = Object.fromEntries(PROFESSIONS.map((p) => [p.id, p.name]));
  for (const e of await IndustryExpert.find({ $or: [{ professionId: null }, { professionId: "" }] }).select("industry primaryExpertise").lean()) {
    const hint = INDUSTRY_HINTS.find(([re]) => re.test(`${e.industry} ${e.primaryExpertise}`));
    if (!hint) continue;
    await IndustryExpert.updateOne({ _id: e._id }, { $set: { professionId: hint[1] } });
    console.log(`Expert ${e._id}: profession set to ${names[hint[1]]}`);
  }

  console.log("Done seeding career content!");
  process.exit(0);
}

seed().catch((err) => {
  console.error("Seeding error:", err);
  process.exit(1);
});
