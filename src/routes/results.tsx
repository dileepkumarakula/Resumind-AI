import { useMutation } from "@tanstack/react-query";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Download,
  FileText,
  Lightbulb,
  Loader2,
  Sparkles,
  TrendingUp,
  Wand2,
  XCircle,
} from "lucide-react";
import { useState, type ReactNode } from "react";
import { toast } from "sonner";

import { EmptyState } from "@/components/EmptyState";
import { ScoreRing } from "@/components/ScoreRing";
import { SourceBanner } from "@/components/SourceBanner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Progress } from "@/components/ui/progress";
import { baseNameOf, PDF_MIME, shouldOfferImprovement, type Improvement } from "@/lib/analysis";
import { downloadBlob } from "@/lib/download";
import { buildImprovedResumePdf } from "@/lib/improved-resume-pdf";
import { buildReportPdf } from "@/lib/report-pdf";
import { parseResumeImprovement } from "@/lib/resume-improvement";
import { runResumeImprovement } from "@/lib/resume-improvement.functions";
import { setSession, useSession } from "@/lib/session-store";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/results")({
  head: () => ({
    meta: [
      { title: "Your ATS analysis – Resumind AI" },
      {
        name: "description",
        content: "ATS score, job match, skills, keywords and suggestions for your resume.",
      },
      { property: "og:title", content: "Your ATS analysis – Resumind AI" },
      {
        property: "og:description",
        content: "ATS score, job match, skills, keywords and suggestions for your resume.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: Results,
});

function Panel({
  title,
  children,
  className,
}: {
  title: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section
      className={cn("dashboard-panel rounded-2xl border border-white/[0.07] p-5 sm:p-6", className)}
    >
      <h2 className="text-sm font-bold tracking-tight">{title}</h2>
      <div className="mt-4">{children}</div>
    </section>
  );
}

function Chips({ items, tone }: { items: string[]; tone: "success" | "danger" | "primary" }) {
  const cls = {
    success: "bg-success-soft text-success border-success/20",
    danger: "bg-danger-soft text-destructive border-destructive/20",
    primary: "bg-primary-soft text-primary border-primary/20",
  }[tone];
  if (!items.length) return <p className="text-sm text-muted-foreground">Nothing reported.</p>;
  return (
    <ul className="flex flex-wrap gap-2">
      {items.map((item) => (
        <li key={item} className={cn("rounded-full border px-3 py-1 text-xs font-semibold", cls)}>
          {item}
        </li>
      ))}
    </ul>
  );
}

function Points({ items, icon }: { items: string[]; icon: ReactNode }) {
  if (!items.length) return <p className="text-sm text-muted-foreground">Nothing reported.</p>;
  return (
    <ul className="space-y-3">
      {items.map((item) => (
        <li key={item} className="grid grid-cols-[auto_minmax(0,1fr)] gap-2.5 text-sm">
          <span className="mt-0.5">{icon}</span>
          <span>{item}</span>
        </li>
      ))}
    </ul>
  );
}

function Results() {
  const { analysis, resume, jobDescription } = useSession();
  const navigate = useNavigate();
  const runImprovement = useServerFn(runResumeImprovement);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [downloading, setDownloading] = useState(false);

  const improve = useMutation({
    mutationFn: async (file: File): Promise<Improvement> => {
      const form = new FormData();
      form.set("action", "improve");
      form.set("jobDescription", jobDescription);
      form.set("resume", file);
      const reply = await runImprovement({ data: form });
      if (!reply.ok) throw new Error(reply.error);
      const improvement = parseResumeImprovement(reply.body);
      if (!improvement) {
        throw new Error("We could not read the improved resume that came back. Please try again.");
      }
      const pdf = await buildImprovedResumePdf(
        improvement.improvedText,
        improvement.candidateName,
        improvement.targetRole,
      );
      const bytes = new Uint8Array(await pdf.arrayBuffer());
      let binary = "";
      for (let offset = 0; offset < bytes.length; offset += 0x8000) {
        binary += String.fromCharCode(...bytes.subarray(offset, offset + 0x8000));
      }
      const filenameBase = baseNameOf(improvement.candidateName || file.name);
      return {
        ...improvement,
        pdf: {
          filename: `${filenameBase}-improved.pdf`,
          mime: PDF_MIME,
          base64: btoa(binary),
        },
      };
    },
    onSuccess: (improvement) => {
      setSession({ improvement });
      void navigate({ to: "/improve" });
    },
  });

  if (!analysis) {
    return (
      <EmptyState
        title="No analysis yet"
        text="Results are not saved, so they disappear when the page is reloaded. Analyze a resume to see them here."
      />
    );
  }

  const offer = shouldOfferImprovement(analysis.atsScore);
  const resumeName = resume?.name ?? "Resume analysis";

  const downloadReport = async () => {
    setDownloading(true);
    try {
      const blob = await buildReportPdf(analysis, resumeName);
      downloadBlob(blob, `${baseNameOf(resumeName)}-ats-report.pdf`);
    } catch (err) {
      console.error(err);
      toast.error("The report could not be created. Please try again.");
    } finally {
      setDownloading(false);
    }
  };

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-7 sm:px-6 sm:py-10 lg:px-8">
      <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0">
          <Link
            to="/"
            className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.12em] text-cyan-200 transition hover:text-white"
          >
            <ArrowRight className="size-3 rotate-180" /> New analysis
          </Link>
          <p className="section-kicker mt-5">Your role alignment</p>
          <h1 className="mt-2 text-3xl font-extrabold tracking-tight sm:text-4xl">
            Resume analysis
          </h1>
          <p className="mt-2 flex items-center gap-2 truncate text-sm text-muted-foreground">
            <FileText className="size-4 shrink-0 text-violet-200" />
            {resumeName}
          </p>
        </div>
        <div className="no-print flex flex-col gap-2 sm:flex-row">
          <Button
            variant="outline"
            size="lg"
            className="rounded-xl border-white/10 bg-white/[0.035] hover:bg-white/[0.08]"
            onClick={downloadReport}
            disabled={downloading}
          >
            {downloading ? <Loader2 className="animate-spin" /> : <Download />} Download Report
          </Button>
          <Button
            size="lg"
            variant="brand"
            className="rounded-xl shadow-glow"
            onClick={() => {
              improve.reset();
              setDialogOpen(true);
            }}
          >
            Improve my resume <ArrowRight />
          </Button>
        </div>
      </div>

      <SourceBanner source={analysis.source} what="results" />

      <div className="grid gap-4 lg:grid-cols-[.82fr_1.18fr]">
        <section className="score-card relative overflow-hidden rounded-2xl border border-violet-200/10 p-5 sm:p-6">
          <div
            className="absolute -right-16 -top-20 size-48 rounded-full bg-violet-400/10 blur-3xl"
            aria-hidden="true"
          />
          <div className="relative flex items-start justify-between gap-3">
            <div>
              <p className="section-kicker">Overall readiness</p>
              <h2 className="mt-2 text-lg font-bold">Estimated ATS score</h2>
            </div>
            <span className="grid size-9 place-items-center rounded-xl border border-violet-200/10 bg-violet-300/[0.08] text-violet-200">
              <Sparkles className="size-4" />
            </span>
          </div>
          <div className="relative mt-4 flex flex-col items-center justify-center py-1">
            <ScoreRing score={analysis.atsScore} title="Estimated ATS score" />
          </div>
          <div className="relative mt-3 rounded-xl border border-white/[0.07] bg-black/15 px-4 py-3 text-center text-xs leading-5 text-muted-foreground">
            A role-specific estimate based on the resume and job description you provided.
          </div>
        </section>

        <div className="grid gap-4">
          <section className="dashboard-panel rounded-2xl border border-white/[0.07] p-5 sm:p-6">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="section-kicker">Role alignment</p>
                <h2 className="mt-2 text-lg font-bold">Job match</h2>
                <p className="mt-1 text-sm text-muted-foreground">
                  How closely the resume maps to this role.
                </p>
              </div>
              <div className="flex items-center gap-3 rounded-xl border border-cyan-200/10 bg-cyan-200/[0.045] px-4 py-3">
                <TrendingUp className="size-4 text-cyan-200" />
                <span className="text-3xl font-extrabold tracking-tight text-cyan-100">
                  {analysis.matchPercentage}
                  <span className="text-lg text-cyan-200">%</span>
                </span>
              </div>
            </div>
            <Progress value={analysis.matchPercentage} className="progress-track mt-5 h-2.5" />
            <div className="mt-6 grid gap-3 sm:grid-cols-2">
              {[
                {
                  label: "Matched skills",
                  value: analysis.matchedSkills.length,
                  total: analysis.matchedSkills.length + analysis.missingSkills.length,
                  tone: "text-emerald-200",
                },
                {
                  label: "Skills to strengthen",
                  value: analysis.missingSkills.length,
                  total: analysis.matchedSkills.length + analysis.missingSkills.length,
                  tone: "text-amber-200",
                },
              ].map((item) => (
                <div
                  key={item.label}
                  className="rounded-xl border border-white/[0.07] bg-white/[0.025] p-3.5"
                >
                  <div className="flex items-center justify-between gap-2 text-xs font-semibold">
                    <span className={item.tone}>{item.label}</span>
                    <span className="text-slate-300">
                      {item.value} <span className="text-muted-foreground">/ {item.total}</span>
                    </span>
                  </div>
                  <Progress
                    value={item.total ? (item.value / item.total) * 100 : 0}
                    className="progress-track mt-2.5 h-1.5"
                  />
                </div>
              ))}
            </div>
          </section>

          <Panel title="Professional summary">
            <p className="text-sm leading-7 text-slate-300">
              {analysis.summary || "The analysis did not include a written summary."}
            </p>
            {analysis.recommendation && (
              <div className="mt-5 rounded-xl border border-violet-200/10 bg-gradient-to-r from-violet-300/[0.07] to-cyan-200/[0.04] p-4 sm:p-5">
                <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.12em] text-violet-200">
                  <Sparkles className="size-4" /> Recommended next step
                </div>
                <p className="mt-2 text-sm leading-6 text-slate-200">{analysis.recommendation}</p>
              </div>
            )}
          </Panel>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <Panel title="Matched skills">
          <Chips items={analysis.matchedSkills} tone="success" />
        </Panel>
        <Panel title="Missing skills">
          <Chips items={analysis.missingSkills} tone="danger" />
        </Panel>
        <Panel title="Important keywords">
          <Chips items={analysis.keywords} tone="primary" />
        </Panel>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <Panel title="Strengths">
          <Points
            items={analysis.strengths}
            icon={<CheckCircle2 className="size-4 text-success" />}
          />
        </Panel>
        <Panel title="Weaknesses">
          <Points
            items={analysis.weaknesses}
            icon={<XCircle className="size-4 text-destructive" />}
          />
        </Panel>
        <Panel title="Improvement suggestions">
          <Points
            items={analysis.suggestions}
            icon={<Lightbulb className="size-4 text-warning" />}
          />
        </Panel>
      </div>

      <Dialog open={dialogOpen} onOpenChange={(open) => !improve.isPending && setDialogOpen(open)}>
        <DialogContent className="overflow-hidden rounded-3xl border-white/10 bg-slate-950 p-0 shadow-2xl shadow-black/50 sm:max-w-lg">
          <div className="bg-gradient-to-br from-violet-500/[0.14] via-transparent to-cyan-400/[0.08] p-5 sm:p-7">
            <DialogHeader>
              <span className="mb-3 grid size-11 place-items-center rounded-xl border border-violet-200/15 bg-violet-300/10 text-violet-200">
                <Wand2 className="size-5" />
              </span>
              <DialogTitle>
                {offer ? "Ready to strengthen your resume?" : "Give your resume a final polish?"}
              </DialogTitle>
              <DialogDescription>
                {offer
                  ? "Your score shows there is room to make your experience clearer for this role."
                  : "Your match is looking strong. You can still tune the wording for this role."}{" "}
                AI suggestions keep your original resume untouched.
              </DialogDescription>
            </DialogHeader>
            <ul className="mt-5 space-y-3 text-sm text-slate-300">
              <li className="flex gap-2.5">
                <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-cyan-200" />
                Highlight relevant experience and skills
              </li>
              <li className="flex gap-2.5">
                <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-cyan-200" />
                Get a role-focused improved resume to review
              </li>
              <li className="flex gap-2.5">
                <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-cyan-200" />
                Keep your original file unchanged
              </li>
            </ul>
            {improve.isError && (
              <div
                role="alert"
                className="mt-5 flex items-start gap-2.5 rounded-lg border border-destructive/30 bg-danger-soft px-3 py-2 text-sm"
              >
                <AlertTriangle className="mt-0.5 size-4 shrink-0 text-destructive" />
                <div>
                  <p className="font-semibold">Your resume was not improved.</p>
                  <p className="text-muted-foreground">{improve.error.message}</p>
                </div>
              </div>
            )}
            <DialogFooter>
              <Button
                variant="outline"
                className="rounded-xl border-white/10 bg-white/[0.035]"
                onClick={() => setDialogOpen(false)}
                disabled={improve.isPending}
              >
                Maybe later
              </Button>
              <Button
                variant="brand"
                className="rounded-xl shadow-glow"
                disabled={improve.isPending}
                onClick={() => resume && improve.mutate(resume)}
              >
                {improve.isPending ? (
                  <>
                    <Loader2 className="animate-spin" /> Improving…
                  </>
                ) : (
                  "Improve Resume"
                )}
              </Button>
            </DialogFooter>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
