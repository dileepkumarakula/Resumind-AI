import { describe, expect, it, vi } from "vitest";
import { buildImprovedResumePdf } from "@/lib/improved-resume-pdf";
import { parseResumeImprovement } from "@/lib/resume-improvement";
import { forwardResumeImprovement } from "@/lib/resume-improvement.server";

const improvementReply = {
  success: true,
  candidate_name: "Jordan Rivera",
  target_role: "Senior Product Designer",
  improved_resume_text:
    "JORDAN RIVERA\n\nPROFESSIONAL SUMMARY\nProduct designer with 8 years of experience.\n\nEXPERIENCE\nLed design systems across three product teams.",
  changes_made: [
    "Clarified design leadership outcomes",
    "Added role-aligned design system language",
  ],
};

function readBlob(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error);
    reader.readAsText(blob);
  });
}

describe("resume improvement response", () => {
  it("reads the dedicated improvement webhook response", () => {
    expect(parseResumeImprovement(JSON.stringify(improvementReply))).toMatchObject({
      source: "live",
      candidateName: "Jordan Rivera",
      targetRole: "Senior Product Designer",
      improvedText: improvementReply.improved_resume_text,
      changes: improvementReply.changes_made,
    });
  });

  it("rejects unsuccessful or incomplete replies", () => {
    expect(
      parseResumeImprovement(JSON.stringify({ ...improvementReply, success: false })),
    ).toBeNull();
    expect(
      parseResumeImprovement(JSON.stringify({ success: true, candidate_name: "Jordan Rivera" })),
    ).toBeNull();
  });

  it("creates a valid PDF containing the complete improved resume text", async () => {
    const completeResume = [
      improvementReply.improved_resume_text,
      "",
      "ADDITIONAL EXPERIENCE",
      ...Array.from(
        { length: 90 },
        (_, index) =>
          `- Delivered measurable product design outcome ${index + 1} across research, prototyping, and delivery.`,
      ),
      "",
      "FINAL CONTENT CHECK: Education and certification details remain included.",
    ].join("\n");
    const pdf = await buildImprovedResumePdf(
      completeResume,
      improvementReply.candidate_name,
      improvementReply.target_role,
    );
    const text = await readBlob(pdf);
    expect(pdf.type).toBe("application/pdf");
    expect(text.startsWith("%PDF-")).toBe(true);
    expect(text).toContain("Led design systems across three product teams.");
    expect(text).toContain(
      "FINAL CONTENT CHECK: Education and certification details remain included.",
    );
    expect((text.match(/\/Type \/Page\b/g) ?? []).length).toBeGreaterThan(1);
    expect(text).toContain("Senior Product Designer");
  });
});

describe("dedicated improvement webhook request", () => {
  it("posts only action, jobDescription, and the original resume as multipart form data", async () => {
    const fetchMock = vi.fn(
      async () => new Response(JSON.stringify(improvementReply), { status: 200 }),
    );
    vi.stubGlobal("fetch", fetchMock);
    try {
      const resume = new File(["original resume bytes"], "original-resume.pdf", {
        type: "application/pdf",
      });
      const result = await forwardResumeImprovement({
        jobDescription: "Senior Product Designer role",
        resume,
      });

      expect(result.ok).toBe(true);
      expect(fetchMock).toHaveBeenCalledOnce();
      const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
      expect(url).toBe(
        "https://dileeproyl.app.n8n.cloud/webhook/168192c7-4001-4dff-a00a-a44c41c3e7ff",
      );
      expect(init.method).toBe("POST");
      expect(init.headers).toBeUndefined();
      const form = init.body as FormData;
      expect(form.get("action")).toBe("improve");
      expect(form.get("jobDescription")).toBe("Senior Product Designer role");
      const uploadedResume = form.get("resume");
      expect(uploadedResume).toMatchObject({
        name: "original-resume.pdf",
        type: "application/pdf",
        size: resume.size,
      });
      expect([...form.keys()]).toEqual(["action", "jobDescription", "resume"]);
      expect(resume.name).toBe("original-resume.pdf");
      expect(await readBlob(resume)).toBe("original resume bytes");
      expect(await readBlob(uploadedResume as Blob)).toBe("original resume bytes");
    } finally {
      vi.unstubAllGlobals();
    }
  });
});
