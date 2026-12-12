// scripts/data/careerJourney2.js — starter Career Journey content (part 2 of 2). Format: see careerJourney1.js.

module.exports = {
  startup_founder: {
    F: {
      quiz: ["Startup basics", "What it means to start a company.", [
        ["What is a startup?", ["Any old shop", "A new business built to solve a problem and grow fast", "A government office", "A school club"], 1, "Startups aim to grow by solving a problem in a new way."],
        ["What should every startup idea begin with?", ["A logo", "A real problem people have", "An office", "A big loan"], 1, "Solving a real problem is the foundation of a business."],
        ["Which Indian programme supports new startups?", ["Startup India", "Make Movies", "Digital Cinema", "Sports India"], 0, "Startup India offers recognition, tax benefits and support."],
      ]],
      task: ["Interview a business owner", "Learn from someone who runs a business.", [
        "Talk to a local shop owner or entrepreneur.",
        "Ask how they started, their biggest challenge and how they find customers.",
        "Write 5 lessons from the conversation.",
      ]],
    },
    E: {
      quiz: ["Testing an idea", "Validate before you build.", [
        ["What is the cheapest way to test a business idea?", ["Build a big factory", "Talk to potential customers and try a small version", "Hire 50 people", "Run TV ads"], 1, "Early feedback avoids wasting money."],
        ["What is 'revenue'?", ["Money coming in from sales", "Money spent", "Loans", "Taxes"], 0, "Revenue is income from selling products or services."],
        ["Investors who fund early startups are called…", ["Angel investors", "Bank tellers", "Auditors", "Shareholders of banks"], 0, "Angel investors put money into very early-stage startups."],
      ]],
      task: ["Validate a problem", "Check if people really have the problem.", [
        "Pick a problem you care about.",
        "Ask 10 people if they face it and how they solve it today.",
        "Count how many would pay for a better solution.",
        "Decide: is this problem worth solving? Why?",
      ]],
    },
    B: {
      quiz: ["Thinking like a founder", "Decisions founders make.", [
        ["Your first product gets poor feedback. What should you do?", ["Give up immediately", "Learn from the feedback and improve or pivot", "Blame customers", "Hide the product"], 1, "Founders iterate based on feedback."],
        ["What is a 'pitch'?", ["A cricket ground only", "A short presentation of your business idea", "A type of tax", "A product"], 1, "Founders pitch to investors, partners and customers."],
        ["Which quality matters most for founders?", ["Persistence and learning from failure", "Never asking for help", "Avoiding risk always", "Working alone"], 0, "Most successful founders faced many setbacks."],
      ]],
      project: ["One-page business plan", "Turn your idea into a simple plan.", [
        "Describe the problem, your solution and your target customers.",
        "Explain how you'll earn money and your main costs.",
        "List 2 competitors and how you're different.",
        "Write a 1-minute pitch.",
      ], "A link to your plan/pitch or the plan text."],
    },
  },

  chartered_accountant: {
    F: {
      quiz: ["Accounting basics", "How money is recorded.", [
        ["What does an accountant mainly do?", ["Records, checks and reports financial information", "Designs buildings", "Treats patients", "Writes news"], 0, "Accountants keep finances accurate and legal."],
        ["Income ₹50,000, expenses ₹35,000. Savings are…", ["₹85,000", "₹15,000", "₹35,000", "₹50,000"], 1, "₹50,000 − ₹35,000 = ₹15,000."],
        ["Which body conducts the CA exams in India?", ["ICAI", "UGC", "NTA", "CBSE"], 0, "The Institute of Chartered Accountants of India runs CA exams."],
      ]],
      task: ["Make a monthly budget", "Manage money like an accountant.", [
        "List your (or your family's) typical monthly income and expenses, or make up realistic numbers.",
        "Group expenses into categories (food, travel, school…).",
        "Calculate total spending and savings.",
        "Suggest one way to save more.",
      ]],
    },
    E: {
      quiz: ["Inside accounting", "Tax, audit and reports.", [
        ["What is an audit?", ["An independent check of financial records", "A party", "A type of loan", "A bank account"], 0, "Auditors verify that accounts are true and fair."],
        ["GST in India is a tax on…", ["Goods and services", "Only salaries", "Only land", "Only imports"], 0, "Goods and Services Tax applies to most sales."],
        ["What are the three levels of the CA course?", ["Foundation, Intermediate, Final", "Junior, Senior, Master", "Basic, Pro, Expert", "Level A, B, C"], 0, "CA has Foundation, Intermediate and Final levels plus articleship."],
      ]],
      task: ["Read a simple financial statement", "Understand how companies report money.", [
        "Find a simple profit and loss example online (or use a textbook example).",
        "Identify revenue, expenses and profit.",
        "Write 3 things the statement tells you about the business.",
      ]],
    },
    B: {
      quiz: ["Thinking like a CA", "Accuracy and ethics.", [
        ["A client asks you to hide some income to pay less tax. What do you do?", ["Agree", "Refuse — it's illegal and against professional ethics", "Charge extra", "Ignore it"], 1, "CAs must follow the law and ICAI's code of ethics."],
        ["Why is accuracy so important in accounting?", ["Small errors can lead to wrong decisions, fines or fraud", "It isn't important", "To impress friends", "It makes reports longer"], 0, "Businesses and governments rely on accurate numbers."],
        ["Which skill is most useful for a CA?", ["Attention to detail and analytical thinking", "Painting", "Singing", "Sprinting"], 0, "CAs analyse numbers carefully."],
      ]],
      project: ["Small business accounts", "Prepare simple accounts for a pretend shop.", [
        "Create 15 sample transactions for a month (sales, purchases, rent…).",
        "Record them in a spreadsheet with dates and categories.",
        "Prepare a simple profit and loss summary.",
        "Write 2 suggestions to improve profit.",
      ], "A link to your spreadsheet or a summary of your accounts and suggestions."],
    },
  },

  graphic_designer: {
    F: {
      quiz: ["Design basics", "Elements of visual design.", [
        ["Which colours are 'primary' in traditional colour theory?", ["Red, yellow, blue", "Green, orange, purple", "Black, white, grey", "Pink, brown, gold"], 0, "Red, yellow and blue are the traditional primary colours."],
        ["What does a graphic designer create?", ["Visuals like logos, posters and social media graphics", "Bridges", "Medicines", "Laws"], 0, "Graphic designers communicate ideas visually."],
        ["Why is white (empty) space useful in design?", ["It wastes space", "It makes designs cleaner and easier to read", "It saves ink only", "It hides mistakes"], 1, "White space gives elements room to breathe."],
      ]],
      task: ["Logo hunt", "Study how brands use design.", [
        "Collect 5 logos you like.",
        "For each, note colours, shapes and fonts.",
        "Write what feeling each logo gives (fun, trust, luxury…).",
      ]],
    },
    E: {
      quiz: ["Tools and principles", "How designers work.", [
        ["Which free tool is good for beginners in graphic design?", ["Canva", "Calculator", "Notepad", "File Explorer"], 0, "Canva is easy; professionals also use Adobe tools and Figma."],
        ["What is 'contrast' in design?", ["Difference between elements (e.g. dark text on light background)", "Using one colour only", "Making everything the same size", "Adding more text"], 0, "Contrast creates focus and readability."],
        ["A client brief is…", ["A description of what the client needs", "A short holiday", "An invoice", "A logo"], 0, "Briefs guide what the designer creates."],
      ]],
      task: ["Redesign a poster", "Improve a real design.", [
        "Find a cluttered poster or notice.",
        "Redesign it in Canva or on paper with clear hierarchy (title, details, action).",
        "Compare before and after and list 3 improvements.",
      ]],
    },
    B: {
      quiz: ["Thinking like a designer", "Design for a purpose.", [
        ["Your client doesn't like your first design. What should you do?", ["Argue", "Ask what isn't working and revise", "Quit", "Charge double"], 1, "Feedback and revisions are part of design work."],
        ["What is a portfolio?", ["A collection of your best work", "A bank account", "A school bag", "A software"], 0, "Designers are hired mainly on their portfolio."],
        ["Which matters most in a good design?", ["Communicating the message clearly", "Using every font", "Adding many effects", "Bright colours everywhere"], 0, "Design is about clear communication."],
      ]],
      project: ["Brand kit for a pretend business", "Design a mini brand identity.", [
        "Invent a small business (café, bakery, tuition centre…).",
        "Design a logo, choose 2–3 brand colours and fonts.",
        "Create one social media post using the brand.",
        "Explain your design choices in 4–5 lines.",
      ], "A link to your designs (Canva/Drive) or a description of your brand kit."],
    },
  },

  journalist: {
    F: {
      quiz: ["News basics", "What journalism is.", [
        ["What are the '5 Ws' of a news story?", ["Who, What, When, Where, Why", "Write, Wait, Watch, Walk, Win", "Words, Width, Weight, Wind, Wave", "None"], 0, "The 5 Ws (plus How) cover the key facts."],
        ["Why should journalists check facts?", ["To make stories longer", "To make sure information is true before sharing", "It's optional", "To delay news"], 1, "Accuracy builds trust in journalism."],
        ["Which is a reliable source?", ["An official report or verified expert", "An anonymous forward on WhatsApp", "A rumour", "A meme"], 0, "Reliable sources can be checked and verified."],
      ]],
      task: ["Compare two news reports", "See how the same story is told differently.", [
        "Pick one news event.",
        "Read it from 2 different newspapers or websites.",
        "Note what facts are the same and what's different.",
        "Write which report seemed more balanced and why.",
      ]],
    },
    E: {
      quiz: ["Reporting skills", "Interviews and ethics.", [
        ["What is an 'open-ended' interview question?", ["One that needs a detailed answer, e.g. 'How did you feel?'", "A yes/no question", "A trick question", "A written test"], 0, "Open questions get richer answers."],
        ["What is 'fake news'?", ["False information presented as news", "Old news", "Sports news", "Weather news"], 0, "Journalists help fight misinformation."],
        ["Where can journalists work?", ["Newspapers, TV, radio, websites and podcasts", "Only newspapers", "Only TV", "Only magazines"], 0, "Journalism today spans many media."],
      ]],
      task: ["Interview someone", "Practise a core journalism skill.", [
        "Prepare 6 open-ended questions for someone interesting in your community.",
        "Conduct the interview and take notes (ask permission to record).",
        "Pick the 3 best quotes.",
      ]],
    },
    B: {
      quiz: ["Thinking like a journalist", "Fairness and responsibility.", [
        ["You receive a shocking tip from an unknown source. What do you do?", ["Publish immediately", "Verify it with other reliable sources first", "Ignore all tips", "Make up details"], 1, "Verification comes before publishing."],
        ["Why should a story include different viewpoints?", ["To be fair and balanced", "To make it confusing", "To fill space", "It shouldn't"], 0, "Balance helps readers form their own views."],
        ["What makes a good headline?", ["Clear, accurate and interesting", "Very long", "Misleading but catchy", "All capital letters"], 0, "Headlines must be accurate, not clickbait."],
      ]],
      project: ["Write a news article", "Report a real story from your school or area.", [
        "Pick a local event or issue.",
        "Gather facts and at least one interview quote.",
        "Write a 300–400 word article with a headline (answer the 5 Ws).",
        "Ask someone to check it for accuracy.",
      ], "A link to your article or the article text."],
    },
  },

  lawyer: {
    F: {
      quiz: ["Law basics", "How laws work.", [
        ["What is the supreme law of India?", ["The Constitution of India", "The Income Tax Act", "Parliament's rules", "State laws"], 0, "All laws must follow the Constitution."],
        ["What does a lawyer do?", ["Advises and represents people in legal matters", "Builds roads", "Treats illness", "Designs apps"], 0, "Lawyers help people understand and use the law."],
        ["Which exam is used for admission to top law schools (NLUs) in India?", ["CLAT", "NEET", "JEE", "GATE"], 0, "CLAT is the common law admission test."],
      ]],
      task: ["Know your rights", "Learn about Fundamental Rights.", [
        "Read about the Fundamental Rights in the Indian Constitution.",
        "Pick 3 and explain each in your own words.",
        "Give an everyday example of each right.",
      ]],
    },
    E: {
      quiz: ["Inside the legal system", "Courts and careers.", [
        ["What is the highest court in India?", ["Supreme Court", "High Court", "District Court", "Lok Adalat"], 0, "The Supreme Court is the final court of appeal."],
        ["Which law degree can you start right after Class 12?", ["5-year integrated LLB (e.g. BA LLB)", "LLM", "PhD", "MBA"], 0, "Integrated 5-year LLB programmes start after Class 12."],
        ["Areas of law include…", ["Criminal, corporate, family and cyber law", "Only criminal law", "Only tax law", "None"], 0, "Lawyers often specialise in one area."],
      ]],
      task: ["Follow a real case", "See how the law works in practice.", [
        "Find a famous Indian court case explained simply online.",
        "Write the facts, the question before the court and the decision.",
        "Write whether you agree with the decision and why.",
      ]],
    },
    B: {
      quiz: ["Thinking like a lawyer", "Arguments and evidence.", [
        ["What makes a legal argument strong?", ["Evidence and relevant laws or past judgments", "Shouting", "Long speeches", "Personal opinion only"], 0, "Lawyers build arguments on facts and law."],
        ["Why must lawyers keep client information confidential?", ["Clients need to trust them; it's a professional duty", "To save paper", "It's optional", "To win easily"], 0, "Confidentiality is a core legal ethic."],
        ["Which skill is most important for lawyers?", ["Reading carefully, reasoning and clear communication", "Drawing", "Running", "Cooking"], 0, "Law demands careful reading and persuasive argument."],
      ]],
      project: ["Mock debate brief", "Prepare both sides of a legal question.", [
        "Pick a question, e.g. 'Should mobile phones be allowed in schools?'.",
        "Write 3 arguments for and 3 against, with evidence.",
        "Choose a side and write a 1-minute opening statement.",
      ], "A link to your brief or its text."],
    },
  },

  civil_services_officer: {
    F: {
      quiz: ["Civil services basics", "How government administration works.", [
        ["Which body conducts the Civil Services Examination (IAS, IPS, IFS)?", ["UPSC", "SSC", "NTA", "ICAI"], 0, "The Union Public Service Commission conducts it."],
        ["What does a District Collector (IAS) mainly do?", ["Manages district administration, development and law and order coordination", "Runs a private company", "Teaches in college", "Plays cricket"], 0, "Collectors lead administration at the district level."],
        ["What is the minimum qualification for the UPSC CSE?", ["A graduate degree in any subject", "Only engineering", "Only Class 10", "A PhD"], 0, "Any bachelor's degree is enough to apply."],
      ]],
      task: ["Map your local government", "Learn who runs things around you.", [
        "Find out who your District Collector, MLA and local body head are.",
        "List 3 services your local government provides.",
        "Write one local problem and which office would handle it.",
      ]],
    },
    E: {
      quiz: ["Life in public service", "Exams and responsibilities.", [
        ["What are the three stages of the UPSC CSE?", ["Prelims, Mains, Interview", "Test, Viva, Essay", "Written, Practical, Oral", "Level 1, 2, 3"], 0, "Candidates clear Prelims, then Mains, then the Personality Test."],
        ["Which habit helps most in UPSC preparation?", ["Reading newspapers daily", "Watching only movies", "Skipping current affairs", "Memorising without understanding"], 0, "Current affairs are central to the exam."],
        ["IPS officers mainly work in…", ["Police and law enforcement leadership", "Foreign embassies", "Tax collection only", "Hospitals"], 0, "IPS officers lead police forces."],
      ]],
      task: ["Current affairs week", "Build a key civil services habit.", [
        "Read the national news for 7 days (newspaper or trusted app).",
        "Each day write one important news item in 2 lines.",
        "At the end, pick one issue and write how government could address it.",
      ]],
    },
    B: {
      quiz: ["Thinking like an administrator", "Decisions for the public good.", [
        ["Floods hit a district. What should an administrator do first?", ["Ensure people's safety: rescue, shelter, food and medical help", "Hold a party", "Wait for reports for a week", "Blame the weather"], 0, "Saving lives comes first in disaster management."],
        ["Why is integrity important for civil servants?", ["They handle public money and power for citizens' benefit", "It isn't", "To get promotions only", "To look good"], 0, "Honesty protects public trust."],
        ["Which quality helps most in public service?", ["Empathy and problem-solving", "Avoiding people", "Only memorising facts", "Speed typing"], 0, "Administrators solve real problems for people."],
      ]],
      project: ["Policy proposal", "Suggest a solution to a local problem.", [
        "Pick a local problem (waste, traffic, water, school access).",
        "Research its causes and who is affected.",
        "Propose a solution with steps, cost estimate and responsible office.",
        "Explain how you'd measure success.",
      ], "A link to your proposal or its text."],
    },
  },

  teacher: {
    F: {
      quiz: ["Teaching basics", "What makes a great teacher.", [
        ["What is the main goal of a teacher?", ["Help students understand and learn", "Finish the syllabus fast", "Give hard tests", "Keep the class quiet only"], 0, "Teaching is about learning, not just covering content."],
        ["Which qualification is needed to teach in Indian schools?", ["B.Ed (plus a degree) and often TET/CTET", "Only Class 12", "MBBS", "No qualification"], 0, "A B.Ed and teacher eligibility tests are usually required."],
        ["Students learn best when…", ["They actively take part and ask questions", "They only copy notes", "They never speak", "Lessons are very long"], 0, "Active learning improves understanding."],
      ]],
      task: ["Teach something small", "Try teaching for 10 minutes.", [
        "Pick a topic you know well (a maths trick, a game rule, a recipe).",
        "Teach it to a younger sibling or friend.",
        "Ask them to explain it back to you.",
        "Write what worked and what you'd change.",
      ]],
    },
    E: {
      quiz: ["How teachers work", "Planning and assessment.", [
        ["What is a lesson plan?", ["A plan of what and how you'll teach in a class", "A school timetable", "A report card", "A textbook"], 0, "Lesson plans set goals, activities and checks."],
        ["Why do teachers use different teaching methods?", ["Students learn in different ways", "To confuse students", "To save time only", "No reason"], 0, "Visuals, discussion and practice reach different learners."],
        ["Formative assessment means…", ["Checking understanding during learning (quizzes, questions)", "Only the final exam", "Punishing mistakes", "Grading attendance"], 0, "It helps teachers adjust teaching as they go."],
      ]],
      task: ["Observe a great teacher", "Learn from teachers around you.", [
        "Think of your favourite teacher (or watch a good teaching video).",
        "List 5 things they do that help you learn.",
        "Write which of those you could practise yourself.",
      ]],
    },
    B: {
      quiz: ["Thinking like a teacher", "Handling real classroom situations.", [
        ["A student keeps failing a topic. What should a teacher do?", ["Give up on them", "Find out where they're stuck and try a different explanation", "Shout at them", "Ignore it"], 1, "Good teachers diagnose and adapt."],
        ["How can a teacher make a boring topic interesting?", ["Use real-life examples, stories or activities", "Read the textbook faster", "Give more homework", "Skip it"], 0, "Relevance and activity increase interest."],
        ["Which skill is most important for teachers?", ["Patience and clear communication", "Strictness only", "Fast talking", "Memorising answers"], 0, "Patience and clarity help every student."],
      ]],
      project: ["Plan and teach a mini lesson", "Create a full 15-minute lesson.", [
        "Choose a topic and write a learning goal.",
        "Plan an introduction, an activity and a 3-question check.",
        "Teach it to 2–3 people.",
        "Write how well they learned and what you'd improve.",
      ], "A link to your lesson plan or its text plus your reflection."],
    },
  },

  sports_scientist: {
    F: {
      quiz: ["Sports science basics", "Science behind performance.", [
        ["What does a sports scientist study?", ["How the body performs, recovers and improves in sport", "Only cricket scores", "Stadium construction", "Ticket sales"], 0, "Sports science combines physiology, nutrition and psychology."],
        ["Why is warming up important?", ["It prepares muscles and reduces injury risk", "It wastes time", "It makes you tired", "It's only for professionals"], 0, "Warm-ups raise muscle temperature and flexibility."],
        ["Which nutrient is the body's main energy source during exercise?", ["Carbohydrates", "Vitamins", "Water", "Fibre"], 0, "Carbohydrates are the main fuel for intense activity."],
      ]],
      task: ["Track your fitness", "Measure your own baseline.", [
        "Measure your resting heart rate (count beats for 60 seconds).",
        "Do a simple test: how many push-ups or skips in 1 minute.",
        "Record your results and today's date.",
      ]],
    },
    E: {
      quiz: ["Training and recovery", "How athletes improve.", [
        ["Why is rest important in training?", ["Muscles repair and get stronger during rest", "It isn't", "To get lazy", "Only on holidays"], 0, "Recovery is when the body adapts."],
        ["What does VO2 max measure?", ["The maximum oxygen your body can use during exercise", "Height", "Weight", "Speed of a ball"], 0, "VO2 max indicates aerobic fitness."],
        ["Where do sports scientists work?", ["Teams, sports academies, research labs and fitness centres", "Only schools", "Only hospitals", "Only offices"], 0, "They support athletes at many levels."],
      ]],
      task: ["Two-week training plan", "Plan and try a simple training routine.", [
        "Using your baseline, set one goal (e.g. 5 more push-ups).",
        "Plan 4 short sessions a week for 2 weeks, with rest days.",
        "Do the sessions and log how you feel.",
      ]],
    },
    B: {
      quiz: ["Thinking like a sports scientist", "Evidence-based performance.", [
        ["An athlete's performance drops for weeks. What could be the cause?", ["Overtraining, poor sleep or nutrition", "The weather only", "Their shoes' colour", "Nothing"], 0, "Sports scientists look at training load, sleep and diet."],
        ["How do sports scientists decide what works?", ["By measuring and comparing data", "By guessing", "By copying celebrities", "By luck"], 0, "Data guides training decisions."],
        ["Which subjects help most in sports science?", ["Biology, physics and physical education", "Only history", "Only languages", "None"], 0, "Physiology and biomechanics rely on science."],
      ]],
      project: ["Fitness improvement report", "Measure the results of your training.", [
        "Repeat your baseline tests after your 2-week plan.",
        "Compare before and after in a table or chart.",
        "Explain what improved and why (or why not).",
        "Suggest your next training goal.",
      ], "A link to your report or the results and explanation."],
    },
  },

  environmental_scientist: {
    F: {
      quiz: ["Environment basics", "How our planet works.", [
        ["What is the main cause of current climate change?", ["Greenhouse gases from burning fossil fuels", "The moon", "Earthquakes", "Too many trees"], 0, "CO₂ and other gases trap heat in the atmosphere."],
        ["Which of these is a renewable energy source?", ["Solar", "Coal", "Petrol", "Natural gas"], 0, "Sunlight is naturally replenished."],
        ["What is biodiversity?", ["The variety of living things in an area", "A type of fuel", "A city", "A chemical"], 0, "Healthy ecosystems need biodiversity."],
      ]],
      task: ["Waste audit", "Measure how much waste your home makes.", [
        "For 3 days, sort and note your household waste: wet, dry, plastic, other.",
        "Estimate which type is largest.",
        "Suggest 2 ways to reduce it.",
      ]],
    },
    E: {
      quiz: ["Studying the environment", "Methods and careers.", [
        ["What does an Air Quality Index (AQI) show?", ["How clean or polluted the air is", "Temperature", "Rainfall", "Wind speed"], 0, "Higher AQI means more pollution."],
        ["Where do environmental scientists work?", ["Government agencies, NGOs, research and companies", "Only zoos", "Only farms", "Only schools"], 0, "Many sectors need environmental expertise."],
        ["What is 'sustainability'?", ["Meeting today's needs without harming future generations", "Using as much as possible", "Building more factories", "Avoiding science"], 0, "Sustainability balances people, planet and economy."],
      ]],
      task: ["Track local air quality", "Collect real environmental data.", [
        "Check the AQI for your city daily for 7 days (CPCB website or a weather app).",
        "Record it in a table with the weather.",
        "Write what patterns you notice.",
      ]],
    },
    B: {
      quiz: ["Thinking like an environmental scientist", "Solutions backed by evidence.", [
        ["A river near a factory has dead fish. What should a scientist do first?", ["Test the water to find the cause", "Blame the fish", "Ignore it", "Post rumours"], 0, "Evidence identifies the pollutant and source."],
        ["Which action reduces carbon emissions the most for a city?", ["Better public transport and clean energy", "Planting one tree", "Painting buildings", "More parking"], 0, "System-level changes have the biggest impact."],
        ["Which subjects matter most for this career?", ["Biology, chemistry, geography and maths", "Only arts", "Only music", "None"], 0, "Environmental science is interdisciplinary."],
      ]],
      project: ["Green action plan", "Design a plan to improve your school or area.", [
        "Pick an issue: waste, water, energy or green cover.",
        "Collect some data about it (counts, photos, measurements).",
        "Propose 3 actions with expected impact.",
        "Make a poster or short presentation.",
      ], "A link to your plan/presentation or its text and data."],
    },
  },

  agricultural_scientist: {
    F: {
      quiz: ["Agriculture basics", "How food is grown.", [
        ["What do plants need to make food by photosynthesis?", ["Sunlight, water and carbon dioxide", "Only soil", "Only fertiliser", "Darkness"], 0, "Photosynthesis uses light, water and CO₂."],
        ["What does an agricultural scientist do?", ["Improves crops, soil and farming methods", "Drives tractors only", "Sells vegetables", "Repairs phones"], 0, "They use science to grow more and better food sustainably."],
        ["Which revolution greatly increased India's food production in the 1960s–70s?", ["Green Revolution", "White Revolution", "Blue Revolution", "Digital Revolution"], 0, "High-yield seeds and irrigation boosted grain output."],
      ]],
      task: ["Grow a plant", "Observe how plants grow.", [
        "Plant a few seeds (e.g. methi, mustard or beans) in a pot.",
        "Water them and keep a daily log for 7 days: height, leaves, changes.",
        "Take photos if you can.",
      ]],
    },
    E: {
      quiz: ["Modern farming", "Science and technology in agriculture.", [
        ["What is crop rotation?", ["Growing different crops in turn on the same land to keep soil healthy", "Spinning plants", "Watering in circles", "Selling crops abroad"], 0, "Rotation improves soil and reduces pests."],
        ["What is drip irrigation?", ["Delivering water directly to plant roots to save water", "Flooding fields", "Rain dancing", "Watering leaves only"], 0, "Drip irrigation can save a lot of water."],
        ["Which degree leads to agricultural science careers?", ["B.Sc Agriculture", "LLB", "MBBS", "B.Com"], 0, "B.Sc (Hons) Agriculture is the common starting degree."],
      ]],
      task: ["Talk to a farmer", "Learn from someone who grows food.", [
        "Talk to a farmer or gardener (or watch an interview with one).",
        "Ask about their crops, biggest challenges and use of technology.",
        "Write 3 problems science could help solve.",
      ]],
    },
    B: {
      quiz: ["Thinking like an agri-scientist", "Experiments for better crops.", [
        ["To test whether a fertiliser helps, you should…", ["Compare plants with and without it, keeping everything else the same", "Use it on all plants", "Guess", "Ask a friend"], 0, "A fair test needs a control group."],
        ["Why is soil testing useful?", ["It shows which nutrients the soil needs", "It changes soil colour", "It's only for gardens", "No reason"], 0, "Soil Health Cards in India guide fertiliser use."],
        ["Which challenge do agricultural scientists work on most today?", ["Growing more food with less water and climate stress", "Making plants purple", "Building malls", "Fixing cars"], 0, "Climate-resilient farming is a key goal."],
      ]],
      project: ["Plant growth experiment", "Run a fair test on plant growth.", [
        "Grow two sets of the same seeds.",
        "Change one thing (sunlight, water amount or fertiliser) for one set.",
        "Measure growth every 2 days for 2 weeks.",
        "Write results and a conclusion.",
      ], "A link to your results/photos or the write-up with your measurements."],
    },
  },
};
