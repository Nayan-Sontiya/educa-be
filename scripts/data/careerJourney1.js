// scripts/data/careerJourney1.js — starter Career Journey content (part 1 of 2).
// Per career and stage (F = Foundation, E = Explorer, B = Builder):
//   quiz:    [title, objective, [[question, [options], correctIndex, explanation], ...]]
//   task:    [title, objective, [steps]]
//   project: [title, objective, [steps], what to submit]

module.exports = {
  software_engineer: {
    F: {
      quiz: ["How programs think", "Check the basic ideas every programmer uses.", [
        ["What is an algorithm?", ["A type of computer virus", "A step-by-step set of instructions to solve a problem", "A programming language", "A computer's memory chip"], 1, "An algorithm is a clear sequence of steps. Code is how we write it for a computer."],
        ["What does a 'loop' do in a program?", ["Deletes data", "Connects to the internet", "Repeats a set of instructions", "Stops the program"], 2, "Loops repeat instructions, e.g. 'for each student, print the name'."],
        ["Which of these is a programming language?", ["Python", "Chrome", "Windows", "Excel"], 0, "Python is a popular language; Chrome is a browser and Windows an operating system."],
      ]],
      task: ["Write your first algorithm", "Write step-by-step instructions for an everyday job, like a computer would need them.", [
        "Pick a daily activity, e.g. making tea or packing your school bag.",
        "Write every step in order, as simply as possible (aim for 8–12 steps).",
        "Add at least one decision, e.g. 'If there is no milk, then…'.",
        "Ask a friend to follow your steps exactly and note where they got confused.",
      ]],
    },
    E: {
      quiz: ["Inside a software team", "Learn how real software gets built.", [
        ["What is 'debugging'?", ["Writing new features", "Finding and fixing errors in code", "Designing the logo", "Selling the software"], 1, "A bug is an error; debugging is finding and fixing it."],
        ["What is Git mainly used for?", ["Tracking changes to code and working together", "Drawing app screens", "Testing internet speed", "Storing photos"], 0, "Git keeps the history of code changes so teams can collaborate safely."],
        ["Which part of an app runs on the server?", ["The colours of buttons", "The backend that stores and processes data", "The phone's screen brightness", "The app icon"], 1, "The backend handles data, logins and logic; the frontend is what users see."],
      ]],
      task: ["Try coding for 30 minutes", "Get a real feel for programming with a free beginner exercise.", [
        "Open a free beginner platform (e.g. Scratch, Code.org or an online Python editor).",
        "Complete one beginner exercise or build a tiny program (e.g. print a times table).",
        "Change something in it and see what happens.",
        "Write 3 lines: what you built, what was hard, and whether you enjoyed it.",
      ]],
    },
    B: {
      quiz: ["Thinking like an engineer", "Problem-solving questions engineers face every day.", [
        ["An app is slow when many users open it. What is a sensible first step?", ["Delete the app", "Measure which part is slow before changing anything", "Buy a new laptop", "Change the app colours"], 1, "Engineers measure first, so they fix the real bottleneck."],
        ["Why do engineers write automated tests?", ["To make code longer", "To check code still works after changes", "To slow down releases", "To replace designers"], 1, "Tests catch mistakes early when code changes."],
        ["What is the best way to solve a big programming problem?", ["Write all the code at once", "Break it into small parts and solve them one by one", "Copy random code online", "Wait for someone else"], 1, "Decomposition—breaking a problem into parts—is a core engineering skill."],
      ]],
      project: ["Build a mini calculator or quiz app", "Create a small working program from start to finish.", [
        "Choose: a calculator (add, subtract, multiply, divide) or a 5-question quiz.",
        "Plan the steps on paper first (inputs, decisions, outputs).",
        "Build it in Scratch, Python or any tool you like.",
        "Test it with wrong inputs too, and fix what breaks.",
      ], "A link to your project (Scratch/Replit/GitHub/Drive) or a short description of what it does and what you learned."],
    },
  },

  ai_researcher: {
    F: {
      quiz: ["What is AI?", "The basic ideas behind artificial intelligence.", [
        ["What does 'machine learning' mean?", ["Machines building other machines", "Computers learning patterns from data instead of fixed rules", "Robots doing exercise", "Fixing broken computers"], 1, "In machine learning, a model learns patterns from examples (data)."],
        ["Which is an everyday example of AI?", ["A calculator adding numbers", "Video suggestions on YouTube", "A light switch", "A paper notebook"], 1, "Recommendations learn from what you and others watch."],
        ["Why does an AI model need lots of data?", ["To fill up storage", "To learn reliable patterns from many examples", "To look impressive", "It doesn't need data"], 1, "More varied examples help a model generalise to new cases."],
      ]],
      task: ["Spot AI around you", "Notice where AI already shapes your day.", [
        "For one day, list every app or device you use that might use AI (maps, voice assistants, filters…).",
        "For 3 of them, write what data they probably learn from.",
        "Write one way each could make a mistake or be unfair.",
      ]],
    },
    E: {
      quiz: ["How AI learns", "Training, testing and fairness.", [
        ["Why do researchers keep some data aside as a 'test set'?", ["To save money", "To check the model on examples it has never seen", "To delete it later", "To make training faster"], 1, "Testing on unseen data shows whether the model really learned."],
        ["What is 'bias' in an AI model?", ["A model that runs fast", "Unfair results caused by unbalanced or skewed data", "A type of chip", "A coding language"], 1, "If training data under-represents a group, the model can treat them unfairly."],
        ["What does an AI researcher mainly do?", ["Repairs phones", "Designs and tests new ways for machines to learn", "Sells laptops", "Only writes reports"], 1, "Researchers invent and evaluate new methods, then publish findings."],
      ]],
      task: ["Train a tiny model", "Teach a computer to recognise something using a free no-code tool.", [
        "Open Google's Teachable Machine (free, in the browser).",
        "Create 2–3 classes (e.g. thumbs up / thumbs down) and record examples.",
        "Train the model and test it with new examples.",
        "Write what made it more or less accurate.",
      ]],
    },
    B: {
      quiz: ["Thinking like a researcher", "Experiments, evidence and responsibility.", [
        ["Your model is 99% accurate on training data but 60% on new data. What is likely happening?", ["It is perfect", "It memorised the training data (overfitting)", "The computer is broken", "Accuracy doesn't matter"], 1, "Overfitting means the model learned the examples, not the general pattern."],
        ["What makes a research result trustworthy?", ["It is shared on social media", "It can be repeated by others and is tested fairly", "It uses big words", "It was done quickly"], 1, "Reproducible, fairly tested results build trust in science."],
        ["Which subject helps most in AI research?", ["Mathematics (statistics, linear algebra)", "Only drawing", "Only history", "None"], 0, "Maths is the language of machine learning."],
      ]],
      project: ["Mini AI experiment report", "Run a small experiment with your trained model and report it like a researcher.", [
        "Use your Teachable Machine model (or build a new one).",
        "Change one thing: number of examples, lighting or background.",
        "Record accuracy before and after (test 10 times each).",
        "Write a short report: question, method, results, conclusion.",
      ], "A link to your report (Docs/Drive) or the report text with your results table."],
    },
  },

  data_scientist: {
    F: {
      quiz: ["Data basics", "What data is and why it matters.", [
        ["What is 'data'?", ["Only numbers in Excel", "Facts and records, like numbers, text or images, that can be analysed", "A type of computer", "An app"], 1, "Data is any recorded information we can study."],
        ["The average of 4, 6 and 8 is…", ["5", "6", "7", "18"], 1, "(4 + 6 + 8) ÷ 3 = 6."],
        ["Which chart is best to show change over time?", ["Line chart", "Pie chart", "Word cloud", "Table of names"], 0, "Line charts show trends over time clearly."],
      ]],
      task: ["Collect your own data", "Gather a small dataset about your daily life.", [
        "Pick a question, e.g. 'How many hours do I spend on my phone each day?'.",
        "Record the data for 5–7 days in a table.",
        "Calculate the average, highest and lowest values.",
        "Write one surprising thing you noticed.",
      ]],
    },
    E: {
      quiz: ["From data to insight", "How data scientists find answers.", [
        ["Ice cream sales and sunburns both rise in summer. Does ice cream cause sunburn?", ["Yes", "No — both are caused by hot, sunny weather", "Only on weekends", "Only in India"], 1, "Correlation is not causation; a third factor (sunny weather) drives both."],
        ["What is 'data cleaning'?", ["Deleting all data", "Fixing missing, wrong or duplicate records before analysis", "Washing the computer", "Making charts colourful"], 1, "Real data is messy; cleaning makes results reliable."],
        ["Which tool do data scientists commonly use?", ["Python with libraries like pandas", "MS Paint", "A music player", "A web browser only"], 0, "Python (pandas, NumPy) and SQL are everyday tools."],
      ]],
      task: ["Make your first chart", "Turn your collected data into a clear chart.", [
        "Enter your daily data into Google Sheets or Excel.",
        "Create a line or bar chart.",
        "Give it a clear title and labelled axes.",
        "Write 2 sentences explaining what the chart shows.",
      ]],
    },
    B: {
      quiz: ["Thinking like a data scientist", "Asking good questions of data.", [
        ["A survey of only 5 people says 100% love a product. What's the problem?", ["Nothing", "The sample is too small to trust", "Surveys are illegal", "Too many people were asked"], 1, "Small samples can give misleading results."],
        ["Why do companies hire data scientists?", ["To decorate offices", "To make better decisions using evidence from data", "To fix printers", "To answer phones"], 1, "Data-driven decisions reduce guesswork."],
        ["What should a good data story include?", ["Only numbers", "A question, evidence (charts) and a clear conclusion", "Random facts", "As many charts as possible"], 1, "Good analysis answers a question clearly."],
      ]],
      project: ["Class survey analysis", "Run a small survey and present the findings.", [
        "Write 3–5 questions (e.g. favourite subject, study hours, sleep time).",
        "Collect answers from at least 15 people.",
        "Clean the data and make 2 charts.",
        "Write 3 findings and one recommendation.",
      ], "A link to your sheet/report or a summary of your questions, charts and findings."],
    },
  },

  product_manager: {
    F: {
      quiz: ["What product managers do", "The role in simple terms.", [
        ["What is the main job of a product manager?", ["Writing all the code", "Deciding what to build and why, based on user needs", "Cleaning the office", "Only selling the product"], 1, "PMs connect users, business goals and the team building the product."],
        ["What is a 'user need'?", ["A problem or goal that users have", "A software bug", "A company's logo", "A server"], 0, "Great products start from real user problems."],
        ["Who does a PM work with most?", ["Only customers", "Engineers, designers and business teams", "Nobody", "Only the CEO"], 1, "PMs coordinate across many teams."],
      ]],
      task: ["Find a problem worth solving", "Spot a real problem around you.", [
        "Talk to 3 people (family, friends) about a daily frustration.",
        "Write each problem in one sentence: 'Who' has 'what problem' 'when'.",
        "Pick the problem that affects the most people.",
        "Explain why you picked it.",
      ]],
    },
    E: {
      quiz: ["Building the right thing", "Prioritising and measuring.", [
        ["You have 10 feature ideas but time for 2. What should you do?", ["Pick randomly", "Prioritise by user value and effort", "Build all 10 badly", "Build none"], 1, "PMs weigh impact against effort to choose."],
        ["What is an MVP?", ["Most Valuable Player", "Minimum Viable Product — the simplest version to test an idea", "A marketing video", "A payment method"], 1, "An MVP tests an idea quickly with real users."],
        ["How can a PM know if a feature worked?", ["By guessing", "By tracking metrics like usage and user feedback", "By asking only the team", "It is impossible"], 1, "Metrics and feedback show real impact."],
      ]],
      task: ["Review an app you use", "Think like a PM about a real product.", [
        "Pick an app you use daily.",
        "Write: who it's for, what problem it solves, and its main features.",
        "List 2 things that annoy you about it.",
        "Suggest one improvement and how you'd measure if it worked.",
      ]],
    },
    B: {
      quiz: ["Thinking like a PM", "Trade-offs and decisions.", [
        ["Users ask for a feature that would take 6 months. What's a good PM response?", ["Say yes immediately", "Understand the underlying need and look for a simpler way to solve it", "Ignore users", "Cancel the product"], 1, "PMs dig into the 'why' behind requests."],
        ["What is a product roadmap?", ["A map of the office", "A plan showing what will be built and when", "A list of employees", "A GPS app"], 1, "Roadmaps communicate priorities over time."],
        ["Which skill matters most for a PM?", ["Communication and decision-making", "Only drawing", "Typing speed", "Memorising code"], 0, "PMs align people and make clear decisions."],
      ]],
      project: ["Design a product idea", "Turn your problem into a simple product plan.", [
        "Use the problem you found in Foundation.",
        "Describe the user, the problem and your solution in one page.",
        "List the 3 MVP features and what you'd leave out.",
        "Sketch 2–3 screens on paper or in a free tool.",
      ], "A link to your one-page plan and sketches, or a written summary of the product idea."],
    },
  },

  business_analyst: {
    F: {
      quiz: ["Business basics", "How organisations work.", [
        ["Profit is…", ["Total sales only", "Revenue minus costs", "Money borrowed", "Number of employees"], 1, "Profit = revenue − costs."],
        ["What does a business analyst mainly do?", ["Analyse processes and data to help a business improve", "Design logos", "Deliver parcels", "Teach school"], 0, "BAs find problems and recommend improvements."],
        ["A shop sells 100 pens at ₹10 each and spends ₹600. Its profit is…", ["₹1,000", "₹600", "₹400", "₹100"], 2, "₹1,000 revenue − ₹600 costs = ₹400."],
      ]],
      task: ["Map a process", "Understand how a real process works step by step.", [
        "Pick a process, e.g. ordering food at a canteen or getting a library book.",
        "Draw each step as a box with arrows (a flowchart).",
        "Mark where people wait or things go wrong.",
        "Suggest one change to make it faster.",
      ]],
    },
    E: {
      quiz: ["Analysing problems", "Finding root causes.", [
        ["Customer complaints doubled last month. What should a BA do first?", ["Fire staff", "Collect data on what the complaints are about", "Ignore it", "Lower prices"], 1, "Data reveals the real cause before acting."],
        ["What is a 'requirement'?", ["A description of what a system or process must do", "A job application", "A tax form", "A bank loan"], 0, "BAs write clear requirements so teams build the right thing."],
        ["Which tool do BAs use often?", ["Spreadsheets like Excel", "Paintbrushes", "Microscopes", "Stethoscopes"], 0, "Excel, SQL and dashboards are common BA tools."],
      ]],
      task: ["Analyse a small business", "Look at a local shop like an analyst.", [
        "Visit or think about a local shop.",
        "List its main costs and sources of income.",
        "Identify one problem (e.g. long queues, unsold stock).",
        "Write 2 possible solutions with pros and cons.",
      ]],
    },
    B: {
      quiz: ["Thinking like a BA", "Recommendations backed by evidence.", [
        ["A good recommendation should be…", ["Based on opinion", "Backed by data and clear about costs and benefits", "As long as possible", "Secret"], 1, "Evidence and clarity make recommendations useful."],
        ["What is a KPI?", ["Key Performance Indicator — a number that tracks success", "A type of computer", "A government form", "A shop name"], 0, "KPIs like sales per day show performance."],
        ["Why do BAs talk to many people in a company?", ["To gossip", "To understand needs and problems from every side", "To avoid work", "They don't"], 1, "Stakeholder interviews give the full picture."],
      ]],
      project: ["Improvement proposal", "Write a short proposal to improve a real process.", [
        "Use the process or shop you studied.",
        "State the problem with any numbers you have.",
        "Propose a solution, its cost and its benefit.",
        "Suggest one KPI to measure success.",
      ], "A link to your proposal or the proposal text (1 page)."],
    },
  },

  ux_designer: {
    F: {
      quiz: ["What is UX?", "Designing for people.", [
        ["UX stands for…", ["User Experience", "Universal Exchange", "Unique X-ray", "Upload Extra"], 0, "UX is how it feels to use a product."],
        ["What is the main goal of UX design?", ["Make products easy and pleasant to use", "Use as many colours as possible", "Add more buttons", "Make apps load slower"], 0, "Good UX helps users reach their goals easily."],
        ["A button that is hard to find is a problem of…", ["Usability", "Electricity", "Marketing", "Accounting"], 0, "Usability is about how easily people can use something."],
      ]],
      task: ["Spot good and bad design", "Notice design in everyday things.", [
        "Find 2 well-designed things (apps, signs, products) and 2 confusing ones.",
        "For each, write what makes it easy or hard to use.",
        "Take photos or screenshots if you can.",
      ]],
    },
    E: {
      quiz: ["The design process", "Research, sketch, test.", [
        ["Why do UX designers interview users?", ["To sell to them", "To understand their needs and problems", "To fill time", "To check their homework"], 1, "Research grounds designs in real needs."],
        ["What is a wireframe?", ["A simple sketch of a screen's layout", "A metal frame", "A type of font", "A final coloured design"], 0, "Wireframes plan layout before visual details."],
        ["After designing, what should you do?", ["Launch immediately", "Test it with real users and improve", "Hide it", "Delete it"], 1, "Testing reveals problems designers can't see."],
      ]],
      task: ["Sketch a better screen", "Redesign a screen from an app you use.", [
        "Pick one confusing screen from an app.",
        "Sketch a better layout on paper (wireframe).",
        "Show it to 2 people and ask them to find something on it.",
        "Note what they found easy or hard.",
      ]],
    },
    B: {
      quiz: ["Thinking like a designer", "Design decisions.", [
        ["Light grey text on a white background is a problem because…", ["It's too colourful", "It's hard to read, especially for people with weak eyesight", "It loads slowly", "It's illegal"], 1, "Good contrast is key to accessibility."],
        ["Which free tool is popular for UI design?", ["Figma", "Calculator", "Notepad", "VLC"], 0, "Figma is widely used for designing and prototyping."],
        ["What is a prototype?", ["A clickable model of a design used for testing", "The final app in the store", "A printed poster", "A database"], 0, "Prototypes let you test ideas before building."],
      ]],
      project: ["Design a mini app", "Design 3 screens for a simple app idea.", [
        "Pick an idea, e.g. a homework tracker or water reminder.",
        "Sketch the user flow (which screen leads to which).",
        "Design 3 screens in Figma or on paper.",
        "Test with 2 people and list the changes you made.",
      ], "A link to your Figma file/photos or a description of your screens and test results."],
    },
  },

  cyber_security_specialist: {
    F: {
      quiz: ["Staying safe online", "Security basics everyone should know.", [
        ["Which password is strongest?", ["123456", "password", "My$tudyDesk_2026!", "yourname"], 2, "Long passwords mixing letters, numbers and symbols are much harder to guess."],
        ["What is 'phishing'?", ["A fishing hobby", "Tricking people into giving passwords or data through fake messages", "A type of antivirus", "Fast internet"], 1, "Phishing messages pretend to be trusted senders."],
        ["What does two-factor authentication add?", ["A second check, like an OTP, besides your password", "Faster login", "A new email", "Free storage"], 0, "Even if a password leaks, the second factor protects the account."],
      ]],
      task: ["Secure your own accounts", "Do a quick security check-up.", [
        "List the online accounts you use.",
        "Turn on two-factor authentication on at least one.",
        "Check that important accounts use different passwords.",
        "Write what you changed (never write the passwords themselves).",
      ]],
    },
    E: {
      quiz: ["How attacks work", "Threats and defences.", [
        ["What is malware?", ["Software designed to harm or steal from a device", "A broken charger", "A slow Wi-Fi", "A game"], 0, "Viruses, ransomware and spyware are types of malware."],
        ["Why should software be updated regularly?", ["To change colours", "Updates fix security holes attackers could use", "To use more storage", "No reason"], 1, "Many attacks exploit old, unpatched software."],
        ["What does a firewall do?", ["Puts out fires", "Blocks unwanted network traffic", "Speeds up games", "Prints documents"], 1, "Firewalls filter traffic in and out of a network."],
      ]],
      task: ["Spot the phishing", "Train your eye to catch fake messages.", [
        "Find 3 examples of scam messages (online examples or ones you've received).",
        "For each, list the warning signs (urgency, odd links, spelling mistakes).",
        "Write a 5-point guide to help your family spot scams.",
      ]],
    },
    B: {
      quiz: ["Thinking like a defender", "Responding to incidents.", [
        ["Your friend clicked a suspicious link and entered their password. First step?", ["Do nothing", "Change the password immediately and enable 2FA", "Delete the browser", "Post about it"], 1, "Act fast to lock the attacker out."],
        ["What is 'ethical hacking'?", ["Hacking for fun", "Testing systems with permission to find weaknesses before criminals do", "Stealing data", "Breaking phones"], 1, "Ethical hackers help organisations fix weaknesses."],
        ["Which skill helps most in cyber security?", ["Understanding networks and how systems work", "Drawing", "Singing", "Cooking"], 0, "Networks, operating systems and curiosity are key."],
      ]],
      project: ["Family cyber safety guide", "Create a guide that helps others stay safe online.", [
        "Cover passwords, 2FA, phishing and safe downloads.",
        "Use simple words and examples.",
        "Make it a poster, slides or a short document.",
        "Share it with your family and note one question they asked.",
      ], "A link to your guide or a summary of its main points."],
    },
  },

  research_scientist: {
    F: {
      quiz: ["The scientific method", "How scientists find answers.", [
        ["What is a hypothesis?", ["A proven fact", "A testable prediction", "A lab instrument", "A final report"], 1, "Scientists test hypotheses with experiments."],
        ["In an experiment, what should you change?", ["Everything at once", "Only one variable at a time", "Nothing", "The result"], 1, "Changing one variable shows what caused the effect."],
        ["Why do scientists repeat experiments?", ["To waste time", "To check results are reliable", "To use more materials", "Because they forget"], 1, "Repeating confirms results aren't a fluke."],
      ]],
      task: ["Ask a scientific question", "Turn curiosity into a testable question.", [
        "Write 5 'why' or 'what if' questions about the world around you.",
        "Pick one you could test at home (e.g. 'Do plants grow faster with music?').",
        "Write your hypothesis and what you'd measure.",
      ]],
    },
    E: {
      quiz: ["Life in research", "How research works.", [
        ["What is a 'control group'?", ["A group that receives no treatment, used for comparison", "The lab manager", "A security team", "The winners"], 0, "Controls show what happens without the change."],
        ["Where do scientists share their findings?", ["Only on social media", "In peer-reviewed journals and conferences", "In secret", "On TV ads"], 1, "Peer review checks the quality of research."],
        ["Which Indian organisation is known for space research?", ["ISRO", "RBI", "BCCI", "IRCTC"], 0, "ISRO runs India's space programme."],
      ]],
      task: ["Read about a scientist", "Learn how a real scientist works.", [
        "Pick a scientist (e.g. C.V. Raman, Tessy Thomas, Marie Curie).",
        "Find out what question they worked on and how they tested it.",
        "Write 5 facts and one lesson you learned from their career.",
      ]],
    },
    B: {
      quiz: ["Thinking like a scientist", "Evidence and conclusions.", [
        ["Your result doesn't match your hypothesis. What does a good scientist do?", ["Hide the result", "Report it honestly and think about why", "Change the data", "Stop doing science"], 1, "Unexpected results often lead to discoveries."],
        ["What makes a measurement fair?", ["Using the same method and tools each time", "Guessing quickly", "Changing tools each time", "Measuring only once"], 0, "Consistent methods make comparisons fair."],
        ["Which subjects matter most for research science?", ["Physics, Chemistry, Biology and Maths", "Only languages", "Only arts", "None"], 0, "Strong science and maths foundations are essential."],
      ]],
      project: ["Home experiment", "Run a real experiment and write it up.", [
        "Use your hypothesis from Foundation (or a new one).",
        "Plan the method: what you change, what you keep the same, what you measure.",
        "Run it at least 3 times and record results in a table.",
        "Write the conclusion and what you'd improve.",
      ], "A link to your experiment write-up/photos or the write-up text with results."],
    },
  },

  doctor: {
    F: {
      quiz: ["The human body", "Biology basics for medicine.", [
        ["Which organ pumps blood around the body?", ["Lungs", "Heart", "Liver", "Kidney"], 1, "The heart pumps blood through blood vessels."],
        ["What is a normal human body temperature?", ["About 37°C", "About 25°C", "About 45°C", "About 30°C"], 0, "Normal body temperature is around 37°C (98.6°F)."],
        ["Which exam is used for MBBS admission in India?", ["JEE", "NEET", "CLAT", "CAT"], 1, "NEET-UG is the entrance exam for MBBS."],
      ]],
      task: ["Learn first aid basics", "Learn skills that can help in an emergency.", [
        "Learn how to treat a small cut and a minor burn (from a trusted source like Red Cross).",
        "Find the emergency number for ambulances in your area (108/112 in India).",
        "Check if your home has a first-aid kit and list what's inside.",
        "Write 3 things you learned.",
      ]],
    },
    E: {
      quiz: ["A doctor's day", "How doctors work.", [
        ["What does a doctor do first when a patient arrives?", ["Prescribe medicine immediately", "Listen to symptoms and examine the patient", "Send them home", "Do surgery"], 1, "Diagnosis starts with history and examination."],
        ["How many years does MBBS take in India (including internship)?", ["2 years", "About 5.5 years", "10 years", "1 year"], 1, "MBBS is about 4.5 years of study plus a 1-year internship."],
        ["Which quality matters most for doctors?", ["Empathy and careful attention", "Speed only", "Good handwriting", "Loud voice"], 0, "Patients need doctors who listen and care."],
      ]],
      task: ["Talk to a healthcare worker", "Learn from someone who works in healthcare.", [
        "Talk to a doctor, nurse or pharmacist you know (or watch an interview with one).",
        "Ask: what do they do daily, what's hard, what's rewarding?",
        "Write their answers and whether it changed how you see the career.",
      ]],
    },
    B: {
      quiz: ["Thinking like a doctor", "Health decisions.", [
        ["Why shouldn't people take antibiotics for a common cold?", ["Antibiotics don't work on viruses, and overuse creates resistant bacteria", "They taste bad", "They are too cheap", "They make you sleepy"], 0, "Colds are viral; misuse of antibiotics causes resistance."],
        ["What is 'preventive' healthcare?", ["Treating serious illness only", "Stopping disease before it starts, e.g. vaccines and healthy habits", "Expensive surgery", "Ignoring symptoms"], 1, "Prevention keeps people healthy and reduces costs."],
        ["A doctor isn't sure about a diagnosis. What's the right step?", ["Guess", "Order tests or consult a specialist", "Ignore it", "Tell the patient to leave"], 1, "Good doctors seek more evidence when unsure."],
      ]],
      project: ["Health awareness poster", "Create something that helps people stay healthy.", [
        "Pick a topic: handwashing, dengue prevention, healthy diet or sleep.",
        "Research 5 accurate facts from trusted sources (WHO, government health sites).",
        "Make a poster or short presentation.",
        "Share it with your class or family.",
      ], "A link to your poster/presentation or its text and sources."],
    },
  },

  psychologist: {
    F: {
      quiz: ["Understanding the mind", "Psychology basics.", [
        ["Psychology is the study of…", ["Rocks", "The mind and behaviour", "Stars", "Machines"], 1, "Psychologists study how people think, feel and act."],
        ["Which of these is a healthy way to handle stress?", ["Talking to someone you trust", "Skipping sleep", "Ignoring it completely", "Shouting at others"], 0, "Sharing feelings and asking for support helps manage stress."],
        ["Is a psychologist the same as a psychiatrist?", ["Yes, exactly the same", "No — psychiatrists are medical doctors who can prescribe medicine", "Psychologists are surgeons", "Neither exists"], 1, "Psychologists use therapy and assessment; psychiatrists are MDs."],
      ]],
      task: ["Mood journal", "Observe your own thoughts and feelings.", [
        "For 5 days, write your mood once a day (1–5) and what affected it.",
        "Look for patterns (sleep, exams, friends, exercise).",
        "Write one thing that reliably improves your mood.",
      ]],
    },
    E: {
      quiz: ["How psychologists help", "Methods and ethics.", [
        ["What is 'active listening'?", ["Waiting for your turn to talk", "Fully focusing on and understanding the speaker", "Listening to music", "Interrupting often"], 1, "Active listening is a core counselling skill."],
        ["Why is confidentiality important in counselling?", ["It isn't", "Clients need to trust that what they share stays private", "To keep files neat", "To save paper"], 1, "Trust lets clients speak openly."],
        ["Where do psychologists work?", ["Schools, hospitals, companies and private practice", "Only in prisons", "Only online", "Only in labs"], 0, "Psychology has many fields: clinical, school, organisational and more."],
      ]],
      task: ["Practise active listening", "Try a real counselling skill.", [
        "Have a 10-minute conversation where you mostly listen.",
        "Summarise back what the person said ('So you feel…').",
        "Ask how it felt to be listened to that way.",
        "Write what was easy and hard for you.",
      ]],
    },
    B: {
      quiz: ["Thinking like a psychologist", "Empathy and evidence.", [
        ["A friend says they feel hopeless for weeks. What should you do?", ["Tell them to cheer up", "Listen and encourage them to talk to a trusted adult or professional", "Ignore it", "Post about it"], 1, "Persistent hopelessness needs support from trusted adults or professionals."],
        ["How do psychologists test ideas about behaviour?", ["By guessing", "Through careful studies and experiments", "By reading horoscopes", "They don't"], 1, "Psychology is a science based on research."],
        ["Which path leads to becoming a clinical psychologist in India?", ["BA/BSc Psychology → MA/MSc → MPhil/PsyD in Clinical Psychology (RCI-recognised)", "Only a 3-month course", "MBBS only", "No study needed"], 0, "Clinical practice needs RCI-recognised advanced training."],
      ]],
      project: ["Stress-busting guide for students", "Create a helpful, evidence-based guide.", [
        "Research 5 proven ways to manage exam stress.",
        "Survey 5 classmates about what stresses them.",
        "Create a one-page guide or short slides with tips.",
        "Include where students can find help.",
      ], "A link to your guide or its content."],
    },
  },
};
