"use client";

import { useState } from "react";
import { toast } from "sonner";
import { SiteHeader } from "@/components/site-header";
import { FeedForm } from "@/components/feed-form";
import { FeedResult, type FeedItem } from "@/components/feed-result";
import { HowItWorks } from "@/components/how-it-works";

interface ScrapeResult {
  siteTitle: string;
  siteDescription: string;
  items: FeedItem[];
  url: string;
}

export default function Home() {
  const [isLoading, setIsLoading] = useState(false);
  const [result, setResult] = useState<ScrapeResult | null>(null);
  const [feedUrl, setFeedUrl] = useState<string>("");

  const handleScrape = async (url: string) => {
    setIsLoading(true);
    setResult(null);

    try {
      const response = await fetch("/api/scrape", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url }),
      });

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error || "Failed to scrape website");
      }

      const data: ScrapeResult = await response.json();
      setResult(data);

      // Build the feed URL
      const origin = window.location.origin;
      const feedLink = `${origin}/api/feed?url=${encodeURIComponent(url)}`;
      setFeedUrl(feedLink);

      if (data.items.length === 0) {
        toast.warning(
          "No extractable content found. Try a page with articles or posts."
        );
      } else {
        toast.success(
          `Found ${data.items.length} items from ${data.siteTitle}`
        );
      }
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Something went wrong";
      toast.error(message);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <SiteHeader />
      <main className="flex-1">
        <div className="mx-auto max-w-3xl px-4 py-12">
          {/* Hero */}
          <div className="mb-10">
            <h1 className="text-3xl font-bold tracking-tight text-foreground mb-3 text-balance">
              Generate RSS feeds from any website
            </h1>
            <p className="text-base text-muted-foreground leading-relaxed max-w-xl">
              Turn any website into a subscribable RSS feed. Paste a URL below
              and FeedForge will extract the content and produce a live feed you
              can add to your reader.
            </p>
          </div>

          {/* Form */}
          <div className="mb-10">
            <FeedForm onScrape={handleScrape} isLoading={isLoading} />
          </div>

          {/* Result */}
          {result && (
            <div className="mb-12">
              <FeedResult
                siteTitle={result.siteTitle}
                siteDescription={result.siteDescription}
                items={result.items}
                feedUrl={feedUrl}
                sourceUrl={result.url}
              />
            </div>
          )}

          {/* How it works */}
          {!result && (
            <div>
              <h2 className="text-xs font-mono text-muted-foreground uppercase tracking-wider mb-4">
                How it works
              </h2>
              <HowItWorks />

              {/* Features */}
              <div className="mt-10 rounded-lg border border-border bg-card p-6">
                <h3 className="text-sm font-semibold text-foreground mb-4">
                  Features
                </h3>
                <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                  {[
                    {
                      label: "No signup required",
                      desc: "Just paste and go",
                    },
                    {
                      label: "Valid RSS 2.0",
                      desc: "Compatible with all readers",
                    },
                    {
                      label: "Live feeds",
                      desc: "Re-scraped on every request",
                    },
                    {
                      label: "Smart extraction",
                      desc: "Articles, posts, headlines",
                    },
                  ].map((feature) => (
                    <div
                      key={feature.label}
                      className="flex items-baseline gap-2"
                    >
                      <div className="h-1.5 w-1.5 rounded-full bg-primary flex-shrink-0 mt-1" />
                      <div>
                        <span className="text-sm font-medium text-foreground">
                          {feature.label}
                        </span>
                        <span className="text-sm text-muted-foreground">
                          {" "}
                          &mdash; {feature.desc}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      </main>

      {/* Footer */}
      <footer className="border-t border-border">
        <div className="mx-auto max-w-3xl px-4 py-4 flex items-center justify-between">
          <span className="text-xs text-muted-foreground">
            FeedForge &mdash; RSS feed generator
          </span>
          <span className="text-xs text-muted-foreground font-mono">
            RSS 2.0 + Atom
          </span>
        </div>
      </footer>
    </div>
  );
}
