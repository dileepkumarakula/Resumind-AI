import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { forwardToN8n } from "./n8n.server";

const MAX_BYTES = 5 * 1024 * 1024;

const fields = z.object({
  action: z.enum(["analyze", "improve"]),
  jobDescription: z.string().trim().min(1).max(20_000),
  analysis: z.string().max(50_000).nullable(),
});

// Passes the resume and job description on to the n8n workflow and hands back its reply.
export const runResumeWorkflow = createServerFn({ method: "POST" })
  .inputValidator((d) => {
    if (!(d instanceof FormData)) throw new Error("Expected form data");
    const resume = d.get("resume");
    if (!(resume instanceof File)) throw new Error("A resume file is required");
    if (!/\.(pdf|docx)$/i.test(resume.name)) throw new Error("Resume must be a PDF or DOCX file");
    if (resume.size === 0 || resume.size > MAX_BYTES) throw new Error("Resume must be under 5 MB");
    const analysis = d.get("analysis");
    const parsed = fields.parse({
      action: d.get("action"),
      jobDescription: d.get("jobDescription"),
      analysis: typeof analysis === "string" ? analysis : null,
    });
    return { ...parsed, resume };
  })
  .handler(async ({ data }) => forwardToN8n(data));
