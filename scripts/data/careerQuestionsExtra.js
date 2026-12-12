// scripts/data/careerQuestionsExtra.js
// Extra knowledge-check questions for the original careers so every career has three.
const q = (questionIndex, questionText, options, correctAnswerIndex, explanation) => ({ questionIndex, questionText, options, correctAnswerIndex, explanation });

module.exports = {
  software_engineer: [
    q(1, "What is a 'bug' in software?", ["A virus that infects computers", "A mistake in code that makes a program behave wrongly", "A feature request", "A type of computer hardware"], 1, "A bug is an error in the code; finding and fixing bugs (debugging) is a daily part of the job."),
    q(2, "Why do software teams use Git?", ["To design logos", "To track code changes and work together safely", "To speed up the internet", "To store passwords"], 1, "Git keeps the history of every change and lets many developers work on the same code."),
  ],
  ai_researcher: [
    q(1, "How does a machine learning model usually 'learn'?", ["By being told every rule by hand", "From examples in data", "By copying other apps", "It cannot learn"], 1, "ML models find patterns from large sets of examples (training data)."),
    q(2, "A model trained only on photos of cats and dogs is shown a photo of a horse. What is likely?", ["It will correctly say 'horse'", "It will guess cat or dog, because it never learned horses", "It will refuse to run", "It will delete the photo"], 1, "Models only know what their training data covered — good data matters."),
  ],
  data_scientist: [
    q(1, "Test scores: 60, 70, 80, 90, 100. What is the average (mean)?", ["70", "80", "90", "75"], 1, "Mean = (60+70+80+90+100) ÷ 5 = 80."),
    q(2, "Which chart is best for showing how sales changed month by month?", ["Pie chart", "Line chart", "Word cloud", "Table of contents"], 1, "Line charts show trends over time clearly."),
  ],
  product_manager: [
    q(1, "Users keep asking for a feature, but your team has limited time. What should a product manager do first?", ["Build every request immediately", "Understand the problem behind the request and its impact", "Ignore users", "Ask the team to work weekends"], 1, "PMs prioritise by understanding user problems and impact, not just requests."),
    q(2, "What is an MVP (Minimum Viable Product)?", ["The most expensive version", "The simplest version that lets you test the idea with real users", "A finished product with every feature", "A marketing slogan"], 1, "An MVP tests whether the idea works before investing in everything."),
  ],
  business_analyst: [
    q(1, "Sales dropped 20% last month. What should an analyst do first?", ["Guess a reason", "Look at the data to find where and why it dropped", "Fire the sales team", "Wait and hope"], 1, "Analysts use data to find causes before recommending solutions."),
    q(2, "A product costs ₹200 to make and sells for ₹300. What is the profit per unit?", ["₹500", "₹100", "₹300", "₹200"], 1, "Profit per unit = ₹300 − ₹200 = ₹100."),
  ],
  ux_designer: [
    q(1, "What is the best way to know if an app screen is easy to use?", ["Ask only your friends if they like the colours", "Watch real users try to complete tasks", "Add more buttons", "Make the text smaller"], 1, "Usability testing with real users shows where they get confused."),
    q(2, "Why is good colour contrast important in an app?", ["It looks trendy", "It helps everyone, including people with low vision, read the text", "It makes the app load faster", "It is not important"], 1, "Contrast is a key accessibility rule so content is readable for all users."),
  ],
};
