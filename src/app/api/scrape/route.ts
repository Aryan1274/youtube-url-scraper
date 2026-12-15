import crypto from "crypto";
import { NextResponse } from "next/server";
import { parseKeywords, scrapeYouTube, type SortOption } from "@/lib/youtube-scraper";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

const VALID_SORTS = new Set<SortOption>(["relevance", "views", "trending", "latest"]);

export async function POST(req: Request) {
  let body: {
    keywords?: string;
    count?: number;
    verifyActive?: boolean;
    sortBy?: string;
  };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const keywords = parseKeywords(String(body.keywords ?? ""));
  const count = Math.floor(Number(body.count));
  const sortBy: SortOption = VALID_SORTS.has(body.sortBy as SortOption)
    ? (body.sortBy as SortOption)
    : "relevance";

  if (keywords.length === 0) {
    return NextResponse.json(
      { error: "Enter at least one topic or keyword." },
      { status: 400 },
    );
  }
  if (keywords.length > 20) {
    return NextResponse.json(
      { error: "Please use 20 keywords or fewer." },
      { status: 400 },
    );
  }
  if (!Number.isFinite(count) || count < 1 || count > 500) {
    return NextResponse.json(
      { error: "Number of URLs must be between 1 and 500." },
      { status: 400 },
    );
  }

  const jobId = crypto.randomUUID();

  try {
    const result = await scrapeYouTube(keywords, count, {
      verifyActive: body.verifyActive !== false,
      sortBy,
      maxDurationMs: 48_000,
    });

    const videos = result.items.map((it, idx) => ({
      id: crypto.randomUUID(),
      jobId,
      position: idx + 1,
      ...it,
      active: true,
    }));

    const job = {
      id: jobId,
      keywords: keywords.join(", "),
      requested: count,
      found: videos.length,
      checked: result.checked,
      inactiveSkipped: result.inactiveSkipped,
      status: "completed",
      error: null,
      createdAt: new Date().toISOString(),
    };

    return NextResponse.json({ job, videos });
  } catch (e) {
    const message = e instanceof Error ? e.message : "Scrape failed";
    return NextResponse.json({ error: message }, { status: 502 });
  }
}
