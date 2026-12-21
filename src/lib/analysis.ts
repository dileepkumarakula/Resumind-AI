// Shapes shared by every screen, plus the tolerant readers that turn whatever
// the n8n workflow answers into those shapes. Browser-safe: no server imports.

export type ResultSource = "live" | "sample";

export interface Analysis {
  source: ResultSource;
  atsScore: number;
  matchPercentage: number;
  summary: string;
  recommendation?: string;
  matchedSkills: string[];
  missingSkills: string[];
  keywords: string[];
  strengths: string[];
  weaknesses: string[];
  suggestions: string[];
}

export interface FileRef {
  filename: string;
  mime: string;
  base64?: string;
  url?: string;
}

export interface Improvement {
  source: ResultSource;
  summary: string;
  changes: string[];
  addedKeywords: string[];
  examples: { before: string; after: string }[];
  improvedText: string;
  candidateName?: string;
  targetRole?: string;
  docx?: FileRef;
  pdf?: FileRef;
}

/** Below this ATS score the app offers to improve the resume automatically. */
export const IMPROVE_THRESHOLD = 75;

export function shouldOfferImprovement(atsScore: number): boolean {
  return atsScore < IMPROVE_THRESHOLD;
}

export type ScoreLevel = "good" | "fair" | "low";

export function scoreLevel(score: number): ScoreLevel {
  if (score >= IMPROVE_THRESHOLD) return "good";
  if (score >= 50) return "fair";
  return "low";
}

export const DOCX_MIME = "application/vnd.openxmlformats-officedocument.wordprocessingml.document";
export const PDF_MIME = "application/pdf";

type Dict = Record<string, unknown>;

function isDict(v: unknown): v is Dict {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}

function tryJson(text: string): unknown {
  const cleaned = text
    .trim()
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/```$/, "")
    .trim();
  try {
    return JSON.parse(cleaned);
  } catch {
    return undefined;
  }
}

const WRAPPERS = [
  "output",
  "data",
  "result",
  "analysis",
  "improvement",
  "json",
  "response",
  "text",
];

/** n8n often wraps the answer in an array, or in { output: "…json…" }. Peel that off. */
function unwrap(value: unknown, wanted: string[], depth = 0): Dict | null {
  if (depth > 5) return null;
  if (typeof value === "string") {
    const parsed = tryJson(value);
    return parsed === undefined ? null : unwrap(parsed, wanted, depth + 1);
  }
  if (Array.isArray(value)) return value.length ? unwrap(value[0], wanted, depth + 1) : null;
  if (!isDict(value)) return null;
  if (wanted.some((k) => k in value)) return value;
  for (const key of WRAPPERS) {
    if (key in value) {
      const inner = unwrap(value[key], wanted, depth + 1);
      if (inner) return inner;
    }
  }
  return null;
}

function pick(obj: Dict, keys: string[]): unknown {
  for (const k of keys) if (obj[k] !== undefined && obj[k] !== null) return obj[k];
  return undefined;
}

function toScore(v: unknown): number | null {
  const n = typeof v === "number" ? v : typeof v === "string" ? parseFloat(v) : NaN;
  if (!Number.isFinite(n)) return null;
  return Math.max(0, Math.min(100, Math.round(n)));
}

function toList(v: unknown): string[] {
  if (typeof v === "string") {
    return v
      .split(/\n|,(?=\s)/)
      .map((s) => s.replace(/^[-•*\d.\s]+/, "").trim())
      .filter(Boolean);
  }
  if (!Array.isArray(v)) return [];
  return v
    .map((item) => {
      if (typeof item === "string") return item.trim();
      if (isDict(item)) {
        const t = pick(item, ["text", "name", "skill", "keyword", "title", "suggestion"]);
        return typeof t === "string" ? t.trim() : "";
      }
      return "";
    })
    .filter(Boolean);
}

function toText(v: unknown): string {
  return typeof v === "string" ? v.trim() : "";
}

const SCORE_KEYS = ["atsScore", "ats_score", "ATSScore", "score"];

/** Returns null when the reply holds no usable ATS score, so the app never shows made-up numbers. */
export function parseAnalysis(body: string): Analysis | null {
  const obj = unwrap(body, SCORE_KEYS);
  if (!obj) return null;
  const atsScore = toScore(pick(obj, SCORE_KEYS));
  if (atsScore === null) return null;
  const match = toScore(
    pick(obj, [
      "matchPercentage",
      "match_percentage",
      "jobMatch",
      "job_match",
      "job_match_percentage",
      "match",
    ]),
  );
  const keywords = [
    ...toList(
      pick(obj, ["keywords", "importantKeywords", "important_keywords", "matched_keywords"]),
    ),
    ...toList(pick(obj, ["missing_keywords"])),
  ];
  return {
    source: "live",
    atsScore,
    matchPercentage: match ?? atsScore,
    summary: toText(pick(obj, ["summary", "overview", "overall_feedback", "professional_summary"])),
    recommendation: toText(pick(obj, ["recommendation", "next_step", "nextStep"])),
    matchedSkills: toList(pick(obj, ["matchedSkills", "matched_skills"])),
    missingSkills: toList(pick(obj, ["missingSkills", "missing_skills"])),
    keywords: [...new Set(keywords)],
    strengths: toList(pick(obj, ["strengths"])),
    weaknesses: toList(pick(obj, ["weaknesses"])),
    suggestions: toList(
      pick(obj, ["suggestions", "improvements", "improvement_suggestions", "recommendations"]),
    ),
  };
}

function toFileRef(v: unknown, fallbackName: string, mime: string): FileRef | undefined {
  if (typeof v === "string" && v) {
    return /^https?:\/\//i.test(v)
      ? { filename: fallbackName, mime, url: v }
      : { filename: fallbackName, mime, base64: v.replace(/^data:[^,]+,/, "") };
  }
  if (!isDict(v)) return undefined;
  const filename = toText(pick(v, ["filename", "fileName", "name"])) || fallbackName;
  const url = toText(pick(v, ["url", "link"]));
  const base64 = toText(pick(v, ["base64", "data", "content"])).replace(/^data:[^,]+,/, "");
  if (url) return { filename, mime, url };
  if (base64) return { filename, mime, base64 };
  return undefined;
}

const IMPROVE_KEYS = [
  "improvedText",
  "improved_text",
  "improvedResume",
  "improved_resume",
  "docx",
  "pdf",
  "docxBase64",
  "pdfBase64",
  "docxUrl",
  "pdfUrl",
  "changes",
];

export function parseImprovement(body: string, baseName: string): Improvement | null {
  const obj = unwrap(body, IMPROVE_KEYS);
  if (!obj) return null;
  const docx = toFileRef(
    pick(obj, ["docx", "docxBase64", "docxUrl"]),
    `${baseName}-improved.docx`,
    DOCX_MIME,
  );
  const pdf = toFileRef(
    pick(obj, ["pdf", "pdfBase64", "pdfUrl"]),
    `${baseName}-improved.pdf`,
    PDF_MIME,
  );
  const improvedText = toText(
    pick(obj, ["improvedText", "improved_text", "improvedResume", "improved_resume"]),
  );
  if (!docx && !pdf && !improvedText) return null;
  const rawExamples = pick(obj, ["examples", "rewrites"]);
  const examples = Array.isArray(rawExamples)
    ? rawExamples.flatMap((e) => {
        if (!isDict(e)) return [];
        const before = toText(pick(e, ["before", "original"]));
        const after = toText(pick(e, ["after", "improved"]));
        return before && after ? [{ before, after }] : [];
      })
    : [];
  return {
    source: "live",
    summary: toText(pick(obj, ["summary"])),
    changes: toList(pick(obj, ["changes", "changeLog", "change_log"])),
    addedKeywords: toList(pick(obj, ["addedKeywords", "added_keywords"])),
    examples,
    improvedText,
    ...(docx ? { docx } : {}),
    ...(pdf ? { pdf } : {}),
  };
}

export function baseNameOf(filename: string): string {
  return filename.replace(/\.[^.]+$/, "").replace(/[^\w-]+/g, "-") || "resume";
}
