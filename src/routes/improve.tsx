import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, Check, Copy, Download, FileCheck2, Sparkles } from "lucide-react";
import { toast } from "sonner";

import { EmptyState } from "@/components/EmptyState";
import { SourceBanner } from "@/components/SourceBanner";
import { Button } from "@/components/ui/button";
import { downloadFileRef } from "@/lib/download";
import { useSession } from "@/lib/session-store";

export const Route = createFileRoute("/improve")({
  head: () => ({
    meta: [
      { title: "Improved resume – Resumind AI" },
      {
        name: "description",
        content: "Your AI-improved resume, with the changes made and download options.",
      },
      { property: "og:title", content: "Improved resume – Resumind AI" },
      {
        property: "og:description",
        content: "Your AI-improved resume, with the changes made and download options.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: Improve,
});

function Improve() {
  const { improvement } = useSession();

  if (!improvement) {
    return (
      <EmptyState
        title="No improved resume yet"
        text="Analyze a resume first, then choose “Next – Improve My Resume” on the results page."
      />
    );
  }

  const isSample = improvement.source === "sample";
  const hasFiles = Boolean(improvement.docx || improvement.pdf);

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-7 sm:px-6 sm:py-10 lg:px-8">
      <div>
        <Link
          to="/results"
          className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.12em] text-cyan-200 transition hover:text-white"
        >
          <ArrowRight className="size-3 rotate-180" /> Back to analysis
        </Link>
        <p className="section-kicker mt-5">A stronger version, ready for your review</p>
        <h1 className="mt-2 text-3xl font-extrabold tracking-tight sm:text-4xl">
          Resume improvements
        </h1>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-muted-foreground">
          Your uploaded original remains unchanged. Review the suggested edits and download the
          format that works for you.
        </p>
      </div>

      <SourceBanner source={improvement.source} what="improvements" />

      {(improvement.candidateName || improvement.targetRole) && (
        <section className="dashboard-panel rounded-2xl border border-white/[0.07] p-5 sm:p-6">
          <p className="section-kicker">Improved for this application</p>
          <div className="mt-3 grid gap-4 sm:grid-cols-2">
            {improvement.candidateName && (
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  Candidate
                </p>
                <p className="mt-1 text-sm font-semibold">{improvement.candidateName}</p>
              </div>
            )}
            {improvement.targetRole && (
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  Target role
                </p>
                <p className="mt-1 text-sm font-semibold">{improvement.targetRole}</p>
              </div>
            )}
          </div>
        </section>
      )}

      <section className="dashboard-panel rounded-2xl border border-white/[0.07] p-5 sm:p-6">
        <div className="flex items-center gap-3">
          <span className="grid size-10 place-items-center rounded-xl border border-cyan-200/10 bg-cyan-200/[0.06] text-cyan-200">
            <FileCheck2 className="size-5" />
          </span>
          <div>
            <h2 className="text-base font-bold">Download your improved resume</h2>
            <p className="mt-0.5 text-xs text-muted-foreground">Choose a supported file format</p>
          </div>
        </div>
        <p className="mt-1 text-sm text-muted-foreground">
          {isSample
            ? "Downloads are switched off for sample data because no real resume was improved."
            : hasFiles
              ? "Your improved resume keeps the original layout as closely as possible."
              : "The workflow returned improved text only, without a DOCX or PDF file."}
        </p>
        <div className="mt-4 flex flex-col gap-2 sm:flex-row">
          {improvement.docx && (
            <Button
              size="lg"
              variant="outline"
              className="rounded-xl border-white/10 bg-white/[0.035] hover:bg-white/[0.08]"
              onClick={() => downloadFileRef(improvement.docx!)}
            >
              <Download /> Download DOCX
            </Button>
          )}
          {improvement.pdf && (
            <Button
              size="lg"
              variant="brand"
              className="rounded-xl shadow-glow"
              onClick={() => downloadFileRef(improvement.pdf!)}
            >
              <Download /> Download Improved Resume (PDF)
            </Button>
          )}
        </div>
      </section>

      {(improvement.summary ||
        improvement.changes.length > 0 ||
        improvement.addedKeywords.length > 0) && (
        <div className="grid gap-6 md:grid-cols-2">
          <section className="dashboard-panel rounded-2xl border border-white/[0.07] p-5 sm:p-6">
            <h2 className="text-base font-bold">What changed</h2>
            {improvement.summary && (
              <p className="mt-3 text-sm text-muted-foreground">{improvement.summary}</p>
            )}
            <ul className="mt-4 space-y-3">
              {improvement.changes.map((c) => (
                <li key={c} className="grid grid-cols-[auto_minmax(0,1fr)] gap-2.5 text-sm">
                  <Check className="mt-0.5 size-4 text-success" />
                  <span>{c}</span>
                </li>
              ))}
            </ul>
          </section>
          <section className="dashboard-panel rounded-2xl border border-white/[0.07] p-5 sm:p-6">
            <div className="flex items-center gap-2">
              <Sparkles className="size-4 text-violet-200" />
              <h2 className="text-base font-bold">Keywords added</h2>
            </div>
            {improvement.addedKeywords.length ? (
              <ul className="mt-4 flex flex-wrap gap-2">
                {improvement.addedKeywords.map((k) => (
                  <li
                    key={k}
                    className="rounded-full border border-primary/20 bg-primary-soft px-3 py-1 text-xs font-semibold text-primary"
                  >
                    {k}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-3 text-sm text-muted-foreground">Nothing reported.</p>
            )}
          </section>
        </div>
      )}

      {improvement.examples.length > 0 && (
        <section className="dashboard-panel rounded-2xl border border-white/[0.07] p-5 sm:p-6">
          <h2 className="text-base font-bold">Before and after</h2>
          <div className="mt-4 space-y-4">
            {improvement.examples.map((ex) => (
              <div
                key={ex.before}
                className="grid items-center gap-3 md:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)]"
              >
                <p className="rounded-xl border border-white/[0.07] bg-white/[0.025] p-3 text-sm text-muted-foreground">
                  {ex.before}
                </p>
                <ArrowRight className="hidden size-4 text-muted-foreground md:block" />
                <p className="rounded-xl border border-success/25 bg-success-soft p-3 text-sm">
                  {ex.after}
                </p>
              </div>
            ))}
          </div>
        </section>
      )}

      {improvement.improvedText && (
        <section className="dashboard-panel rounded-2xl border border-white/[0.07] p-5 sm:p-6">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-base font-bold">Improved resume text</h2>
            <Button
              variant="outline"
              className="rounded-lg border-white/10 bg-white/[0.035]"
              size="sm"
              onClick={() =>
                navigator.clipboard.writeText(improvement.improvedText).then(
                  () => toast.success("Copied"),
                  () => toast.error("Could not copy"),
                )
              }
            >
              <Copy /> Copy
            </Button>
          </div>
          <pre className="mt-4 max-h-[32rem] overflow-auto whitespace-pre-wrap rounded-xl border border-white/[0.07] bg-slate-950/45 p-4 font-sans text-sm leading-relaxed text-slate-200">
            {improvement.improvedText}
          </pre>
        </section>
      )}
    </div>
  );
}
