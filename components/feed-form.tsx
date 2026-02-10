"use client";

import React from "react"

import { useState } from "react";
import { Loader2, Rss, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

interface FeedFormProps {
  onScrape: (url: string) => Promise<void>;
  isLoading: boolean;
}

export function FeedForm({ onScrape, isLoading }: FeedFormProps) {
  const [url, setUrl] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!url.trim()) return;
    await onScrape(url.trim());
  };

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
      <div className="flex flex-col gap-2">
        <label
          htmlFor="url-input"
          className="text-sm font-medium text-muted-foreground"
        >
          Website URL
        </label>
        <div className="flex gap-3">
          <div className="relative flex-1">
            <Rss className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              id="url-input"
              type="url"
              placeholder="https://example.com/blog"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              className="h-12 pl-10 bg-secondary text-foreground border-border placeholder:text-muted-foreground focus-visible:ring-primary"
              required
              disabled={isLoading}
            />
          </div>
          <Button
            type="submit"
            disabled={isLoading || !url.trim()}
            className="h-12 px-6 bg-primary text-primary-foreground hover:bg-primary/90"
          >
            {isLoading ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Scanning
              </>
            ) : (
              <>
                Generate Feed
                <ArrowRight className="ml-2 h-4 w-4" />
              </>
            )}
          </Button>
        </div>
      </div>
      <p className="text-xs text-muted-foreground">
        Paste any website URL to extract content and generate a subscribable RSS
        feed.
      </p>
    </form>
  );
}
