import { scoreLevel } from "@/lib/analysis";
import { cn } from "@/lib/utils";

const tone = { good: "text-success", fair: "text-warning", low: "text-destructive" } as const;
const label = { good: "Strong", fair: "Needs work", low: "Low" } as const;

export function ScoreRing({ score, title }: { score: number; title: string }) {
  const level = scoreLevel(score);
  const r = 52;
  const c = 2 * Math.PI * r;
  return (
    <div className="flex flex-col items-center gap-3">
      <div className="relative size-44 sm:size-48">
        <svg
          viewBox="0 0 120 120"
          className="size-full -rotate-90"
          role="img"
          aria-label={`${title}: ${score}%`}
        >
          <circle cx="60" cy="60" r={r} fill="none" strokeWidth="9" className="score-ring-track" />
          <circle
            cx="60"
            cy="60"
            r={r}
            fill="none"
            strokeWidth="9"
            strokeLinecap="round"
            stroke="currentColor"
            strokeDasharray={c}
            strokeDashoffset={c * (1 - score / 100)}
            className={cn(
              "score-ring-progress transition-[stroke-dashoffset] duration-1000 ease-out",
              tone[level],
            )}
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-4xl font-extrabold tracking-tight">
            {score}
            <span className="text-xl text-slate-400">%</span>
          </span>
          <span className={cn("text-xs font-semibold", tone[level])}>{label[level]}</span>
        </div>
      </div>
      <p className="text-sm font-semibold text-muted-foreground">{title}</p>
    </div>
  );
}
