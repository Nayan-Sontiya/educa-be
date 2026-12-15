// scripts/data/routeCourses.js — which courses (utils/courses.js) lead to each career route.
// Used by Explore Colleges to suggest colleges. "Any degree" routes have no courses on purpose.
module.exports = {
  software_engineer: { btech: ["btech_cse", "btech_it"], bca_mca: ["bca", "mca", "bsc_cs"], diploma: ["diploma_cs"] },
  ai_researcher: { btech_ai: ["btech_cse", "btech_ai_ds", "mtech_cse"], stats: ["bsc_stats", "bsc_maths"], online_bs: ["bsc_data"], diploma: ["diploma_cs"] },
  data_scientist: { btech: ["btech_cse", "btech_ai_ds"], stats_eco: ["bsc_stats", "bsc_maths", "ba_eco"], online_bs: ["bsc_data"], diploma: ["diploma_cs"] },
  product_manager: { btech_pm: ["btech_cse", "btech_it"], bba_mba: ["bba", "ipm", "mba"], any_degree: [] },
  business_analyst: { commerce_degree: ["bba", "bcom", "ba_eco"], btech_it: ["btech_it", "bca"], any_degree: [] },
  ux_designer: { bdes: ["bdes"], tech_ux: ["btech_cse", "bca"], any_degree: [] },
  cyber_security_specialist: { btech: ["btech_cyber", "btech_cse"], bca_cert: ["bca"], diploma: ["diploma_cs"] },
  research_scientist: { bs_ms: ["bs_ms"], bsc_msc: ["bsc_physics", "bsc_chem", "bsc_maths", "msc"], btech_research: ["btech_cse", "btech_mech", "btech_ece"], social_science: ["ba_eco", "ba"] },
  startup_founder: { business_degree: ["bba", "ipm"], tech: ["btech_cse"], skill_business: [] },
  environmental_scientist: { bsc: ["bsc_env"], btech: ["btech_env", "btech_civil"], policy: ["ba", "ba_eco"] },
  doctor: { mbbs: ["mbbs"], dental_ayush: ["bds", "bams"], allied: ["bsc_nursing", "bpt"] },
  psychologist: { ba_ma: ["ba_psych", "ma_psych"], clinical: ["ma_psych"], medical: ["mbbs"] },
  chartered_accountant: { foundation: ["bcom"], direct: ["bcom"], cma: ["bcom", "bba"] },
  graphic_designer: { bfa_bdes: ["bdes", "bfa"], diploma: ["diploma_design"], self: [] },
  journalist: { bjmc: ["bjmc"], degree_pg: ["pg_journalism"], diploma: ["diploma_media"] },
  lawyer: { five_year: ["ba_llb"], three_year: ["llb"], judiciary: ["ba_llb", "llb"] },
  civil_services_officer: { arts_upsc: ["ba"], prof_upsc: [], state: ["ba"] },
  teacher: { itep: ["itep"], degree_bed: ["bed"], deled: ["deled"], professor: ["msc", "ma"] },
  sports_scientist: { bsc_sports: ["bsc_sports"], physio: ["bpt"], bped: ["bped"] },
  agricultural_scientist: { bsc_ag: ["bsc_ag"], btech_ag: ["btech_agri"], diploma_ag: ["diploma_ag"], agri_business: ["bba", "mba"] },
};
