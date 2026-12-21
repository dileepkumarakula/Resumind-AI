import { describe, expect, it } from "vitest";
import { parseAnalysis, parseImprovement, shouldOfferImprovement } from "@/lib/analysis";

describe("improvement offer", () => {
  it("is offered when the ATS score is below 75", () => {
    expect(shouldOfferImprovement(74)).toBe(true);
    expect(shouldOfferImprovement(0)).toBe(true);
  });
  it("is not offered at 75 or above", () => {
    expect(shouldOfferImprovement(75)).toBe(false);
    expect(shouldOfferImprovement(92)).toBe(false);
  });
});

describe("reading the n8n analysis reply", () => {
  it("reads a plain reply", () => {
    const a = parseAnalysis(
      JSON.stringify({
        atsScore: 81,
        matchPercentage: 77,
        matchedSkills: ["React"],
        missingSkills: [],
      }),
    );
    expect(a).toMatchObject({
      source: "live",
      atsScore: 81,
      matchPercentage: 77,
      matchedSkills: ["React"],
    });
  });
  it("reads a reply wrapped the way n8n AI steps wrap it", () => {
    const inner =
      "```json\n" + JSON.stringify({ ats_score: "64", missing_skills: ["SQL"] }) + "\n```";
    const a = parseAnalysis(JSON.stringify([{ output: inner }]));
    expect(a?.atsScore).toBe(64);
    expect(a?.missingSkills).toEqual(["SQL"]);
  });
  it("reads the production webhook analysis fields", () => {
    const a = parseAnalysis(
      JSON.stringify({
        ats_score: 35,
        job_match_percentage: 40,
        professional_summary: "Software Engineer with JavaScript and React experience.",
        matched_skills: ["JavaScript", "React"],
        missing_skills: ["Automated testing"],
        matched_keywords: ["React"],
        missing_keywords: ["Jest"],
        strengths: ["Has the core technical stack."],
        weaknesses: ["No work history listed."],
        improvement_suggestions: ["Add a detailed experience section."],
      }),
    );
    expect(a).toMatchObject({
      source: "live",
      atsScore: 35,
      matchPercentage: 40,
      summary: "Software Engineer with JavaScript and React experience.",
      matchedSkills: ["JavaScript", "React"],
      missingSkills: ["Automated testing"],
      keywords: ["React", "Jest"],
      strengths: ["Has the core technical stack."],
      weaknesses: ["No work history listed."],
      suggestions: ["Add a detailed experience section."],
    });
  });
  it("refuses a reply without a score instead of inventing one", () => {
    expect(parseAnalysis(JSON.stringify({ message: "Workflow was started" }))).toBeNull();
    expect(parseAnalysis("not json")).toBeNull();
  });
});

describe("reading the n8n improvement reply", () => {
  it("reads returned files", () => {
    const i = parseImprovement(
      JSON.stringify({
        docx: { base64: "AAAA", filename: "cv.docx" },
        pdfUrl: "https://x.test/cv.pdf",
        changes: ["a"],
      }),
      "cv",
    );
    expect(i?.docx).toMatchObject({ base64: "AAAA", filename: "cv.docx" });
    expect(i?.pdf?.url).toBe("https://x.test/cv.pdf");
  });
  it("refuses a reply with no improved resume", () => {
    expect(parseImprovement(JSON.stringify({ message: "ok" }), "cv")).toBeNull();
  });
});
