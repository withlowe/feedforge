"use client";

import { useState } from "react";
import {
  Copy,
  Check,
  ExternalLink,
  Rss,
  FileText,
  Clock,
  Link2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";

export interface FeedItem {
  title: string;
  link: string;
  description: string;
  pubDate?: string;
}

interface FeedResultProps {
  siteTitle: string;
  siteDescription: string;
  items: FeedItem[];
  feedUrl: string;
  sourceUrl: string;
}

export function FeedResult({
  siteTitle,
  siteDescription,
  items,
  feedUrl,
  sourceUrl,
}: FeedResultProps) {
  const [copied, setCopied] = useState(false);

  const copyFeedUrl = async () => {
    try {
      await navigator.clipboard.writeText(feedUrl);
      setCopied(true);
      toast.success("Feed URL copied to clipboard");
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error("Failed to copy");
    }
  };

  return (
    <div className="flex flex-col gap-6">
      {/* Feed URL Card */}
      <div className="rounded-lg border border-border bg-card p-6">
        <div className="flex items-start justify-between gap-4">
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 mb-2">
              <Rss className="h-5 w-5 text-primary flex-shrink-0" />
              <h2 className="text-lg font-semibold text-foreground truncate">
                {siteTitle}
              </h2>
            </div>
            {siteDescription && (
              <p className="text-sm text-muted-foreground mb-4 line-clamp-2">
                {siteDescription}
              </p>
            )}
            <div className="flex items-center gap-2 rounded-md bg-secondary p-3">
              <Link2 className="h-4 w-4 text-muted-foreground flex-shrink-0" />
              <code className="text-xs font-mono text-foreground truncate flex-1">
                {feedUrl}
              </code>
              <Button
                variant="ghost"
                size="sm"
                onClick={copyFeedUrl}
                className="h-8 px-2 text-muted-foreground hover:text-foreground flex-shrink-0"
              >
                {copied ? (
                  <Check className="h-4 w-4 text-green-500" />
                ) : (
                  <Copy className="h-4 w-4" />
                )}
                <span className="sr-only">Copy feed URL</span>
              </Button>
            </div>
          </div>
        </div>
        <div className="flex items-center gap-3 mt-4">
          <Button
            variant="outline"
            size="sm"
            onClick={copyFeedUrl}
            className="border-border text-foreground hover:bg-secondary bg-transparent"
          >
            <Copy className="mr-2 h-3.5 w-3.5" />
            Copy Feed URL
          </Button>
          <Button
            variant="outline"
            size="sm"
            asChild
            className="border-border text-foreground hover:bg-secondary bg-transparent"
          >
            <a href={feedUrl} target="_blank" rel="noopener noreferrer">
              <ExternalLink className="mr-2 h-3.5 w-3.5" />
              Open RSS Feed
            </a>
          </Button>
          <Button
            variant="outline"
            size="sm"
            asChild
            className="border-border text-foreground hover:bg-secondary bg-transparent"
          >
            <a href={sourceUrl} target="_blank" rel="noopener noreferrer">
              <ExternalLink className="mr-2 h-3.5 w-3.5" />
              View Source
            </a>
          </Button>
        </div>
      </div>

      {/* Extracted Items */}
      <div>
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-sm font-medium text-muted-foreground uppercase tracking-wider">
            Extracted Content
          </h3>
          <span className="text-xs text-muted-foreground font-mono">
            {items.length} {items.length === 1 ? "item" : "items"} found
          </span>
        </div>
        {items.length === 0 ? (
          <div className="rounded-lg border border-border bg-card p-8 text-center">
            <FileText className="mx-auto h-8 w-8 text-muted-foreground mb-3" />
            <p className="text-sm text-muted-foreground">
              No extractable content found on this page. Try a page with
              articles, posts, or listings.
            </p>
          </div>
        ) : (
          <div className="flex flex-col divide-y divide-border rounded-lg border border-border bg-card overflow-hidden">
            {items.map((item) => (
              <a
                key={item.link}
                href={item.link}
                target="_blank"
                rel="noopener noreferrer"
                className="group flex items-start gap-4 p-4 hover:bg-secondary/50 transition-colors"
              >
                <div className="flex-1 min-w-0">
                  <h4 className="text-sm font-medium text-foreground group-hover:text-primary transition-colors line-clamp-1">
                    {item.title}
                  </h4>
                  {item.description && (
                    <p className="text-xs text-muted-foreground mt-1 line-clamp-2">
                      {item.description}
                    </p>
                  )}
                  {item.pubDate && (
                    <div className="flex items-center gap-1 mt-2">
                      <Clock className="h-3 w-3 text-muted-foreground" />
                      <span className="text-xs text-muted-foreground font-mono">
                        {new Date(item.pubDate).toLocaleDateString()}
                      </span>
                    </div>
                  )}
                </div>
                <ExternalLink className="h-4 w-4 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity flex-shrink-0 mt-0.5" />
              </a>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
