const IMPROVEMENT_WEBHOOK_URL =
  "https://dileeproyl.app.n8n.cloud/webhook/168192c7-4001-4dff-a00a-a44c41c3e7ff";
const TIMEOUT_MS = 120_000;

export interface ResumeImprovementInput {
  jobDescription: string;
  resume: File;
}

export type ResumeImprovementReply = { ok: true; body: string } | { ok: false; error: string };

export async function forwardResumeImprovement(
  input: ResumeImprovementInput,
): Promise<ResumeImprovementReply> {
  const form = new FormData();
  form.set("action", "improve");
  form.set("jobDescription", input.jobDescription);
  form.set("resume", input.resume, input.resume.name);

  try {
    const response = await fetch(IMPROVEMENT_WEBHOOK_URL, {
      method: "POST",
      body: form,
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    if (!response.ok) {
      const detail = (await response.text()).slice(0, 500);
      console.error(`Resume improvement webhook failed [${response.status}]: ${detail}`);
      return {
        ok: false,
        error: "We couldn't improve your resume right now. Please try again in a little while.",
      };
    }
    return { ok: true, body: await response.text() };
  } catch (error) {
    console.error("Resume improvement webhook unreachable", error);
    return {
      ok: false,
      error: "The improvement request took too long to answer. Please try again.",
    };
  }
}
