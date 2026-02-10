import { NextRequest, NextResponse } from "next/server";

export interface ScrapedItem {
  title: string;
  link: string;
  description: string;
  pubDate?: string;
}

export interface ScrapeResult {
  siteTitle: string;
  siteDescription: string;
  items: ScrapedItem[];
  url: string;
}

function extractMetaContent(html: string, name: string): string {
  const patterns = [
    new RegExp(
      `<meta[^>]*name=["']${name}["'][^>]*content=["']([^"']*)["']`,
      "i"
    ),
    new RegExp(
      `<meta[^>]*content=["']([^"']*)["'][^>]*name=["']${name}["']`,
      "i"
    ),
    new RegExp(
      `<meta[^>]*property=["']${name}["'][^>]*content=["']([^"']*)["']`,
      "i"
    ),
    new RegExp(
      `<meta[^>]*content=["']([^"']*)["'][^>]*property=["']${name}["']`,
      "i"
    ),
  ];

  for (const pattern of patterns) {
    const match = html.match(pattern);
    if (match?.[1]) return match[1];
  }
  return "";
}

function extractTitle(html: string): string {
  const ogTitle = extractMetaContent(html, "og:title");
  if (ogTitle) return ogTitle;

  const titleMatch = html.match(/<title[^>]*>([^<]*)<\/title>/i);
  return titleMatch?.[1]?.trim() || "Untitled";
}

function stripHtml(html: string): string {
  return html
    .replace(/<script[^>]*>[\s\S]*?<\/script>/gi, "")
    .replace(/<style[^>]*>[\s\S]*?<\/style>/gi, "")
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function extractArticles(html: string, baseUrl: string): ScrapedItem[] {
  const items: ScrapedItem[] = [];
  const seen = new Set<string>();

  // Strategy 1: Look for <article> tags
  const articleRegex =
    /<article[^>]*>([\s\S]*?)<\/article>/gi;
  let match: RegExpExecArray | null;

  match = articleRegex.exec(html);
  while (match !== null) {
    const articleHtml = match[1];
    const item = extractItemFromBlock(articleHtml, baseUrl);
    if (item && !seen.has(item.link)) {
      seen.add(item.link);
      items.push(item);
    }
    match = articleRegex.exec(html);
  }

  if (items.length >= 3) return items.slice(0, 30);

  // Strategy 2: Look for headings with links
  const headingLinkRegex =
    /<h[1-3][^>]*>\s*<a[^>]*href=["']([^"'#][^"']*)["'][^>]*>([\s\S]*?)<\/a>\s*<\/h[1-3]>/gi;
  match = headingLinkRegex.exec(html);
  while (match !== null) {
    const link = resolveUrl(match[1], baseUrl);
    const title = stripHtml(match[2]);
    if (title && link && !seen.has(link) && title.length > 5) {
      seen.add(link);
      items.push({
        title,
        link,
        description: "",
      });
    }
    match = headingLinkRegex.exec(html);
  }

  if (items.length >= 3) return items.slice(0, 30);

  // Strategy 3: Look for list items or divs with links and text
  const blockPatterns = [
    /<li[^>]*>([\s\S]*?)<\/li>/gi,
    /<div[^>]*class=["'][^"']*(?:post|entry|item|article|card|story|news)[^"']*["'][^>]*>([\s\S]*?)<\/div>/gi,
  ];

  for (const pattern of blockPatterns) {
    match = pattern.exec(html);
    while (match !== null) {
      const blockHtml = match[1] || match[0];
      const item = extractItemFromBlock(blockHtml, baseUrl);
      if (item && !seen.has(item.link) && item.title.length > 10) {
        seen.add(item.link);
        items.push(item);
      }
      match = pattern.exec(html);
    }
    if (items.length >= 5) break;
  }

  return items.slice(0, 30);
}

function extractItemFromBlock(
  blockHtml: string,
  baseUrl: string
): ScrapedItem | null {
  // Find first meaningful link
  const linkMatch = blockHtml.match(
    /<a[^>]*href=["']([^"'#][^"']*)["'][^>]*>([\s\S]*?)<\/a>/i
  );
  if (!linkMatch) return null;

  const link = resolveUrl(linkMatch[1], baseUrl);
  let title = stripHtml(linkMatch[2]);

  // Try to get a heading as title instead
  const headingMatch = blockHtml.match(/<h[1-6][^>]*>([\s\S]*?)<\/h[1-6]>/i);
  if (headingMatch) {
    const headingText = stripHtml(headingMatch[1]);
    if (headingText.length > 3) title = headingText;
  }

  if (!title || title.length < 3) return null;

  // Get description from paragraph
  const pMatch = blockHtml.match(/<p[^>]*>([\s\S]*?)<\/p>/i);
  const description = pMatch ? stripHtml(pMatch[1]).slice(0, 300) : "";

  // Try to find a date
  const timeMatch = blockHtml.match(
    /<time[^>]*datetime=["']([^"']*)["'][^>]*>/i
  );
  const pubDate = timeMatch?.[1] || undefined;

  return { title, link, description, pubDate };
}

function resolveUrl(url: string, base: string): string {
  try {
    return new URL(url, base).href;
  } catch {
    return url;
  }
}

export async function POST(request: NextRequest) {
  try {
    const { url } = await request.json();

    if (!url || typeof url !== "string") {
      return NextResponse.json(
        { error: "URL is required" },
        { status: 400 }
      );
    }

    let parsedUrl: URL;
    try {
      parsedUrl = new URL(url);
    } catch {
      return NextResponse.json(
        { error: "Invalid URL format" },
        { status: 400 }
      );
    }

    const response = await fetch(parsedUrl.href, {
      headers: {
        "User-Agent":
          "Mozilla/5.0 (compatible; FeedForge/1.0; +https://feedforge.app)",
        Accept: "text/html,application/xhtml+xml",
      },
      signal: AbortSignal.timeout(15000),
    });

    if (!response.ok) {
      return NextResponse.json(
        { error: `Failed to fetch: HTTP ${response.status}` },
        { status: 502 }
      );
    }

    const html = await response.text();
    const siteTitle = extractTitle(html);
    const siteDescription =
      extractMetaContent(html, "description") ||
      extractMetaContent(html, "og:description") ||
      "";
    const items = extractArticles(html, parsedUrl.origin);

    const result: ScrapeResult = {
      siteTitle,
      siteDescription: siteDescription.slice(0, 500),
      items,
      url: parsedUrl.href,
    };

    return NextResponse.json(result);
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Unknown error occurred";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
