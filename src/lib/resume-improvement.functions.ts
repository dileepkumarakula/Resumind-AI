import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { forwardResumeImprovement } from "./resume-improvement.server";

const MAX_BYTES = 5 * 1024 * 1024;
const fields = z.object({
  action: z.literal("improve"),
  jobDescription: z.string().trim().min(1).max(20_000),
});

/** Dedicated endpoint for the user-confirmed resume improvement action. */
export const runResumeImprovement = createServerFn({ method: "POST" })
  .inputValidator((value) => {
    if (!(value instanceof FormData)) throw new Error("Expected form data");
    const resume = value.get("resume");
    if (!(resume instanceof File)) throw new Error("A resume file is required");
    if (!/\.(pdf|docx)$/i.test(resume.name)) {
      throw new Error("Resume must be a PDF or DOCX file");
    }
    if (resume.size === 0 || resume.size > MAX_BYTES) {
      throw new Error("Resume must be under 5 MB");
    }
    const parsed = fields.parse({
      action: value.get("action"),
      jobDescription: value.get("jobDescription"),
    });
    return { ...parsed, resume };
  })
  .handler(async ({ data }) => forwardResumeImprovement(data));
