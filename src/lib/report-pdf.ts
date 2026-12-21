import type { jsPDF } from "jspdf";
import type { Analysis } from "./analysis";

// Builds the ATS report from the analysis data (not a screenshot), so it stays sharp and paginates cleanly.
export async function buildReportPdf(analysis: Analysis, resumeName: string): Promise<Blob> {
  const { jsPDF: JsPDF } = await import("jspdf");
  const doc: jsPDF = new JsPDF({ unit: "pt", format: "a4" });
  const W = doc.internal.pageSize.getWidth();
  const H = doc.internal.pageSize.getHeight();
  const M = 48;
  let y = 0;

  const ensure = (space: number) => {
    if (y + space > H - M) {
      doc.addPage();
      y = M;
    }
  };

  doc.setFillColor(20, 28, 58);
  doc.rect(0, 0, W, 96, "F");
  doc.setTextColor(255, 255, 255);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(20);
  doc.text("Resumind AI – ATS Analysis Report", M, 44);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(10);
  doc.text(`${resumeName}  ·  ${new Date().toLocaleDateString()}`, M, 66);
  y = 124;

  if (analysis.source === "sample") {
    doc.setFillColor(255, 243, 205);
    doc.rect(M, y - 14, W - M * 2, 24, "F");
    doc.setTextColor(120, 80, 0);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(10);
    doc.text("SAMPLE DATA – example results, not an analysis of a real resume", M + 10, y + 2);
    y += 34;
  }

  doc.setTextColor(20, 28, 58);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(28);
  doc.text(`${analysis.atsScore}%`, M, y + 20);
  doc.text(`${analysis.matchPercentage}%`, M + 200, y + 20);
  doc.setFontSize(10);
  doc.setFont("helvetica", "normal");
  doc.setTextColor(90, 100, 125);
  doc.text("Estimated ATS score", M, y + 38);
  doc.text("Job match", M + 200, y + 38);
  y += 66;

  const paragraph = (text: string) => {
    doc.setFont("helvetica", "normal");
    doc.setFontSize(10.5);
    doc.setTextColor(45, 55, 80);
    for (const line of doc.splitTextToSize(text, W - M * 2) as string[]) {
      ensure(16);
      doc.text(line, M, y);
      y += 15;
    }
  };

  const section = (title: string, items: string[], inline = false) => {
    if (!items.length) return;
    ensure(48);
    y += 10;
    doc.setFont("helvetica", "bold");
    doc.setFontSize(13);
    doc.setTextColor(37, 99, 235);
    doc.text(title, M, y);
    y += 18;
    if (inline) {
      paragraph(items.join("  ·  "));
      return;
    }
    doc.setFont("helvetica", "normal");
    doc.setFontSize(10.5);
    doc.setTextColor(45, 55, 80);
    for (const item of items) {
      const lines = doc.splitTextToSize(item, W - M * 2 - 14) as string[];
      lines.forEach((line, i) => {
        ensure(16);
        if (i === 0) doc.text("•", M, y);
        doc.text(line, M + 14, y);
        y += 15;
      });
    }
  };

  if (analysis.summary) paragraph(analysis.summary);
  section("Matched skills", analysis.matchedSkills, true);
  section("Missing skills", analysis.missingSkills, true);
  section("Important keywords", analysis.keywords, true);
  section("Strengths", analysis.strengths);
  section("Weaknesses", analysis.weaknesses);
  section("Improvement suggestions", analysis.suggestions);

  return doc.output("blob");
}
