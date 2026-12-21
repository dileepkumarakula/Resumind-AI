import { Link } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";

export function EmptyState({ title, text }: { title: string; text: string }) {
  return (
    <div className="mx-auto max-w-md px-4 py-24 text-center">
      <h1 className="text-2xl font-bold tracking-tight">{title}</h1>
      <p className="mt-2 text-sm text-muted-foreground">{text}</p>
      <Button asChild className="mt-6">
        <Link to="/">Analyze a resume</Link>
      </Button>
    </div>
  );
}
