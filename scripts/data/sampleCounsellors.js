// scripts/data/sampleCounsellors.js — sample counsellors with posts and reviews, until real counsellors join.
// People and organisations are made up. Types and specialisations use the options of the counsellor
// registration form in the app. Used by scripts/seedSampleCounsellors.js.

const COUNSELLORS = [
  {
    slug: "anjali.mehra", fullName: "Anjali Mehra", city: "New Delhi", state: "Delhi", years: 12,
    types: ["Career Counsellor", "Academic Counsellor"], specialisations: ["Career Guidance", "Stream & Subject Choice", "Parent-Student Alignment"],
    organisation: "PathFinder Career Studio", qualification: "M.A. Psychology · Certified Career Analyst", languages: ["English", "Hindi"],
    headline: "Career counsellor · Helping Class 9–12 students choose streams with confidence",
    bio: "I have guided more than 3,000 students through stream and career choices. I use interest and aptitude activities, then talk with students and parents together so the decision feels right for the whole family.",
    posts: [
      ["Choosing a stream after Class 10: three questions to ask", "Stream Selection", "Ask yourself: Which subjects do I enjoy even when there is no exam? Which careers am I curious about, and what do they need? Which stream keeps the most doors open for me? Write your answers, then talk them through with a parent or counsellor. Marks matter, but interest keeps you going for two years."],
      ["Parents and students: plan the conversation", "Career Counselling", "Many arguments about careers happen because nobody has the facts. Before talking, collect information together: what the course is, which colleges offer it, the fees and the jobs it leads to. Decisions made with facts are calmer and better."],
      ["It's okay not to know your career yet", "Motivation", "Most adults changed their plans at least once. In school, focus on exploring: try activities, read about careers and talk to people. Each small step tells you more about what you like."],
    ],
  },
  {
    slug: "rahul.nair", fullName: "Rahul Nair", city: "Kochi", state: "Kerala", years: 9,
    types: ["Academic Counsellor", "Educational Consultant"], specialisations: ["College Admissions", "Career Guidance", "Skill Mapping"],
    organisation: "BrightSteps Education Services", qualification: "M.Ed · B.Sc Mathematics", languages: ["English", "Malayalam", "Hindi"],
    headline: "Academic counsellor · Entrance exams and college admissions",
    bio: "I help students plan for entrance exams and college applications — what to apply for, when, and how to keep a safe option. Earlier I taught Maths for six years.",
    posts: [
      ["Make an admissions calendar this month", "College Preparation", "List every exam and college you are considering with the form dates, exam dates and fees. Put them in one calendar and set reminders a week before each deadline. Missing a form date is the most common — and most avoidable — mistake."],
      ["Always keep a safe option", "College Preparation", "Apply to a mix: one or two dream colleges, a few that match your expected score and at least one where you are sure to get in. A safe option reduces stress and helps you perform better in the exams."],
    ],
  },
  {
    slug: "sunita.rao", fullName: "Dr. Sunita Rao", city: "Bengaluru", state: "Karnataka", years: 15,
    types: ["Psychologist", "Mental Wellbeing Counsellor"], specialisations: ["Exam Stress & Anxiety", "Parent-Student Alignment"],
    organisation: "Calm Minds Counselling Centre", qualification: "Ph.D. Clinical Psychology · RCI licensed", languages: ["English", "Kannada", "Telugu"],
    headline: "Psychologist · Exam stress, anxiety and building healthy habits",
    bio: "I work with teenagers on stress, anxiety and confidence. Exams are important, but so is your health — and the two go together.",
    posts: [
      ["Feeling anxious before exams is normal", "Stress Management", "A little nervousness helps you focus. When it becomes too much — trouble sleeping, stomach aches, blanking out — try slow breathing: in for 4 counts, hold for 4, out for 6. Repeat five times. If the feeling stays for weeks, talk to a counsellor or an adult you trust."],
      ["Sleep is part of your study plan", "Mental Wellbeing", "Memory is strengthened while you sleep. Students who sleep 7–8 hours usually remember more than those who study late into the night. Keep phones out of bed and try to sleep at the same time every day."],
      ["How to talk to your parents about pressure", "Mental Wellbeing", "Pick a calm moment, not right after a result. Start with how you feel, not what they did wrong: 'I feel worried when…'. Suggest one thing that would help. Most parents want to help — they just need to know how."],
    ],
  },
  {
    slug: "imran.khan", fullName: "Imran Khan", city: "Hyderabad", state: "Telangana", years: 8,
    types: ["Study Abroad Counsellor"], specialisations: ["Study Abroad Planning", "College Admissions"],
    organisation: "GlobalBridge Admissions", qualification: "MBA · M.S. (USA)", languages: ["English", "Hindi", "Urdu", "Telugu"],
    headline: "Study abroad counsellor · Applications, tests and scholarships",
    bio: "I studied abroad myself and now help students plan for universities in other countries — choosing courses, preparing for tests and finding scholarships.",
    posts: [
      ["Planning to study abroad? Start in Class 11", "College Preparation", "Good applications take time: language tests, essays, recommendation letters and a list of universities. Starting in Class 11 lets you build activities and projects that show who you are, instead of rushing in Class 12."],
      ["Scholarships are more common than you think", "Scholarship Guidance", "Many universities offer merit scholarships, and some countries have government scholarships for international students. Make a list early, note the deadlines and read each one's eligibility carefully."],
    ],
  },
  {
    slug: "kavita.joshi", fullName: "Kavita Joshi", city: "Pune", state: "Maharashtra", years: 10,
    types: ["Career Counsellor"], specialisations: ["Career Guidance", "Skill Mapping", "Stream & Subject Choice"],
    organisation: "Disha Career Guidance", qualification: "M.A. Counselling Psychology", languages: ["English", "Hindi", "Marathi"],
    headline: "Career counsellor · New-age careers and skills",
    bio: "I help students discover careers they may not have heard of — from UX design to data analytics to sports science — and the skills each one needs.",
    posts: [
      ["Careers that didn't exist 15 years ago", "Career Counselling", "App developer, UX designer, data analyst, content creator, drone pilot, cyber security analyst — new careers appear every year. Keep learning basic skills like communication, problem-solving and using technology; they help in any future job."],
      ["Map your skills in 10 minutes", "Career Counselling", "Draw three columns: things I'm good at, things I enjoy and things people ask my help with. Look for overlaps — they point to careers worth exploring."],
    ],
  },
  {
    slug: "harpreet.kaur", fullName: "Harpreet Kaur", city: "Chandigarh", state: "Chandigarh", years: 7,
    types: ["Student Wellness Coach"], specialisations: ["Exam Stress & Anxiety", "Career Guidance"],
    organisation: "Wellbeing First Student Clinic", qualification: "M.Sc Psychology · Certified Life Coach", languages: ["English", "Hindi", "Punjabi"],
    headline: "Student wellness coach · Focus, routines and motivation",
    bio: "I coach students on routines, focus and motivation. Small daily habits make a big difference over a school year.",
    posts: [
      ["The 25-minute study trick", "Study Strategies", "Study for 25 minutes with full focus, then take a 5-minute break. After four rounds, take a longer break. This method, often called Pomodoro, helps you start even when you don't feel like it."],
      ["Plan your week on Sunday", "Time Management", "Spend 15 minutes every Sunday listing tests, homework and activities for the week. Block time for each and leave some empty space for surprises. Planning reduces last-minute panic."],
    ],
  },
  {
    slug: "arvind.iyer", fullName: "Arvind Iyer", city: "Chennai", state: "Tamil Nadu", years: 18,
    types: ["Educational Consultant", "Academic Counsellor"], specialisations: ["College Admissions", "Stream & Subject Choice"],
    organisation: "Iyer Academic Advisors", qualification: "M.Sc Physics · M.Ed", languages: ["English", "Tamil"],
    headline: "Educational consultant · JEE, NEET and board exam planning",
    bio: "I have taught and guided students for 18 years. I help students balance board exams with entrance preparation without burning out.",
    posts: [
      ["Board exams and entrance exams can be prepared together", "Exam Preparation", "Most entrance syllabi overlap with Class 11–12. Study each chapter for the board exam first, then practise entrance-level questions on it. Revise both together in the last three months."],
      ["Mock tests: use them to learn, not just to score", "Exam Preparation", "After every mock test, spend as long reviewing as you spent writing it. Note why you lost each mark — concept, careless error or time — and fix the most common reason first."],
    ],
  },
  {
    slug: "neha.bansal", fullName: "Neha Bansal", city: "Jaipur", state: "Rajasthan", years: 6,
    types: ["Career Counsellor"], specialisations: ["Career Guidance", "Parent-Student Alignment"],
    organisation: "Udaan Career Counselling", qualification: "M.A. Psychology · Diploma in Guidance & Counselling", languages: ["English", "Hindi"],
    headline: "Career counsellor · Commerce and humanities careers",
    bio: "I focus on commerce and humanities students, who often hear that their options are limited. They are not — law, design, economics, psychology, media and more are open to them.",
    posts: [
      ["Humanities is a strong choice", "Stream Selection", "Humanities leads to law, civil services, psychology, journalism, design, teaching and more. Choose it because you enjoy the subjects — not because someone says it's 'easy'. Strong reading and writing skills are valued everywhere."],
      ["Commerce without Maths: what's open?", "Academic Planning", "B.Com, BBA, CA, law, hotel management, design and media are all open without Maths. Some economics and finance courses need Maths, so check each course's eligibility before you decide."],
    ],
  },
  {
    slug: "sameer.deshmukh", fullName: "Sameer Deshmukh", city: "Nagpur", state: "Maharashtra", years: 11,
    types: ["Career Counsellor", "Educational Consultant"], specialisations: ["Skill Mapping", "Career Guidance"],
    organisation: "Vidarbha Career Centre", qualification: "MBA (HR) · Certified Career Coach", languages: ["English", "Hindi", "Marathi"],
    headline: "Career coach · Skills, internships and first jobs",
    bio: "Before counselling I worked in hiring for eight years, so I know what companies look for. I help students build skills and experience early.",
    posts: [
      ["What recruiters notice first", "Career Counselling", "Recruiters look for proof: projects, internships, competitions and clear communication. Start collecting proof in school — a project report, a certificate, a blog — and keep it in one folder."],
      ["Scholarships for school students", "Scholarship Guidance", "National and state scholarship portals, talent search exams and private foundations offer scholarships from Class 9 onwards. Check eligibility every year — many students miss money they could have received."],
    ],
  },
  {
    slug: "meenakshi.pillai", fullName: "Meenakshi Pillai", city: "Mumbai", state: "Maharashtra", years: 14,
    types: ["Mental Wellbeing Counsellor"], specialisations: ["Exam Stress & Anxiety", "Parent-Student Alignment"],
    organisation: "Harmony Youth Wellness", qualification: "M.Phil Counselling Psychology", languages: ["English", "Hindi", "Tamil", "Marathi"],
    headline: "Wellbeing counsellor · Confidence, friendships and stress",
    bio: "I support students with stress, friendships, confidence and change — like moving to a new school or a new stream.",
    posts: [
      ["Comparing yourself with others? Try this", "Mental Wellbeing", "Compare yourself with who you were three months ago, not with friends. Write down one thing you have improved this term. Progress is personal."],
      ["Asking for help is a strength", "General Student Guidance", "Teachers, counsellors and parents can only help if they know you are struggling. Pick one person you trust and tell them one thing that worries you. It usually feels lighter after."],
    ],
  },
];

/** [first name + initial, class, rating, text] — sample reviews for counsellors */
const SAMPLE_REVIEWS = [
  ["Aditya K.", "Class 10", 5, "Helped me choose between Science and Commerce. I feel much more confident now."],
  ["Pooja S.", "Class 12", 5, "Very calm and patient. The breathing tip really helps before tests."],
  ["Rhea M.", "Class 11", 4, "Good advice about planning my week. Would like more posts on exam strategy."],
  ["Kartik P.", "Class 12", 5, "Explained admissions deadlines clearly. My parents found it useful too."],
  ["Nisha T.", "Class 9", 4, "Easy to understand and friendly."],
  ["Yash G.", "Completed Class 12", 5, "Helped me make a safe list of colleges. Got into one of them!"],
  ["Sana A.", "Class 11", 4, "Practical tips I could use the same day."],
  ["Dev R.", "Class 10", 3, "Useful, but I wanted more details about scholarships."],
  ["Aisha F.", "Class 12", 5, "Made me realise humanities has so many options. Thank you!"],
  ["Manav J.", "Class 11", 4, "The skill mapping activity was eye-opening."],
];

module.exports = { COUNSELLORS, SAMPLE_REVIEWS };
