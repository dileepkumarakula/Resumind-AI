import { Link } from "@tanstack/react-router";
import { ArrowUpRight, FileCheck2 } from "lucide-react";

export function SiteHeader() {
  return (
    <header className="no-print sticky top-0 z-40 border-b border-white/10 bg-background/75 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <Link to="/" className="flex min-w-0 items-center gap-2.5">
          <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-brand-gradient text-white shadow-glow">
            <FileCheck2 className="size-5" />
          </span>
          <span className="truncate text-lg font-bold tracking-tight">
            Resumind <span className="text-brand-gradient">AI</span>
          </span>
        </Link>
        <nav
          aria-label="Main navigation"
          className="flex shrink-0 items-center gap-2 text-sm font-medium"
        >
          <a
            href="/#how-it-works"
            className="hidden rounded-lg px-3 py-2 text-muted-foreground transition-colors hover:text-foreground sm:inline-flex"
          >
            How it works
          </a>
          <Link
            to="/"
            className="inline-flex items-center gap-2 rounded-xl border border-white/10 bg-white/[0.04] px-3.5 py-2 text-xs font-bold text-foreground transition hover:border-primary/50 hover:bg-white/[0.08] sm:text-sm"
          >
            Analyze my resume <ArrowUpRight className="size-4 text-cyan-300" />
          </Link>
        </nav>
      </div>
    </header>
  );
}
