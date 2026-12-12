// scripts/data/demoExpertNews.js — sample industry experts and posts (dummy data until real experts post).
// One demo expert per profession: [name, jobTitle, posts: [title, category, description]]

module.exports = {
  software_development: ["Arjun Mehta", "Senior Software Engineer", [
    ["Why every developer should learn Git early", "Skill Development", "Git lets you save versions of your code, undo mistakes and work with a team without overwriting each other's work. Start with five commands: init, add, commit, push and pull. Practise on a small personal project — even a simple to-do list — and commit after every small change."],
    ["What a junior developer's first month looks like", "Career Guidance", "Most of your first month is reading existing code, fixing small bugs and asking questions. Nobody expects you to know everything. Good habits: write down what you learn each day, ask for code reviews and read error messages carefully before searching online."],
    ["Build a portfolio that gets noticed", "Projects", "Three small finished projects beat ten half-done ones. Pick problems you actually have — a timetable app, an expense tracker, a quiz for your class. Put the code on GitHub with a short README explaining what it does and what you learned."],
  ]],
  ai_data_science: ["Priya Raman", "Machine Learning Engineer", [
    ["AI is not magic: it learns from examples", "General Knowledge", "Every AI model learns patterns from data. If the data is incomplete or unbalanced, the model will make mistakes. That's why people who understand both data and the real-world problem are so valuable in AI teams."],
    ["Maths you need for machine learning", "Learning Resources", "Focus on three areas: statistics (averages, probability), linear algebra (vectors and matrices) and basic calculus (rates of change). Your school maths is the foundation — don't skip it. Free courses and visual explanations online make these topics much easier."],
    ["Try this: train a model in your browser", "Projects", "Free no-code tools let you train an image or sound classifier in minutes using your webcam. Train it, test it with new examples and note when it fails. Understanding failures is the first step to thinking like an AI engineer."],
  ]],
  cyber_security: ["Rohan Kulkarni", "Security Analyst", [
    ["Phishing is still the number one trick", "Industry News", "Most attacks still start with a fake message that asks you to click a link or share an OTP. Check the sender, look for urgency ('act now!') and never share OTPs. Teaching your family these basics is real security work."],
    ["Capture The Flag contests for students", "Events", "CTF contests are puzzle competitions where you find hidden 'flags' by solving security challenges. Many are beginner-friendly and free. They are one of the best ways to learn and to show your skills to future employers."],
    ["Skills that matter in cyber security", "Hiring Insights", "Understand how networks and operating systems work, learn some scripting (Python is great) and stay curious. Communication matters too — security teams must explain risks clearly to non-technical people."],
  ]],
  product_management: ["Kavya Nair", "Product Manager", [
    ["What a product manager actually does", "Career Guidance", "A PM decides what to build and why. They talk to users, work with designers and engineers, and use data to choose priorities. You don't need to code, but understanding how software is built helps a lot."],
    ["Practise PM thinking with apps you use", "Skill Development", "Pick any app and ask: who is it for, what problem does it solve, what would I improve and how would I measure success? Writing these answers regularly builds strong product sense."],
    ["Case study: small changes, big impact", "Case Studies", "Often the best product decisions are small — a clearer button label, one less step in sign-up. Good PMs test small changes with real users before building big features."],
  ]],
  finance_accounting: ["Sneha Agarwal", "Chartered Accountant", [
    ["CA, CMA or CS — which one is for you?", "Career Guidance", "CA focuses on accounting, audit and tax; CMA on cost and management accounting; CS on company law and governance. All three are respected professional courses you can start after Class 12. Choose based on which work excites you most."],
    ["Start managing money now", "Skill Development", "Track your spending for a month in a simple sheet. Group it into categories and find one place to save. This is the same thinking accountants use for businesses — just smaller."],
    ["GST explained simply", "General Knowledge", "GST is a tax added when goods and services are sold. Businesses collect it from customers and pay it to the government. Accountants make sure the right amount is charged, recorded and filed on time."],
  ]],
  design_creative: ["Meera Joshi", "Senior UX Designer", [
    ["Design is about people, not just pretty screens", "Career Guidance", "Good designers start by understanding users: what they need, where they struggle. Visual polish comes later. Practise by watching someone use an app and noting where they get confused."],
    ["Free tools to start designing today", "Learning Resources", "Figma and Canva both have free plans. Recreate screens from apps you like, then try to improve them. Copying great work is how most designers learn the basics."],
    ["Build a design portfolio as a student", "Projects", "Show your process, not just final images: the problem, your sketches, what you tested and what changed. Two or three well-explained projects are enough to start."],
  ]],
  media_journalism: ["Farhan Qureshi", "Senior Correspondent", [
    ["How to spot fake news in 30 seconds", "General Knowledge", "Check the source, look for the same story on trusted news sites, check the date and be careful with emotional headlines. Journalists verify before sharing — you can too."],
    ["Start a school newsletter", "Projects", "Interview teachers, report on events and write short articles. Running a small newsletter teaches reporting, editing and deadlines — the core skills of journalism."],
    ["Careers in media go beyond newspapers", "Career Guidance", "Today media careers include digital news, podcasts, video, social media editing and fact-checking. Strong writing and curiosity are useful in all of them."],
  ]],
  law_legal: ["Aditi Deshpande", "Advocate", [
    ["CLAT preparation: start with reading", "Career Guidance", "CLAT tests reading comprehension, legal reasoning, logical reasoning, general knowledge and quantitative skills. Reading newspapers and editorials daily builds most of these skills."],
    ["What lawyers do every day", "General Knowledge", "Much of a lawyer's work is reading, researching past cases, drafting documents and advising clients — not just arguing in court. Careful reading and clear writing are the key skills."],
    ["Try a moot court or debate", "Events", "Moot courts and debates let you practise building arguments with evidence. Many schools and colleges run them — they're great preparation for law school."],
  ]],
  public_service: ["Vikram Singh", "Retired IAS Officer", [
    ["Preparing for civil services starts with habits", "Career Guidance", "Reading a newspaper daily, understanding the Constitution and taking interest in how your district works build a strong foundation years before the exam."],
    ["What a District Collector's day looks like", "General Knowledge", "Meetings on development schemes, public grievance hearings, disaster preparedness and coordination with departments. The job is about solving people's problems at scale."],
    ["Learn about your local government", "Learning Resources", "Find out who your local representatives are and what services your municipality or panchayat provides. Understanding local government makes national policies easier to follow."],
  ]],
  education_teaching: ["Neha Kapoor", "Senior Teacher & Teacher Trainer", [
    ["Teaching is a skill you can practise now", "Skill Development", "Explain a topic to a younger student, then ask them to explain it back. If they can't, change your explanation. This simple loop is the heart of good teaching."],
    ["Paths to becoming a teacher", "Career Guidance", "Most school teaching roles need a degree plus a B.Ed, and often a teacher eligibility test. Integrated programmes that combine a degree and B.Ed are also available after Class 12."],
    ["Edtech is creating new teaching careers", "Market Trends", "Online learning has created roles like content creator, instructional designer and online tutor. Strong subject knowledge and clear communication are valued everywhere."],
  ]],
  medicine_healthcare: ["Dr. Rahul Verma", "Physician", [
    ["NEET preparation: consistency beats long hours", "Career Guidance", "Steady daily study of Biology, Chemistry and Physics, with regular practice tests, works better than last-minute cramming. NCERT books are the foundation — master them first."],
    ["Healthcare careers beyond MBBS", "Career Guidance", "Nursing, pharmacy, physiotherapy, medical lab technology, public health and hospital management are all important and growing careers in healthcare."],
    ["Learn basic first aid", "Skill Development", "Knowing how to treat cuts and burns, help someone who is choking and call emergency services (108/112 in India) can save lives. Many organisations run short first-aid courses."],
  ]],
  psychology_wellbeing: ["Dr. Ishita Banerjee", "Clinical Psychologist", [
    ["Psychology is a science", "General Knowledge", "Psychologists study behaviour using research and evidence. The field includes clinical, counselling, school, sports and organisational psychology — each with different work settings."],
    ["Simple habits that support mental health", "Skill Development", "Regular sleep, physical activity, talking to people you trust and taking breaks from screens all help. Asking for help when you feel low for a long time is a sign of strength."],
    ["Becoming a psychologist in India", "Career Guidance", "Start with a BA/BSc in Psychology, then a master's. Clinical practice requires further RCI-recognised training. Volunteering and reading research help you explore the field early."],
  ]],
  scientific_research: ["Dr. Ankit Sharma", "Research Scientist", [
    ["How to start thinking like a researcher", "Skill Development", "Ask questions, make predictions and test them fairly — changing one thing at a time. Keep a notebook of your observations. This is the scientific method in action."],
    ["Science fairs and research programmes for students", "Events", "School science fairs and national programmes give students a chance to do real projects and meet scientists. Look for them through your school and science departments."],
    ["Paths into research careers", "Career Guidance", "Research careers usually go through a BSc/BTech, then MSc and PhD. Institutes offering integrated BS-MS programmes are a great option if you love science."],
  ]],
  sports_fitness: ["Karan Malhotra", "Sports Scientist", [
    ["Sports science: where sport meets science", "Career Guidance", "Sports scientists use physiology, nutrition, biomechanics and psychology to help athletes perform better and avoid injuries. It's a growing field as teams rely more on data."],
    ["Recovery is part of training", "Skill Development", "Muscles get stronger while resting, not while training. Sleep, nutrition and rest days are as important as workouts for any athlete."],
    ["Track your own fitness like a pro", "Projects", "Measure resting heart rate and a simple test like push-ups in a minute. Train for two weeks, test again and compare. That's how sports scientists measure progress."],
  ]],
  environment_sustainability: ["Dr. Lakshmi Menon", "Environmental Scientist", [
    ["Green careers are growing", "Market Trends", "Renewable energy, waste management, water conservation and climate research all need skilled people. Environmental science combines biology, chemistry, geography and data skills."],
    ["Run a waste audit at home or school", "Projects", "Sort and record waste for a few days, find the biggest category and plan ways to reduce it. Real data is the starting point of every environmental solution."],
    ["Understanding the Air Quality Index", "General Knowledge", "AQI tells you how polluted the air is. Checking it daily and noticing patterns with weather and traffic is a simple way to start studying the environment."],
  ]],
  agriculture: ["Suresh Patil", "Agricultural Scientist", [
    ["Agri-tech is changing farming", "Market Trends", "Drones, soil sensors and weather apps help farmers use water and fertiliser more efficiently. Agricultural scientists design and test these solutions with farmers."],
    ["Grow and observe: a simple experiment", "Projects", "Grow two pots of the same seeds and change one thing — like sunlight. Measure growth every two days. This is exactly how crop experiments begin."],
    ["Careers after B.Sc Agriculture", "Career Guidance", "Graduates work in research, agri-business, food processing, banking, government agriculture departments and start-ups. It's a broad field with growing opportunities."],
  ]],
  entrepreneurship_startups: ["Riya Sethi", "Startup Founder", [
    ["Start with a problem, not an idea", "Career Guidance", "Great businesses solve real problems. Talk to people, find what frustrates them and check if they would pay for a solution — before building anything."],
    ["Try a tiny business this month", "Projects", "Sell something small at a school event or online with a parent's help. Track costs, sales and profit. You'll learn more about business than from any book."],
    ["Failure is part of the startup journey", "Case Studies", "Most founders try several ideas before one works. What matters is learning quickly from each attempt and improving — that's the real entrepreneurial skill."],
  ]],
};
