// utils/careerInterests.js
// Interests a student picks on first login. Career suggestions are matched on these ids
// (CareerCatalog.interestTags), so add an interest here only together with careers tagged for it.

const CAREER_INTERESTS = [
  { id: "technology", label: "Technology & Coding", icon: "laptop", description: "Apps, software, AI and how computers work" },
  { id: "science", label: "Science & Research", icon: "flask-outline", description: "Experiments, discoveries and solving how things work" },
  { id: "healthcare", label: "Medicine & Healthcare", icon: "stethoscope", description: "Helping people stay healthy and recover" },
  { id: "business", label: "Business & Management", icon: "briefcase-outline", description: "Running teams, products and organisations" },
  { id: "entrepreneurship", label: "Entrepreneurship", icon: "rocket-launch-outline", description: "Starting your own ideas and ventures" },
  { id: "finance", label: "Finance & Commerce", icon: "finance", description: "Money, accounts, markets and the economy" },
  { id: "art_design", label: "Art & Design", icon: "palette-outline", description: "Drawing, visual design and creative work" },
  { id: "media", label: "Media & Communication", icon: "microphone-outline", description: "Writing, journalism, storytelling and content" },
  { id: "law", label: "Law & Public Service", icon: "scale-balance", description: "Justice, rights, government and society" },
  { id: "education", label: "Teaching & Education", icon: "school-outline", description: "Helping others learn and grow" },
  { id: "sports", label: "Sports & Fitness", icon: "run", description: "Games, training, fitness and performance" },
  { id: "environment", label: "Environment & Agriculture", icon: "sprout-outline", description: "Nature, climate, farming and sustainability" },
];

const INTEREST_IDS = new Set(CAREER_INTERESTS.map((i) => i.id));
const INTEREST_BY_ID = Object.fromEntries(CAREER_INTERESTS.map((i) => [i.id, i]));

/** Keep only known interest ids (deduplicated, original order). */
function cleanInterestIds(list) {
  if (!Array.isArray(list)) return [];
  return [...new Set(list.map((v) => String(v).trim()).filter((v) => INTEREST_IDS.has(v)))];
}

module.exports = { CAREER_INTERESTS, INTEREST_IDS, INTEREST_BY_ID, cleanInterestIds };
