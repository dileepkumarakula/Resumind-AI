import type { Improvement } from "./analysis";

type JsonObject = Record<string, unknown>;

function isObject(value: unknown): value is JsonObject {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function text(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

function list(value: unknown): string[] {
  if (typeof value === "string") {
    return value
      .split(/\n|,(?=\s)/)
      .map((item) => item.replace(/^[-•*\d.\s]+/, "").trim())
      .filter(Boolean);
  }
  if (!Array.isArray(value)) return [];
  return value.map(text).filter(Boolean);
}

function unwrap(value: unknown, depth = 0): JsonObject | null {
  if (depth > 5) return null;
  if (typeof value === "string") {
    try {
      return unwrap(JSON.parse(value), depth + 1);
    } catch {
      return null;
    }
  }
  if (Array.isArray(value)) return value.length ? unwrap(value[0], depth + 1) : null;
  if (!isObject(value)) return null;
  if ("success" in value || "improved_resume_text" in value) return value;
  for (const key of ["data", "result", "output", "response"]) {
    if (key in value) {
      const inner = unwrap(value[key], depth + 1);
      if (inner) return inner;
    }
  }
  return null;
}

/** Read only successful, complete improvement replies; never substitute sample text. */
export function parseResumeImprovement(body: string): Improvement | null {
  const source = body
    .trim()
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/```$/, "")
    .trim();
  let parsed: unknown;
  try {
    parsed = JSON.parse(source);
  } catch {
    return null;
  }
  const value = unwrap(parsed);
  if (!value || value.success !== true) return null;

  const improvedText = text(value.improved_resume_text);
  if (!improvedText) return null;

  return {
    source: "live",
    candidateName: text(value.candidate_name),
    targetRole: text(value.target_role),
    summary: "",
    changes: list(value.changes_made),
    addedKeywords: [],
    examples: [],
    improvedText,
  };
}
