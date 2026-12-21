// The one place that knows where the n8n workflow lives.
// To point the app at another workflow, change this address
// (or set an N8N_WEBHOOK_URL secret, which takes priority).
const DEFAULT_WEBHOOK_URL =
  "https://dileeproyl.app.n8n.cloud/webhook/30b142d4-7aca-461d-a59c-986e7ea84109";

const TIMEOUT_MS = 120_000;

export interface WorkflowInput {
  action: "analyze" | "improve";
  jobDescription: string;
  resume: File;
  analysis: string | null;
}

export type WorkflowReply =
  | { ok: true; kind: "text"; body: string }
  | { ok: true; kind: "file"; base64: string; mime: string }
  | { ok: false; error: string };

function toBase64(buf: ArrayBuffer): string {
  const bytes = new Uint8Array(buf);
  let binary = "";
  for (let i = 0; i < bytes.length; i += 0x8000) {
    binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  }
  return btoa(binary);
}

export async function forwardToN8n(input: WorkflowInput): Promise<WorkflowReply> {
  const url = process.env["N8N_WEBHOOK_URL"] ?? DEFAULT_WEBHOOK_URL;
  const form = new FormData();
  form.set("action", input.action);
  form.set("jobDescription", input.jobDescription);
  form.set("fileName", input.resume.name);
  if (input.analysis) form.set("analysis", input.analysis);
  form.set("resume", input.resume, input.resume.name);

  // Visitors only ever see these plain messages; workflow details stay in the server log.
  const unavailable =
    "Our AI analysis service is not available right now. Please try again in a little while.";

  let res: Response;
  try {
    res = await fetch(url, { method: "POST", body: form, signal: AbortSignal.timeout(TIMEOUT_MS) });
  } catch (err) {
    console.error("n8n webhook unreachable", err);
    return { ok: false, error: "The analysis took too long to answer. Please try again." };
  }

  if (!res.ok) {
    const detail = (await res.text()).slice(0, 500);
    console.error(`n8n webhook failed [${res.status}]: ${detail}`);
    return { ok: false, error: unavailable };
  }

  const mime = (res.headers.get("content-type") ?? "").split(";")[0]?.trim() ?? "";
  if (mime === "application/pdf" || mime.includes("officedocument") || mime === "application/octet-stream") {
    return { ok: true, kind: "file", base64: toBase64(await res.arrayBuffer()), mime };
  }
  return { ok: true, kind: "text", body: await res.text() };
}
