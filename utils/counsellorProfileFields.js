// utils/counsellorProfileFields.js — fixed lists a counsellor picks from (students filter by them).
// The app keeps the same lists in src/constants/profileOptions.ts.

const COUNSELLOR_TYPES = [
  "Career Counsellor",
  "Academic Counsellor",
  "Mental Wellbeing Counsellor",
  "Student Wellness Coach",
  "Psychologist",
  "Educational Consultant",
  "Study Abroad Counsellor",
];

const COUNSELLOR_SPECIALISATIONS = [
  "Career Guidance",
  "Stream & Subject Choice",
  "Exam Stress & Anxiety",
  "College Admissions",
  "Study Abroad Planning",
  "Skill Mapping",
  "Parent-Student Alignment",
];

module.exports = { COUNSELLOR_TYPES, COUNSELLOR_SPECIALISATIONS };
