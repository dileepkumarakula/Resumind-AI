import type { jsPDF } from "jspdf";

const MARGIN = 52;
const BODY_SIZE = 10.5;
const LINE_HEIGHT = 14.5;
const SECTION_HEADINGS = new Set([
  "professional summary",
  "summary",
  "experience",
  "professional experience",
  "work experience",
  "career history",
  "employment history",
  "education",
  "skills",
  "technical skills",
  "core competencies",
  "technical expertise",
  "projects",
  "certifications",
  "licenses",
  "achievements",
  "awards",
  "volunteer experience",
  "publications",
  "languages",
  "references",
]);

function isHeading(line: string): boolean {
  const clean = line
    .replace(/^#{1,4}\s*/, "")
    .replace(/:$/, "")
    .trim();
  return (
    /^#{1,4}\s/.test(line) ||
    SECTION_HEADINGS.has(clean.toLowerCase()) ||
    (clean.length <= 48 && clean === clean.toLocaleUpperCase() && /[A-Z]/.test(clean))
  );
}

/** Creates a readable, paginated ATS-friendly PDF without changing the uploaded file. */
export async function buildImprovedResumePdf(
  improvedResumeText: string,
  candidateName = "",
  targetRole = "",
): Promise<Blob> {
  if (!improvedResumeText.trim()) throw new Error("The improved resume text is empty.");
  const { jsPDF: JsPDF } = await import("jspdf");
  const pdf: jsPDF = new JsPDF({ unit: "pt", format: "a4" });
  const width = pdf.internal.pageSize.getWidth();
  const height = pdf.internal.pageSize.getHeight();
  const contentWidth = width - MARGIN * 2;
  let y = 0;

  pdf.setProperties({
    title: candidateName ? `${candidateName} — Improved Resume` : "Improved Resume",
    subject: targetRole ? `Resume tailored for ${targetRole}` : "ATS-friendly improved resume",
    creator: "Resumind AI",
  });

  const addContinuationHeader = () => {
    pdf.setFillColor(22, 25, 53);
    pdf.rect(0, 0, width, 38, "F");
    pdf.setFont("helvetica", "bold");
    pdf.setFontSize(9);
    pdf.setTextColor(221, 225, 246);
    pdf.text("RESUMIND AI  /  IMPROVED RESUME", MARGIN, 24);
    y = 58;
  };

  const addPage = () => {
    pdf.addPage();
    addContinuationHeader();
  };

  const ensure = (space: number) => {
    if (y + space > height - MARGIN - 20) addPage();
  };

  pdf.setFillColor(20, 23, 49);
  pdf.rect(0, 0, width, 118, "F");
  pdf.setFillColor(151, 108, 255);
  pdf.rect(MARGIN, 27, 3, 42, "F");
  pdf.setFont("helvetica", "bold");
  pdf.setFontSize(candidateName.length > 34 ? 19 : 23);
  pdf.setTextColor(255, 255, 255);
  const nameLines = pdf.splitTextToSize(
    candidateName || "Improved Resume",
    contentWidth - 18,
  ) as string[];
  pdf.text(nameLines.slice(0, 2), MARGIN + 14, 48);
  if (targetRole) {
    pdf.setFont("helvetica", "normal");
    pdf.setFontSize(9.5);
    pdf.setTextColor(194, 202, 231);
    const roleLines = pdf.splitTextToSize(targetRole, contentWidth - 18).slice(0, 2) as string[];
    pdf.text(roleLines, MARGIN + 14, nameLines.length > 1 ? 86 : 72);
  }
  y = 142;

  const lines = improvedResumeText.replace(/\r\n?/g, "\n").split("\n");
  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line) {
      ensure(8);
      y += 7;
      continue;
    }

    if (isHeading(line)) {
      const heading = line
        .replace(/^#{1,4}\s*/, "")
        .replace(/:$/, "")
        .trim();
      const headingLines = pdf.splitTextToSize(heading, contentWidth - 12) as string[];
      ensure(23 + headingLines.length * 14);
      y += 7;
      pdf.setFillColor(119, 91, 223);
      pdf.setFont("helvetica", "bold");
      pdf.setFontSize(11.5);
      pdf.setTextColor(44, 48, 76);
      pdf.roundedRect(MARGIN, y - 10, 3, headingLines.length * 14 + 5, 1.5, 1.5, "F");
      pdf.text(headingLines, MARGIN + 12, y + 3);
      y += headingLines.length * 14 + 7;
      continue;
    }

    const bulletMatch = line.match(/^(?:[-*•]\s+|\d+[.)]\s+)/);
    const bullet = Boolean(bulletMatch);
    const content = bulletMatch ? line.slice(bulletMatch[0].length) : line;
    const indent = bullet ? 15 : 0;
    pdf.setFont("helvetica", "normal");
    pdf.setFontSize(BODY_SIZE);
    pdf.setTextColor(48, 52, 70);
    const wrapped = pdf.splitTextToSize(content, contentWidth - indent) as string[];
    for (let index = 0; index < wrapped.length; index++) {
      ensure(LINE_HEIGHT);
      if (bullet && index === 0) {
        pdf.setFillColor(113, 92, 221);
        pdf.circle(MARGIN + 3, y - 3.5, 1.8, "F");
      }
      pdf.text(wrapped[index], MARGIN + indent, y);
      y += LINE_HEIGHT;
    }
    y += 2;
  }

  const pageCount = pdf.getNumberOfPages();
  for (let page = 1; page <= pageCount; page++) {
    pdf.setPage(page);
    pdf.setDrawColor(220, 223, 234);
    pdf.line(MARGIN, height - 35, width - MARGIN, height - 35);
    pdf.setFont("helvetica", "normal");
    pdf.setFontSize(8);
    pdf.setTextColor(117, 122, 143);
    pdf.text("Resume · ATS-friendly format", MARGIN, height - 21);
    pdf.text(`${page} / ${pageCount}`, width - MARGIN, height - 21, { align: "right" });
  }

  return pdf.output("blob");
}
