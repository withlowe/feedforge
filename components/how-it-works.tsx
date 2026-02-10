import { Globe, ScanSearch, Rss } from "lucide-react";

const steps = [
  {
    icon: Globe,
    title: "Paste a URL",
    description:
      "Enter the URL of any website, blog, or news page that lacks an RSS feed.",
  },
  {
    icon: ScanSearch,
    title: "Content Extraction",
    description:
      "FeedForge scans the page and extracts articles, posts, headlines, and links.",
  },
  {
    icon: Rss,
    title: "Subscribe",
    description:
      "Get a live RSS feed URL you can add to any reader. It refreshes on every request.",
  },
];

export function HowItWorks() {
  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
      {steps.map((step, i) => (
        <div
          key={step.title}
          className="rounded-lg border border-border bg-card p-5 flex flex-col gap-3"
        >
          <div className="flex items-center gap-3">
            <div className="flex h-8 w-8 items-center justify-center rounded-md bg-secondary text-muted-foreground">
              <step.icon className="h-4 w-4" />
            </div>
            <span className="text-xs font-mono text-muted-foreground uppercase tracking-wider">
              Step {i + 1}
            </span>
          </div>
          <h3 className="text-sm font-semibold text-foreground">
            {step.title}
          </h3>
          <p className="text-xs text-muted-foreground leading-relaxed">
            {step.description}
          </p>
        </div>
      ))}
    </div>
  );
}
