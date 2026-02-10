import { NextRequest, NextResponse } from "next/server";

function escapeXml(str: string): string {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function stripHtml(html: string): string {
  return html
    .replace(/<script[^>]*>[\s\S]*?<\/script>/gi, "")
    .replace(/<style[^>]*>[\s\S]*?<\/style>/gi, "")
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function extractTitle(html: string): string {
  const ogMatch = html.match(
    /<meta[^>]*property=["']og:title["'][^>]*content=["']([^"']*)["']/i
  );
  if (ogMatch?.[1]) return ogMatch[1];

  const titleMatch = html.match(/<title[^>]*>([^<]*)<\/title>/i);
  return titleMatch?.[1]?.trim() || "Untitled Feed";
}

function extractDescription(html: string): string {
  const patterns = [
    /<meta[^>]*name=["']description["'][^>]*content=["']([^"']*)["']/i,
    /<meta[^>]*property=["']og:description["'][^>]*content=["']([^"']*)["']/i,
  ];
  for (const p of patterns) {
    const m = html.match(p);
    if (m?.[1]) return m[1];
  }
  return "";
}

interface FeedItem {
  title: string;
  link: string;
  description: string;
  pubDate?: string;
}

function extractArticles(html: string, baseUrl: string): FeedItem[] {
  const items: FeedItem[] = [];
  const seen = new Set<string>();

  function resolveUrl(url: string): string {
    try {
      return new URL(url, baseUrl).href;
    } catch {
      return url;
    }
  }

  function extractFromBlock(blockHtml: string): FeedItem | null {
    const linkMatch = blockHtml.match(
      /<a[^>]*href=["']([^"'#][^"']*)["'][^>]*>([\s\S]*?)<\/a>/i
    );
    if (!linkMatch) return null;

    const link = resolveUrl(linkMatch[1]);
    let title = stripHtml(linkMatch[2]);

    const headingMatch = blockHtml.match(/<h[1-6][^>]*>([\s\S]*?)<\/h[1-6]>/i);
    if (headingMatch) {
      const headingText = stripHtml(headingMatch[1]);
      if (headingText.length > 3) title = headingText;
    }

    if (!title || title.length < 3) return null;

    const pMatch = blockHtml.match(/<p[^>]*>([\s\S]*?)<\/p>/i);
    const description = pMatch ? stripHtml(pMatch[1]).slice(0, 300) : "";

    const timeMatch = blockHtml.match(
      /<time[^>]*datetime=["']([^"']*)["'][^>]*>/i
    );
    const pubDate = timeMatch?.[1] || undefined;

    return { title, link, description, pubDate };
  }

  // Article tags
  const articleRegex = /<article[^>]*>([\s\S]*?)<\/article>/gi;
  let match = articleRegex.exec(html);
  while (match !== null) {
    const item = extractFromBlock(match[1]);
    if (item && !seen.has(item.link)) {
      seen.add(item.link);
      items.push(item);
    }
    match = articleRegex.exec(html);
  }

  if (items.length >= 3) return items.slice(0, 30);

  // Headings with links
  const headingLinkRegex =
    /<h[1-3][^>]*>\s*<a[^>]*href=["']([^"'#][^"']*)["'][^>]*>([\s\S]*?)<\/a>\s*<\/h[1-3]>/gi;
  match = headingLinkRegex.exec(html);
  while (match !== null) {
    const link = resolveUrl(match[1]);
    const title = stripHtml(match[2]);
    if (title && link && !seen.has(link) && title.length > 5) {
      seen.add(link);
      items.push({ title, link, description: "" });
    }
    match = headingLinkRegex.exec(html);
  }

  if (items.length >= 3) return items.slice(0, 30);

  // List items / card divs
  const blockPatterns = [
    /<li[^>]*>([\s\S]*?)<\/li>/gi,
    /<div[^>]*class=["'][^"']*(?:post|entry|item|article|card|story|news)[^"']*["'][^>]*>([\s\S]*?)<\/div>/gi,
  ];

  for (const pattern of blockPatterns) {
    match = pattern.exec(html);
    while (match !== null) {
      const blockHtml = match[1] || match[0];
      const item = extractFromBlock(blockHtml);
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

export async function GET(request: NextRequest) {
  const url = request.nextUrl.searchParams.get("url");

  if (!url) {
    return new NextResponse("Missing url parameter", { status: 400 });
  }

  let parsedUrl: URL;
  try {
    parsedUrl = new URL(url);
  } catch {
    return new NextResponse("Invalid URL", { status: 400 });
  }

  try {
    const response = await fetch(parsedUrl.href, {
      headers: {
        "User-Agent":
          "Mozilla/5.0 (compatible; FeedForge/1.0; +https://feedforge.app)",
        Accept: "text/html,application/xhtml+xml",
      },
      signal: AbortSignal.timeout(15000),
    });

    if (!response.ok) {
      return new NextResponse(`Failed to fetch: HTTP ${response.status}`, {
        status: 502,
      });
    }

    const html = await response.text();
    const siteTitle = extractTitle(html);
    const siteDescription = extractDescription(html);
    const items = extractArticles(html, parsedUrl.origin);

    const now = new Date().toUTCString();
    const rssXml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>${escapeXml(siteTitle)}</title>
    <link>${escapeXml(parsedUrl.href)}</link>
    <description>${escapeXml(siteDescription || `RSS feed generated from ${parsedUrl.hostname}`)}</description>
    <lastBuildDate>${now}</lastBuildDate>
    <generator>FeedForge</generator>
    <atom:link href="${escapeXml(request.nextUrl.href)}" rel="self" type="application/rss+xml"/>
${items
  .map(
    (item) => `    <item>
      <title>${escapeXml(item.title)}</title>
      <link>${escapeXml(item.link)}</link>
      <description>${escapeXml(item.description)}</description>
      <guid isPermaLink="true">${escapeXml(item.link)}</guid>${
        item.pubDate
          ? `\n      <pubDate>${new Date(item.pubDate).toUTCString()}</pubDate>`
          : ""
      }
    </item>`
  )
  .join("\n")}
  </channel>
</rss>`;

    return new NextResponse(rssXml, {
      headers: {
        "Content-Type": "application/rss+xml; charset=utf-8",
        "Cache-Control": "public, max-age=3600, s-maxage=3600",
      },
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Unknown error occurred";
    return new NextResponse(`Error: ${message}`, { status: 500 });
  }
}
