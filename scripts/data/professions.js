// scripts/data/professions.js
// Starter professions (industry experts pick one at registration) and the careers each links to.
// After seeding, super admin manages professions and the career ↔ profession links.

const PROFESSIONS = [
  { id: "software_development", name: "Software Development", description: "Building apps, websites and software systems" },
  { id: "ai_data_science", name: "AI & Data Science", description: "Machine learning, analytics and data engineering" },
  { id: "cyber_security", name: "Cyber Security", description: "Protecting systems, networks and data" },
  { id: "product_management", name: "Product & Business Management", description: "Product, strategy, operations and consulting" },
  { id: "finance_accounting", name: "Finance & Accounting", description: "Accounts, audit, tax, banking and investments" },
  { id: "design_creative", name: "Design & Creative", description: "UX/UI, graphic, visual and product design" },
  { id: "media_journalism", name: "Media & Journalism", description: "News, content, communication and publishing" },
  { id: "law_legal", name: "Law & Legal Services", description: "Advocacy, corporate law and legal advice" },
  { id: "public_service", name: "Government & Public Service", description: "Civil services, administration and policy" },
  { id: "education_teaching", name: "Education & Teaching", description: "Schools, colleges, training and edtech" },
  { id: "medicine_healthcare", name: "Medicine & Healthcare", description: "Doctors, nursing, hospitals and public health" },
  { id: "psychology_wellbeing", name: "Psychology & Mental Health", description: "Counselling, therapy and wellbeing" },
  { id: "scientific_research", name: "Scientific Research", description: "Labs, R&D and academic research" },
  { id: "sports_fitness", name: "Sports & Fitness", description: "Coaching, sports science and fitness" },
  { id: "environment_sustainability", name: "Environment & Sustainability", description: "Climate, conservation and green energy" },
  { id: "agriculture", name: "Agriculture & Food", description: "Farming, agri-tech and food science" },
  { id: "entrepreneurship_startups", name: "Entrepreneurship & Startups", description: "Founding and growing new ventures" },
];

/** careerId → professionIds */
const CAREER_PROFESSIONS = {
  software_engineer: ["software_development"],
  ai_researcher: ["ai_data_science", "scientific_research"],
  data_scientist: ["ai_data_science"],
  product_manager: ["product_management", "software_development"],
  business_analyst: ["product_management", "finance_accounting"],
  ux_designer: ["design_creative"],
  cyber_security_specialist: ["cyber_security"],
  research_scientist: ["scientific_research"],
  doctor: ["medicine_healthcare"],
  psychologist: ["psychology_wellbeing"],
  startup_founder: ["entrepreneurship_startups", "product_management"],
  chartered_accountant: ["finance_accounting"],
  graphic_designer: ["design_creative"],
  journalist: ["media_journalism"],
  lawyer: ["law_legal"],
  civil_services_officer: ["public_service"],
  teacher: ["education_teaching"],
  sports_scientist: ["sports_fitness"],
  environmental_scientist: ["environment_sustainability"],
  agricultural_scientist: ["agriculture"],
};

module.exports = { PROFESSIONS, CAREER_PROFESSIONS };
