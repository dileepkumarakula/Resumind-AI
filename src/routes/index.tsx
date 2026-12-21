import { useMutation } from "@tanstack/react-query";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import {
  AlertTriangle,
  ArrowDown,
  ArrowRight,
  Check,
  FileText,
  Gauge,
  Loader2,
  Sparkles,
  UploadCloud,
  Wand2,
  X,
} from "lucide-react";
import { useRef, useState } from "react";

import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { parseAnalysis } from "@/lib/analysis";
import { runResumeWorkflow } from "@/lib/n8n.functions";
import { setSession } from "@/lib/session-store";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Resumind AI – AI Resume Analyzer & ATS Score Checker" },
      {
        name: "description",
        content:
          "Upload your resume and a job description to get an estimated ATS score, job match, missing skills and AI-written improvements.",
      },
      { property: "og:title", content: "Resumind AI – AI Resume Analyzer & ATS Score Checker" },
      {
        property: "og:description",
        content:
          "Upload your resume and a job description to get an estimated ATS score, job match, missing skills and AI-written improvements.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

const MAX_BYTES = 5 * 1024 * 1024;

const features = [
  {
    icon: Gauge,
    title: "Know where you stand",
    text: "See how your resume aligns with the role and the signals an ATS is likely to notice.",
  },
  {
    icon: Check,
    title: "Find your strongest match",
    text: "Surface the skills you already show and the requirements that need more evidence.",
  },
  {
    icon: Wand2,
    title: "Improve with intention",
    text: "Get focused, role-specific suggestions and an optional AI-assisted rewrite.",
  },
];

const steps = [
  {
    number: "01",
    title: "Add your resume",
    text: "Upload a PDF or DOCX file. Your original stays yours.",
  },
  { number: "02", title: "Choose the role", text: "Paste the job description you want to target." },
  {
    number: "03",
    title: "See your next move",
    text: "Review your match and get practical ways to strengthen it.",
  },
];

function Index() {
  const navigate = useNavigate();
  const run = useServerFn(runResumeWorkflow);
  const inputRef = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [jobDescription, setJobDescription] = useState("");
  const [dragging, setDragging] = useState(false);
  const [fileError, setFileError] = useState("");

  const analyze = useMutation({
    mutationFn: async (input: { file: File; jobDescription: string }) => {
      const form = new FormData();
      form.set("action", "analyze");
      form.set("jobDescription", input.jobDescription);
      form.set("resume", input.file);
      const reply = await run({ data: form });
      if (!reply.ok) throw new Error(reply.error);
      const analysis = reply.kind === "text" ? parseAnalysis(reply.body) : null;
      if (!analysis) {
        throw new Error("We could not read the analysis that came back. Please try again.");
      }
      return analysis;
    },
    onSuccess: (analysis, input) => {
      setSession({
        resume: input.file,
        jobDescription: input.jobDescription,
        analysis,
        improvement: null,
      });
      void navigate({ to: "/results" });
    },
  });

  const chooseFile = (f: File | undefined) => {
    if (!f) return;
    if (!/\.(pdf|docx)$/i.test(f.name)) return setFileError("Please choose a PDF or DOCX file.");
    if (f.size > MAX_BYTES) return setFileError("That file is larger than 5 MB.");
    setFileError("");
    setFile(f);
    analyze.reset();
  };

  const ready = file !== null && jobDescription.trim().length > 0;

  return (
    <div className="overflow-hidden">
      <section className="hero-surface relative isolate min-h-[570px] px-4 pb-28 pt-16 sm:px-6 sm:pt-20 lg:min-h-[650px] lg:px-8 lg:pt-24">
        <div className="hero-grid absolute inset-0 -z-10" aria-hidden="true" />
        <div
          className="hero-orb hero-orb-purple absolute -right-28 top-10 -z-10 size-80 rounded-full blur-3xl sm:right-8 lg:right-[12%] lg:top-20 lg:size-[26rem]"
          aria-hidden="true"
        />
        <div
          className="hero-orb hero-orb-cyan absolute -left-40 bottom-0 -z-10 size-72 rounded-full blur-3xl lg:left-[8%]"
          aria-hidden="true"
        />
        <div className="mx-auto grid max-w-7xl items-center gap-12 lg:grid-cols-[1.02fr_.98fr] lg:gap-10">
          <div className="animate-fade-up max-w-2xl">
            <p className="mb-6 inline-flex items-center gap-2 rounded-full border border-violet-300/20 bg-white/[0.04] px-3.5 py-2 text-[11px] font-bold uppercase tracking-[0.16em] text-violet-200 shadow-lg shadow-violet-950/20">
              <Sparkles className="size-3.5 text-cyan-300" /> AI-powered career clarity
            </p>
            <h1 className="text-4xl font-extrabold leading-[1.08] tracking-[-0.045em] text-balance sm:text-5xl lg:text-[4.25rem]">
              Your Resume Deserves More Than{" "}
              <span className="text-brand-gradient">an ATS Score.</span>
            </h1>
            <p className="mt-6 max-w-xl text-base leading-7 text-slate-300 sm:text-lg sm:leading-8">
              Understand how your experience fits the role. Resumind AI finds your strongest
              signals, surfaces what is missing, and gives you a clearer path to your next
              opportunity.
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <a
                href="#analyzer"
                className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-brand-gradient px-6 text-sm font-bold text-white shadow-glow transition duration-200 hover:-translate-y-0.5 hover:brightness-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300 focus-visible:ring-offset-2 focus-visible:ring-offset-background"
              >
                Analyze My Resume <ArrowRight className="size-4" />
              </a>
              <a
                href="#how-it-works"
                className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl border border-white/10 bg-white/[0.035] px-5 text-sm font-semibold text-slate-200 transition hover:border-white/20 hover:bg-white/[0.07] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
              >
                See how it works <ArrowDown className="size-4 text-cyan-300" />
              </a>
            </div>
            <div className="mt-9 flex flex-wrap items-center gap-x-6 gap-y-3 text-xs font-medium text-slate-400">
              {["Role-specific insight", "Original file preserved", "Actionable guidance"].map((item) => (
                <span key={item} className="inline-flex items-center gap-2">
                  <span className="size-1.5 rounded-full bg-cyan-300" />
                  {item}
                </span>
              ))}
            </div>
          </div>

          <div className="relative mx-auto w-full max-w-xl animate-fade-up [animation-delay:120ms]">
            <div className="hero-art-glass relative min-h-[340px] overflow-hidden rounded-[2rem] border border-white/10 p-5 shadow-2xl shadow-black/30 sm:min-h-[420px] sm:p-7">
              <div
                className="absolute inset-0 bg-gradient-to-br from-violet-500/[0.12] via-transparent to-cyan-300/[0.08]"
                aria-hidden="true"
              />
              <div className="relative flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <span className="grid size-10 place-items-center rounded-xl border border-violet-300/20 bg-violet-300/10 text-violet-200">
                    <Sparkles className="size-5" />
                  </span>
                  <div>
                    <p className="text-sm font-bold text-white">Resume intelligence</p>
                    <p className="mt-0.5 text-xs text-slate-400">
                      A clearer view of your next move
                    </p>
                  </div>
                </div>
                <span className="size-2 rounded-full bg-cyan-300 shadow-[0_0_16px_rgba(103,232,249,.9)]" />
              </div>
              <div className="relative mt-7 rounded-2xl border border-white/[0.08] bg-slate-950/35 p-4 sm:mt-9 sm:p-5">
                <div className="flex items-center gap-2 border-b border-white/[0.08] pb-4">
                  <span className="size-2 rounded-full bg-rose-300/70" />
                  <span className="size-2 rounded-full bg-amber-200/70" />
                  <span className="size-2 rounded-full bg-emerald-300/70" />
                  <span className="ml-2 text-[10px] font-semibold uppercase tracking-[0.16em] text-slate-500">
                    Role alignment
                  </span>
                </div>
                <div className="mt-5 space-y-4">
                  {[
                    {
                      label: "Experience signals",
                      detail: "Relevant context for the role",
                      icon: Check,
                      tint: "text-cyan-200 bg-cyan-300/10 border-cyan-200/10",
                    },
                    {
                      label: "Skills & keywords",
                      detail: "Clear strengths and skill gaps",
                      icon: Sparkles,
                      tint: "text-violet-200 bg-violet-300/10 border-violet-200/10",
                    },
                    {
                      label: "Targeted suggestions",
                      detail: "Practical ideas to move forward",
                      icon: ArrowRight,
                      tint: "text-indigo-200 bg-indigo-300/10 border-indigo-200/10",
                    },
                  ].map((item) => (
                    <div
                      key={item.label}
                      className="flex items-center gap-3 rounded-xl border border-white/[0.06] bg-white/[0.025] p-3.5 transition duration-300 hover:translate-x-1 hover:border-white/15 sm:p-4"
                    >
                      <span
                        className={`grid size-9 shrink-0 place-items-center rounded-lg border ${item.tint}`}
                      >
                        <item.icon className="size-4" />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block text-sm font-semibold text-slate-100">
                          {item.label}
                        </span>
                        <span className="mt-1 block text-xs text-slate-400">{item.detail}</span>
                      </span>
                      <Sparkles className="size-3.5 shrink-0 text-violet-300/70" />
                    </div>
                  ))}
                </div>
                <div className="mt-5 flex items-center gap-2 text-xs text-slate-400">
                  <Sparkles className="size-3.5 text-violet-300" /> Insight built around the role
                  you want.
                </div>
              </div>
              <div className="absolute -bottom-3 right-4 flex items-center gap-2 rounded-xl border border-cyan-200/15 bg-slate-900/85 px-3 py-2 text-xs font-semibold text-cyan-100 shadow-xl backdrop-blur-xl sm:bottom-5 sm:-right-4 sm:px-4 sm:py-3">
                <span className="size-2 rounded-full bg-cyan-300 animate-pulse" /> A better next
                step starts here
              </div>
            </div>
          </div>
        </div>
      </section>

      <section id="analyzer" className="scroll-mt-24 px-4 pb-20 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-6xl">
          <div className="mb-7 flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
            <div>
              <p className="section-kicker">Start with the role</p>
              <h2 className="mt-2 text-2xl font-bold tracking-tight sm:text-3xl">
                Bring your experience into focus.
              </h2>
            </div>
            <p className="max-w-md text-sm leading-6 text-muted-foreground">
              Your resume and job description are all we need to create a focused, role-specific
              analysis.
            </p>
          </div>
          <form
            className="glass-panel rounded-[1.75rem] p-5 shadow-2xl shadow-black/20 sm:p-7 lg:p-8"
            onSubmit={(e) => {
              e.preventDefault();
              if (file && ready) analyze.mutate({ file, jobDescription: jobDescription.trim() });
            }}
          >
            <div className="grid gap-6 lg:grid-cols-[.95fr_1.05fr] lg:gap-8">
              <div>
                <label className="text-sm font-bold" htmlFor="resume-file">
                  <span className="mr-2 text-violet-300">01</span>Your resume
                </label>
                <input
                  ref={inputRef}
                  id="resume-file"
                  type="file"
                  accept=".pdf,.docx"
                  className="sr-only"
                  aria-label="Resume file"
                  onChange={(e) => {
                    chooseFile(e.target.files?.[0]);
                    e.target.value = "";
                  }}
                />
                {file ? (
                  <div className="upload-zone mt-3 grid min-h-56 place-items-center rounded-2xl border p-4">
                    <div className="flex w-full items-center gap-3 rounded-xl border border-white/10 bg-slate-950/40 p-3.5 sm:p-4">
                      <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-violet-400/10 text-violet-200">
                        <FileText className="size-5" />
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-semibold">{file.name}</p>
                        <p className="mt-1 text-xs text-muted-foreground">
                          {file.size >= 1024 * 1024
                            ? `${(file.size / (1024 * 1024)).toFixed(1)} MB`
                            : `${(file.size / 1024).toFixed(0)} KB`}{" "}
                          · Ready to analyze
                        </p>
                      </div>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon-sm"
                        aria-label="Remove resume"
                        onClick={() => {
                          setFile(null);
                          analyze.reset();
                        }}
                      >
                        <X />
                      </Button>
                    </div>
                  </div>
                ) : (
                  <label
                    htmlFor="resume-file"
                    onDragOver={(e) => {
                      e.preventDefault();
                      setDragging(true);
                    }}
                    onDragLeave={() => setDragging(false)}
                    onDrop={(e) => {
                      e.preventDefault();
                      setDragging(false);
                      chooseFile(e.dataTransfer.files[0]);
                    }}
                    className={cn(
                      "upload-zone mt-3 flex min-h-56 cursor-pointer flex-col items-center justify-center gap-3 rounded-2xl border border-dashed px-4 text-center transition duration-200 hover:-translate-y-0.5 hover:border-violet-300/50 hover:bg-violet-300/[0.04]",
                      dragging && "is-dragging",
                    )}
                  >
                    <span className="grid size-12 place-items-center rounded-2xl border border-violet-200/15 bg-violet-300/[0.08] text-violet-200">
                      <UploadCloud className="size-5" />
                    </span>
                    <span className="text-sm font-semibold text-slate-100">
                      Drop your resume here, or <span className="text-cyan-200">browse files</span>
                    </span>
                    <span className="text-xs text-muted-foreground">PDF or DOCX · up to 5 MB</span>
                  </label>
                )}
                {fileError && <p className="mt-2 text-sm text-destructive">{fileError}</p>}
              </div>

              <div>
                <div className="flex items-center justify-between gap-2">
                  <label htmlFor="job-description" className="text-sm font-bold">
                    <span className="mr-2 text-cyan-300">02</span>Job description
                  </label>
                  <span className="text-xs text-muted-foreground">
                    {jobDescription.length.toLocaleString()} / 20,000
                  </span>
                </div>
                <Textarea
                  id="job-description"
                  value={jobDescription}
                  maxLength={20000}
                  onChange={(e) => setJobDescription(e.target.value)}
                  placeholder="Paste the full job posting here…"
                  className="job-description-input mt-3 min-h-56 resize-y rounded-2xl border-white/10 bg-slate-950/35 p-4 leading-6 placeholder:text-slate-500 focus-visible:ring-violet-300/60 sm:p-5"
                />
              </div>
            </div>

            {analyze.isError && (
              <div
                role="alert"
                className="mt-6 flex items-start gap-3 rounded-xl border border-destructive/30 bg-danger-soft p-4 text-sm"
              >
                <AlertTriangle className="mt-0.5 size-4 shrink-0 text-destructive" />
                <div className="min-w-0">
                  <p className="font-bold">No analysis was produced.</p>
                  <p className="mt-1 text-muted-foreground">{analyze.error.message}</p>
                </div>
              </div>
            )}

            <div className="mt-6 flex flex-col-reverse items-stretch gap-4 border-t border-white/[0.08] pt-6 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-xs leading-5 text-muted-foreground">
                Your original resume is preserved. Analysis is tailored to this job description.
              </p>
              <Button
                type="submit"
                size="xl"
                variant="brand"
                disabled={!ready || analyze.isPending}
                className="min-h-12 rounded-xl px-6 shadow-glow transition duration-200 hover:-translate-y-0.5 disabled:translate-y-0"
              >
                {analyze.isPending ? (
                  <>
                    <Loader2 className="animate-spin" /> Analyzing with AI…
                  </>
                ) : (
                  "Analyze My Resume"
                )}
              </Button>
            </div>
          </form>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 pb-20 sm:px-6 lg:px-8">
        <div className="mb-8 max-w-xl">
          <p className="section-kicker">More signal, less guesswork</p>
          <h2 className="mt-2 text-2xl font-bold tracking-tight sm:text-3xl">
            A smarter way to get application-ready.
          </h2>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {features.map((f) => (
            <div
              key={f.title}
              className="feature-card rounded-2xl border p-5 transition duration-300 hover:-translate-y-1 hover:border-violet-300/30 sm:p-6"
            >
              <span className="flex size-11 items-center justify-center rounded-xl border border-violet-200/10 bg-gradient-to-br from-violet-300/15 to-cyan-200/5 text-violet-200">
                <f.icon className="size-5" />
              </span>
              <h3 className="mt-5 font-bold">{f.title}</h3>
              <p className="mt-2 text-sm leading-6 text-muted-foreground">{f.text}</p>
            </div>
          ))}
        </div>
      </section>

      <section
        id="how-it-works"
        className="scroll-mt-24 border-y border-white/[0.06] bg-white/[0.018] px-4 py-16 sm:px-6 sm:py-20 lg:px-8"
      >
        <div className="mx-auto max-w-7xl">
          <div className="mx-auto mb-10 max-w-2xl text-center">
            <p className="section-kicker">A clear three-step process</p>
            <h2 className="mt-2 text-2xl font-bold tracking-tight sm:text-3xl">
              From upload to a stronger application.
            </h2>
          </div>
          <div className="grid gap-4 md:grid-cols-3">
            {steps.map((step, index) => (
              <div
                key={step.number}
                className="relative rounded-2xl border border-white/[0.07] bg-slate-900/35 p-5 sm:p-6"
              >
                {index < steps.length - 1 && (
                  <ArrowRight className="absolute -right-3 top-8 z-10 hidden size-5 text-violet-300/70 md:block" />
                )}
                <span className="font-mono text-xs font-bold tracking-[0.16em] text-cyan-200">
                  {step.number}
                </span>
                <h3 className="mt-5 font-bold">{step.title}</h3>
                <p className="mt-2 text-sm leading-6 text-muted-foreground">{step.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
