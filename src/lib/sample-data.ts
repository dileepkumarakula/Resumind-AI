import type { Analysis, Improvement } from "./analysis";

// Example content only. Every screen that shows it carries a "Sample data" label.
export const SAMPLE_JOB_DESCRIPTION = `Senior Frontend Engineer

We are looking for a frontend engineer to build our customer dashboard. You will work with React, TypeScript and Tailwind CSS, write automated tests with Jest and Cypress, improve performance and accessibility (WCAG), and collaborate with designers in Figma. Experience with GraphQL, CI/CD pipelines and mentoring junior engineers is a plus.`;

export const SAMPLE_ANALYSIS: Analysis = {
  source: "sample",
  atsScore: 62,
  matchPercentage: 58,
  summary:
    "A solid frontend profile with clear React experience, but several terms from the job description are missing and most bullet points describe duties rather than results.",
  matchedSkills: ["React", "JavaScript", "HTML & CSS", "REST APIs", "Git", "Agile"],
  missingSkills: ["TypeScript", "Tailwind CSS", "Cypress", "GraphQL", "Accessibility (WCAG)", "CI/CD"],
  keywords: ["customer dashboard", "performance", "automated tests", "mentoring", "Figma", "Jest"],
  strengths: [
    "Four years of continuous React experience in product teams",
    "Clear, single-column layout that applicant tracking systems read well",
    "Education and contact details are complete and easy to find",
  ],
  weaknesses: [
    "Few measurable results — only one bullet point includes a number",
    "Skills section lists tools without showing where they were used",
    "No mention of testing or accessibility, both central to the role",
  ],
  suggestions: [
    "Add TypeScript and Tailwind CSS to the skills section and to at least one project",
    "Rewrite bullet points to start with an action verb and end with a result",
    "Mention automated testing (Jest, Cypress) where you have used it",
    "Add a two-line summary at the top that mirrors the job title",
  ],
};

export const SAMPLE_IMPROVEMENT: Improvement = {
  source: "sample",
  summary:
    "This is an example of what the improvement step returns. Your real resume has not been changed.",
  changes: [
    "Added a short professional summary matching the job title",
    "Rewrote 6 bullet points with action verbs and measurable results",
    "Worked 5 missing keywords into existing experience",
    "Kept the original section order, headings and layout",
  ],
  addedKeywords: ["TypeScript", "Tailwind CSS", "Cypress", "Accessibility (WCAG)", "CI/CD"],
  examples: [
    {
      before: "Responsible for building pages for the customer dashboard.",
      after:
        "Built 14 customer dashboard pages in React and TypeScript, cutting average load time by 38%.",
    },
    {
      before: "Worked on testing.",
      after:
        "Introduced Jest and Cypress automated tests, raising coverage from 22% to 81% across the checkout flow.",
    },
  ],
  improvedText: "",
};
