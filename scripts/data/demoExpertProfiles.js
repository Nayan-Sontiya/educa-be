// scripts/data/demoExpertProfiles.js — profile details for the sample industry experts (dummy data until
// real experts join). People and companies are made up. Used by scripts/seedDemoExpertNews.js.

/** professionId → profile of the first sample expert (name, job title and posts are in demoExpertNews.js) */
const PROFILES = {
  software_development: {
    company: "Nimbus Software Labs", city: "Bengaluru", state: "Karnataka", years: 9,
    headline: "Building web apps for 9 years · Mentor for first-time coders",
    bio: "I build web and mobile apps used by lakhs of people every day. I started coding in Class 11 with small games and still enjoy helping students write their first programs.",
    skills: ["JavaScript", "Python", "System Design", "Git", "Cloud"], education: "B.Tech, Computer Science — NIT Surathkal",
    certifications: ["AWS Certified Developer"], languages: ["English", "Hindi", "Kannada"],
  },
  ai_data_science: {
    company: "Quantiva Analytics", city: "Hyderabad", state: "Telangana", years: 7,
    headline: "Machine learning engineer · Making AI easy to understand",
    bio: "I train machine learning models that help hospitals and shops make better decisions. I love explaining AI without the jargon.",
    skills: ["Python", "Machine Learning", "Statistics", "SQL", "Deep Learning"], education: "M.Tech, Data Science — IIIT Hyderabad",
    certifications: ["TensorFlow Developer Certificate"], languages: ["English", "Tamil", "Telugu"],
  },
  cyber_security: {
    company: "Shieldline Security", city: "Pune", state: "Maharashtra", years: 8,
    headline: "Security analyst · Ethical hacking and digital safety",
    bio: "I protect companies from online attacks and run cyber safety workshops in schools. Curious students make the best security people.",
    skills: ["Network Security", "Ethical Hacking", "Linux", "Python", "Incident Response"], education: "B.E., Information Technology — Pune University",
    certifications: ["CEH — Certified Ethical Hacker", "CompTIA Security+"], languages: ["English", "Hindi", "Marathi"],
  },
  product_management: {
    company: "Brightpath Commerce", city: "Gurugram", state: "Haryana", years: 10,
    headline: "Product manager · From engineer to deciding what gets built",
    bio: "I lead a team that builds a shopping app. I began as an engineer, moved into product and now help students understand business and tech roles.",
    skills: ["Product Strategy", "User Research", "Data Analysis", "Roadmaps"], education: "B.Tech, IIT Roorkee · MBA, IIM Lucknow",
    certifications: [], languages: ["English", "Hindi", "Malayalam"],
  },
  finance_accounting: {
    company: "Agarwal & Mehra Associates", city: "Jaipur", state: "Rajasthan", years: 12,
    headline: "Chartered Accountant · Audit, tax and money basics",
    bio: "I run a CA practice handling audits and taxes for small businesses. I cleared CA while studying B.Com and happily answer questions about the CA journey.",
    skills: ["Audit", "Taxation", "GST", "Financial Reporting"], education: "B.Com — University of Rajasthan · Chartered Accountant (ICAI)",
    certifications: [], languages: ["English", "Hindi"],
  },
  design_creative: {
    company: "Pixelkraft Studio", city: "Mumbai", state: "Maharashtra", years: 8,
    headline: "Senior UX designer · Designing apps people enjoy using",
    bio: "I design apps and websites, starting from what users need. My path went from fine arts to UX — design careers have many entry points.",
    skills: ["UX Research", "UI Design", "Figma", "Prototyping", "Design Systems"], education: "B.Des, Interaction Design — MIT Institute of Design, Pune",
    certifications: ["Google UX Design Certificate"], languages: ["English", "Hindi", "Marathi"],
  },
  media_journalism: {
    company: "The Daily Ledger", city: "New Delhi", state: "Delhi", years: 11,
    headline: "Senior correspondent · Reporting, fact-checking and digital news",
    bio: "I report on education and public policy for a national newspaper and its website. I started by writing for my school magazine.",
    skills: ["Reporting", "Fact-checking", "Interviewing", "Video Storytelling"], education: "MA, Mass Communication — Jamia Millia Islamia",
    certifications: [], languages: ["English", "Hindi", "Urdu"],
  },
  law_legal: {
    company: "Deshpande Legal Chambers", city: "Mumbai", state: "Maharashtra", years: 9,
    headline: "Advocate · Corporate law and CLAT guidance",
    bio: "I practise corporate and civil law at the Bombay High Court. I cleared CLAT after Class 12 and enjoy guiding students preparing for law.",
    skills: ["Corporate Law", "Contract Drafting", "Legal Research", "Litigation"], education: "BA LLB (Hons) — National Law School, Bengaluru",
    certifications: [], languages: ["English", "Hindi", "Marathi"],
  },
  public_service: {
    company: "Government of India (retired)", city: "Lucknow", state: "Uttar Pradesh", years: 30,
    headline: "Retired IAS officer · Civil services and public administration",
    bio: "I served as a District Collector and in state and central ministries for 30 years. Now I mentor students curious about public service.",
    skills: ["Public Administration", "Policy", "Leadership", "UPSC Preparation"], education: "MA, History — University of Delhi",
    certifications: [], languages: ["English", "Hindi"],
  },
  education_teaching: {
    company: "Sunrise Public School", city: "Chandigarh", state: "Chandigarh", years: 15,
    headline: "Senior teacher & teacher trainer · Teaching as a career",
    bio: "I teach Physics to senior classes and train new teachers. Teaching is one of the most rewarding careers — and it is changing fast with technology.",
    skills: ["Physics Teaching", "Teacher Training", "Classroom Technology", "Curriculum Design"], education: "M.Sc, Physics · B.Ed — Panjab University",
    certifications: ["CTET qualified"], languages: ["English", "Hindi", "Punjabi"],
  },
  medicine_healthcare: {
    company: "Sanjeevani Multispeciality Hospital", city: "Indore", state: "Madhya Pradesh", years: 14,
    headline: "Physician · NEET, MBBS and life as a doctor",
    bio: "I am a general physician at a city hospital. I share honest advice about NEET, MBBS and the many healthcare careers beyond becoming a doctor.",
    skills: ["Internal Medicine", "Patient Care", "Public Health"], education: "MBBS, MD (Medicine) — MGM Medical College, Indore",
    certifications: [], languages: ["English", "Hindi"],
  },
  psychology_wellbeing: {
    company: "MindSpace Clinic", city: "Kolkata", state: "West Bengal", years: 10,
    headline: "Clinical psychologist · Understanding the mind",
    bio: "I help teenagers and adults with anxiety and stress, and talk to students about psychology as a career.",
    skills: ["Counselling", "Cognitive Behavioural Therapy", "Assessment", "Research"], education: "M.Phil, Clinical Psychology — RCI registered",
    certifications: ["RCI licensed clinical psychologist"], languages: ["English", "Hindi", "Bengali"],
  },
  scientific_research: {
    company: "National Institute of Applied Sciences", city: "Bengaluru", state: "Karnataka", years: 12,
    headline: "Research scientist · Materials science and lab life",
    bio: "I research new materials for solar cells. Research is about asking good questions — and being patient when experiments fail.",
    skills: ["Materials Science", "Lab Research", "Data Analysis", "Scientific Writing"], education: "Ph.D, Physics — IISc Bengaluru",
    certifications: [], languages: ["English", "Hindi"],
  },
  sports_fitness: {
    company: "Peak Performance Sports Centre", city: "Delhi", state: "Delhi", years: 8,
    headline: "Sports scientist · Training, recovery and sports careers",
    bio: "I work with state-level athletes on training and recovery. Sports careers go far beyond playing — science, coaching, physio and management.",
    skills: ["Exercise Physiology", "Strength Training", "Sports Nutrition", "Performance Analysis"], education: "M.Sc, Sports Science — LNIPE Gwalior",
    certifications: ["Certified Strength & Conditioning Specialist"], languages: ["English", "Hindi", "Punjabi"],
  },
  environment_sustainability: {
    company: "GreenLeaf Environmental Consultants", city: "Kochi", state: "Kerala", years: 13,
    headline: "Environmental scientist · Climate, water and green careers",
    bio: "I study water quality and help towns plan for climate change. Green careers are growing quickly and need people from many backgrounds.",
    skills: ["Environmental Impact Assessment", "Water Quality", "GIS", "Climate Policy"], education: "Ph.D, Environmental Science — JNU",
    certifications: [], languages: ["English", "Malayalam", "Hindi"],
  },
  agriculture: {
    company: "Krishi Vikas Agritech", city: "Nashik", state: "Maharashtra", years: 16,
    headline: "Agricultural scientist · Modern farming and food technology",
    bio: "I help farmers adopt better seeds, water-saving irrigation and agri-tech tools. Agriculture today mixes science, technology and business.",
    skills: ["Agronomy", "Soil Science", "Drip Irrigation", "Agri-tech"], education: "M.Sc, Agriculture — MPKV Rahuri",
    certifications: [], languages: ["English", "Hindi", "Marathi"],
  },
  entrepreneurship_startups: {
    company: "Founder, LearnLoop", city: "Bengaluru", state: "Karnataka", years: 7,
    headline: "Startup founder · Turning ideas into businesses",
    bio: "I founded an edtech startup after working as an engineer. I share what it takes to start something — and what failure teaches you.",
    skills: ["Entrepreneurship", "Fundraising", "Sales", "Team Building"], education: "B.Tech — VIT Vellore",
    certifications: [], languages: ["English", "Hindi"],
  },
};

/** Second sample expert for the busiest professions, so suggestions show more than one person. */
const EXTRA_EXPERTS = [
  {
    slug: "sana.sheikh", professionId: "software_development", fullName: "Sana Sheikh", jobTitle: "Backend Engineer",
    company: "Orbitstack Technologies", city: "Hyderabad", state: "Telangana", years: 5,
    headline: "Backend engineer · Building the systems behind apps",
    bio: "I build the servers and databases that apps depend on. I did BCA and then MCA — you don't need an IIT to become a good engineer.",
    skills: ["Java", "Node.js", "Databases", "APIs"], education: "BCA, MCA — Osmania University",
    certifications: ["Oracle Certified Java Programmer"], languages: ["English", "Hindi", "Urdu", "Telugu"],
    posts: [
      ["BCA or B.Tech? Both can lead to software jobs", "Career Guidance", "Companies hire for skills: can you write clean code, solve problems and learn quickly? A BCA followed by projects and an MCA got me the same job as many B.Tech friends. Pick the route that fits your marks, stream and budget, then build skills every semester."],
      ["What happens when you press 'Login' in an app", "General Knowledge", "Your phone sends your username and password to a server. The server checks them against a database, creates a session and sends back a token. All of this takes less than a second — and backend engineers build and protect every step."],
    ],
  },
  {
    slug: "vivek.iyer", professionId: "ai_data_science", fullName: "Vivek Iyer", jobTitle: "Data Scientist",
    company: "Cartwise Retail", city: "Chennai", state: "Tamil Nadu", years: 6,
    headline: "Data scientist · Finding stories in numbers",
    bio: "I use data to help a retail company decide what to stock in each store. Statistics from school is the base of everything I do.",
    skills: ["Python", "Statistics", "Excel", "Data Visualisation"], education: "B.Sc Statistics · M.Sc Data Science — Loyola College, Chennai",
    certifications: [], languages: ["English", "Tamil"],
    posts: [
      ["Start a data project with your own life", "Projects", "Track your screen time, sleep or expenses for a month in a spreadsheet. Make a chart, find a pattern and write down what you'd change. That is exactly how data scientists work — question, data, analysis, decision."],
      ["Data science jobs are growing in every industry", "Market Trends", "Banks, hospitals, shops and sports teams all hire data people now. Strong maths, curiosity and the ability to explain results simply matter more than any single tool."],
    ],
  },
  {
    slug: "ananya.rao", professionId: "design_creative", fullName: "Ananya Rao", jobTitle: "Graphic Designer",
    company: "Inkwell Creative Agency", city: "Bengaluru", state: "Karnataka", years: 6,
    headline: "Graphic designer · Brands, posters and visual stories",
    bio: "I design logos, posters and social media campaigns for brands. I studied commerce in Class 11–12 and moved into design through a BFA.",
    skills: ["Branding", "Illustration", "Adobe Illustrator", "Typography"], education: "BFA, Applied Art — Chitrakala Parishath, Bengaluru",
    certifications: [], languages: ["English", "Kannada", "Telugu"],
    posts: [
      ["You can enter design from any stream", "Career Guidance", "Design entrance exams like NID DAT and UCEED test creativity and observation, not subjects. Students from commerce, arts and science all get in. Start a sketchbook today and fill one page every day."],
      ["Redesign a poster from your school", "Projects", "Take any notice or event poster and redesign it: make the main message bigger, use one or two fonts and leave empty space. Compare before and after — you'll see design thinking in action."],
    ],
  },
  {
    slug: "manish.gupta", professionId: "finance_accounting", fullName: "Manish Gupta", jobTitle: "Investment Analyst",
    company: "Northbridge Capital", city: "Mumbai", state: "Maharashtra", years: 7,
    headline: "Investment analyst · Markets, banking and finance careers",
    bio: "I study companies and advise on where to invest. Finance careers include banking, investing, insurance and fintech — all need strong basics in maths and economics.",
    skills: ["Financial Modelling", "Equity Research", "Excel", "Economics"], education: "B.Com (Hons) — SRCC, Delhi · CFA Level III",
    certifications: ["CFA charterholder"], languages: ["English", "Hindi"],
    posts: [
      ["Compound interest: the most useful maths you'll learn", "General Knowledge", "If you save ₹1,000 a month at 10% a year, after 20 years you'll have about ₹7.6 lakh — even though you put in only ₹2.4 lakh. Starting early matters more than starting big."],
      ["Careers in finance beyond CA", "Career Guidance", "Investment banking, equity research, financial planning, insurance and fintech are all strong options. A B.Com, BBA or economics degree plus certifications like CFA or FRM can open these doors."],
    ],
  },
  {
    slug: "pooja.reddy", professionId: "medicine_healthcare", fullName: "Dr. Pooja Reddy", jobTitle: "Physiotherapist",
    company: "MoveWell Physio Clinic", city: "Hyderabad", state: "Telangana", years: 8,
    headline: "Physiotherapist · Healthcare careers beyond MBBS",
    bio: "I help people recover from injuries and surgery. Physiotherapy is a rewarding healthcare career that you can enter through NEET or college entrance exams.",
    skills: ["Sports Rehabilitation", "Orthopaedic Physiotherapy", "Exercise Therapy"], education: "BPT, MPT (Sports) — NIMS University",
    certifications: [], languages: ["English", "Telugu", "Hindi"],
    posts: [
      ["What a physiotherapist does all day", "Career Guidance", "My day includes assessing injuries, planning exercises and teaching patients to move safely. It's a hands-on job that combines biology, anatomy and a lot of patience."],
      ["Sit less: a simple habit for students", "Skill Development", "Long hours of study can cause neck and back pain. Every 45 minutes, stand up, stretch your shoulders and walk for two minutes. Keep your screen at eye level."],
    ],
  },
  {
    slug: "aman.khanna", professionId: "product_management", fullName: "Aman Khanna", jobTitle: "Business Analyst",
    company: "Clearview Consulting", city: "Noida", state: "Uttar Pradesh", years: 5,
    headline: "Business analyst · Solving business problems with data",
    bio: "I help companies understand their problems using data and conversations with their teams, then suggest solutions. I studied BBA and then an MBA.",
    skills: ["Business Analysis", "SQL", "Excel", "Presentations"], education: "BBA — Amity University · MBA — IMT Ghaziabad",
    certifications: [], languages: ["English", "Hindi"],
    posts: [
      ["Business analyst vs data analyst", "Career Guidance", "A data analyst mostly works with numbers; a business analyst also talks to people, writes requirements and recommends decisions. Both need Excel, logic and clear communication."],
      ["Case study: why a café lost customers", "Case Studies", "Sales dropped after a café raised prices. Data showed the regulars were students who came at lunch. A small student combo brought them back. Good analysis starts with knowing who your customers are."],
    ],
  },
];

/** Sample reviews: [first name + initial, class, rating, text]. A few per expert are picked from this pool. */
const SAMPLE_REVIEWS = [
  ["Aarav S.", "Class 11", 5, "Very clear answers. I finally understand what this job actually involves day to day."],
  ["Ishita P.", "Class 12", 5, "The posts helped me plan my entrance exam preparation. Thank you!"],
  ["Rohan M.", "Class 10", 4, "Good advice about choosing my stream. Would love more posts about projects."],
  ["Sneha K.", "Class 12", 5, "Honest and practical. Explained the good and the hard parts of the career."],
  ["Kabir J.", "Class 11", 4, "Useful tips. The project idea was fun to try with my friends."],
  ["Diya R.", "Completed Class 12", 5, "Helped me decide between two courses. Very patient and kind."],
  ["Vihaan T.", "Class 9", 4, "Easy to understand even for a Class 9 student."],
  ["Ananya G.", "Class 11", 3, "Good information, but I wanted more about colleges and fees."],
  ["Arjun N.", "Class 12", 5, "Real-life examples made it easy to imagine working in this field."],
  ["Meera D.", "Class 10", 4, "Nice posts. The skills list gave me a clear starting point."],
  ["Kunal B.", "Class 11", 5, "Motivating! I started a small project after reading the advice."],
  ["Tara V.", "Class 12", 4, "Clear and to the point. Answered most of my doubts."],
];

module.exports = { PROFILES, EXTRA_EXPERTS, SAMPLE_REVIEWS };
