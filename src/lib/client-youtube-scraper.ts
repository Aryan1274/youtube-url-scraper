import type { ScrapeJob, ScrapedVideo } from "./client-storage";
import { extractVideoId } from "./file-parser";

export type SortOption = "relevance" | "views" | "trending" | "latest";

type PipedSearchItem = {
  url?: string;
  type?: string;
  title?: string;
  thumbnail?: string;
  uploaderName?: string;
  uploadedDate?: string;
  duration?: number;
  views?: number;
  uploaded?: number;
};

type PipedSearchResponse = {
  items?: PipedSearchItem[];
  nextpage?: string | null;
};

type ClientScrapedItem = {
  videoId: string;
  url: string;
  title: string;
  channel: string;
  duration: string;
  views: string;
  viewsNum: number;
  uploadedNum: number;
  published: string;
  thumbnail: string;
  keyword: string;
};

/**
 * Public Piped API instances tried in order with automatic fallback.
 * Requests run directly from the user's browser (no server IP or YT cookies needed).
 */
const PIPED_INSTANCES = [
  "https://pipedapi.kavin.rocks",
  "https://pipedapi.adminforge.de",
  "https://api.piped.private.coffee",
  "https://pipedapi.tokhmi.xyz",
  "https://pipedapi.moomoo.me",
  "https://piped-api.garudalinux.org",
];

const MAX_PAGES_PER_KEYWORD = 30;

export function parseClientKeywords(input: string): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const part of input.split(/[\n,;]+/)) {
    const k = part.trim().replace(/\s+/g, " ");
    if (k && !seen.has(k.toLowerCase())) {
      seen.add(k.toLowerCase());
      out.push(k);
    }
  }
  return out;
}

function formatDuration(seconds: unknown): string {
  if (typeof seconds !== "number" || !Number.isFinite(seconds)) return "";
  if (seconds < 0) return "LIVE";
  const total = Math.floor(seconds);
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  if (h > 0) {
    return `${h}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
  }
  return `${m}:${String(s).padStart(2, "0")}`;
}

function formatViews(views: unknown): string {
  if (typeof views !== "number" || !Number.isFinite(views) || views < 0) return "";
  if (views >= 1_000_000_000) return `${(views / 1_000_000_000).toFixed(1)}B views`;
  if (views >= 1_000_000) return `${(views / 1_000_000).toFixed(1)}M views`;
  if (views >= 1_000) return `${(views / 1_000).toFixed(1)}K views`;
  return `${views} views`;
}

function mapPipedItems(items: PipedSearchItem[], keyword: string): ClientScrapedItem[] {
  const out: ClientScrapedItem[] = [];
  for (const it of items) {
    if (it.type && it.type !== "stream") continue;
    const rawUrl = it.url || "";
    const videoId =
      extractVideoId(
        rawUrl.startsWith("http") ? rawUrl : `https://www.youtube.com${rawUrl}`,
      ) || "";
    if (!videoId) continue;

    out.push({
      videoId,
      url: `https://www.youtube.com/watch?v=${videoId}`,
      title: it.title || "",
      channel: it.uploaderName || "",
      duration: formatDuration(it.duration),
      views: formatViews(it.views),
      viewsNum: typeof it.views === "number" ? it.views : 0,
      uploadedNum: typeof it.uploaded === "number" ? it.uploaded : 0,
      published: it.uploadedDate || "",
      thumbnail:
        it.thumbnail?.split("?")[0] ||
        `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`,
      keyword,
    });
  }
  return out;
}

async function fetchJsonWithTimeout<T>(url: string, timeoutMs = 10_000): Promise<T> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, { signal: controller.signal });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return (await res.json()) as T;
  } finally {
    clearTimeout(timer);
  }
}

class PipedKeywordSearch {
  private instanceUrl: string | null = null;
  private nextpage: string | null = null;
  private started = false;
  private pages = 0;
  exhausted = false;

  constructor(
    public keyword: string,
    private onStatus?: (msg: string) => void,
  ) {}

  async nextPage(): Promise<ClientScrapedItem[]> {
    if (this.exhausted) return [];
    this.pages++;
    if (this.pages > MAX_PAGES_PER_KEYWORD) {
      this.exhausted = true;
      return [];
    }

    if (!this.started) {
      this.started = true;
      let lastErr: Error | null = null;

      for (const base of PIPED_INSTANCES) {
        try {
          const host = new URL(base).hostname;
          this.onStatus?.(`Searching "${this.keyword}" via ${host}…`);
          const url = `${base}/search?q=${encodeURIComponent(this.keyword)}&filter=videos`;
          const data = await fetchJsonWithTimeout<PipedSearchResponse>(url, 9_000);
          const items = mapPipedItems(data.items ?? [], this.keyword);
          if (items.length === 0 && !data.nextpage) {
            continue;
          }
          this.instanceUrl = base;
          this.nextpage = data.nextpage ?? null;
          if (!this.nextpage) this.exhausted = true;
          return items;
        } catch (err) {
          lastErr = err instanceof Error ? err : new Error("Piped instance error");
          // Automatically try the next backup Piped instance
        }
      }

      this.exhausted = true;
      throw lastErr ?? new Error("All public Piped instances failed");
    }

    if (!this.instanceUrl || !this.nextpage) {
      this.exhausted = true;
      return [];
    }

    try {
      const url = `${this.instanceUrl}/nextpage/search?nextpage=${encodeURIComponent(
        this.nextpage,
      )}&q=${encodeURIComponent(this.keyword)}&filter=videos`;
      const data = await fetchJsonWithTimeout<PipedSearchResponse>(url, 9_000);
      const items = mapPipedItems(data.items ?? [], this.keyword);
      this.nextpage = data.nextpage ?? null;
      if (!this.nextpage || items.length === 0) this.exhausted = true;
      return items;
    } catch {
      this.exhausted = true;
      return [];
    }
  }
}

async function isVideoActiveClient(videoId: string): Promise<boolean> {
  const target = `https://www.youtube.com/watch?v=${videoId}`;
  try {
    const data = await fetchJsonWithTimeout<{ error?: string; title?: string }>(
      `https://noembed.com/embed?url=${encodeURIComponent(target)}`,
      6_000,
    );
    if (data.error) return false;
    return Boolean(data.title);
  } catch {
    // If verification service is unreachable/blocked, assume active since search returned it
    return true;
  }
}

async function mapLimit<T, R>(
  list: T[],
  limit: number,
  fn: (item: T) => Promise<R>,
): Promise<R[]> {
  const results: R[] = new Array(list.length);
  let idx = 0;
  const workers = Array.from({ length: Math.min(limit, list.length) }, async () => {
    while (true) {
      const i = idx++;
      if (i >= list.length) return;
      results[i] = await fn(list[i]);
    }
  });
  await Promise.all(workers);
  return results;
}

function applySortOrder(items: ClientScrapedItem[], sortBy: SortOption): ClientScrapedItem[] {
  if (sortBy === "views") {
    return items.slice().sort((a, b) => b.viewsNum - a.viewsNum);
  }
  if (sortBy === "latest") {
    return items.slice().sort((a, b) => b.uploadedNum - a.uploadedNum);
  }
  if (sortBy === "trending") {
    const thirtyDaysAgo = Date.now() - 30 * 24 * 60 * 60 * 1000;
    return items.slice().sort((a, b) => {
      const aRecent = a.uploadedNum >= thirtyDaysAgo ? 1 : 0;
      const bRecent = b.uploadedNum >= thirtyDaysAgo ? 1 : 0;
      if (aRecent !== bRecent) return bRecent - aRecent;
      return b.viewsNum - a.viewsNum;
    });
  }
  return items;
}

export async function scrapeYouTubeClient(
  keywords: string[],
  count: number,
  opts: {
    verifyActive?: boolean;
    sortBy?: SortOption;
    onStatus?: (msg: string) => void;
  } = {},
): Promise<{ job: ScrapeJob; videos: ScrapedVideo[] }> {
  const verify = opts.verifyActive !== false;
  const sortBy = opts.sortBy ?? "relevance";
  const searches = keywords.map((k) => new PipedKeywordSearch(k, opts.onStatus));
  const perKeyword: ClientScrapedItem[][] = keywords.map(() => []);
  const seen = new Set<string>();

  let checked = 0;
  let inactiveSkipped = 0;
  let lastError: Error | null = null;
  let total = 0;

  // Fetch extra candidates when sorting by views/trending/latest so sorting is meaningful
  const targetPool = sortBy === "relevance" ? count : Math.min(500, Math.max(count, count * 2));

  while (total < targetPool && searches.some((s) => !s.exhausted)) {
    for (let i = 0; i < searches.length; i++) {
      const s = searches[i];
      if (s.exhausted || total >= targetPool) continue;

      let page: ClientScrapedItem[] = [];
      try {
        page = await s.nextPage();
      } catch (err) {
        lastError = err instanceof Error ? err : new Error("Search failed");
        s.exhausted = true;
        continue;
      }

      const fresh = page.filter((p) => {
        if (seen.has(p.videoId)) return false;
        seen.add(p.videoId);
        return true;
      });
      if (fresh.length === 0) continue;

      if (verify) {
        opts.onStatus?.(`Verifying ${fresh.length} URLs in browser…`);
        const flags = await mapLimit(fresh, 8, (f) => isVideoActiveClient(f.videoId));
        checked += fresh.length;
        fresh.forEach((f, idx) => {
          if (flags[idx]) {
            perKeyword[i].push(f);
            total++;
          } else {
            inactiveSkipped++;
          }
        });
      } else {
        perKeyword[i].push(...fresh);
        total += fresh.length;
      }
    }
  }

  if (total === 0 && lastError) {
    throw lastError;
  }

  // Interleave keywords evenly
  const interleaved: ClientScrapedItem[] = [];
  let round = 0;
  while (perKeyword.some((l) => round < l.length)) {
    for (const list of perKeyword) {
      if (round < list.length) interleaved.push(list[round]);
    }
    round++;
  }

  const finalItems = applySortOrder(interleaved, sortBy).slice(0, count);

  const jobId =
    typeof crypto !== "undefined" && crypto.randomUUID
      ? crypto.randomUUID()
      : `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;

  const videos: ScrapedVideo[] = finalItems.map((it, idx) => ({
    id:
      typeof crypto !== "undefined" && crypto.randomUUID
        ? crypto.randomUUID()
        : `${jobId}-${idx}`,
    jobId,
    position: idx + 1,
    videoId: it.videoId,
    url: it.url,
    title: it.title,
    channel: it.channel,
    duration: it.duration,
    views: it.views,
    published: it.published,
    thumbnail: it.thumbnail,
    keyword: it.keyword,
    active: true,
  }));

  const job: ScrapeJob = {
    id: jobId,
    keywords: keywords.join(", "),
    requested: count,
    found: videos.length,
    checked,
    inactiveSkipped,
    status: "completed",
    error: null,
    createdAt: new Date().toISOString(),
  };

  return { job, videos };
}
