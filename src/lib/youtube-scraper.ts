export type ScrapedItem = {
  videoId: string;
  url: string;
  title: string;
  channel: string;
  duration: string;
  views: string;
  published: string;
  thumbnail: string;
  keyword: string;
};

export type ScrapeResult = {
  items: ScrapedItem[];
  checked: number;
  inactiveSkipped: number;
};

const UA =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36";

const BASE_HEADERS: Record<string, string> = {
  "User-Agent": UA,
  "Accept-Language": "en-US,en;q=0.9",
  Cookie: "CONSENT=YES+1; SOCS=CAI",
};

const MAX_PAGES_PER_KEYWORD = 60;

export function parseKeywords(input: string): string[] {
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

function walk(node: any, visit: (key: string, value: any) => void) {
  if (Array.isArray(node)) {
    for (const n of node) walk(n, visit);
  } else if (node && typeof node === "object") {
    for (const key of Object.keys(node)) {
      visit(key, node[key]);
      walk(node[key], visit);
    }
  }
}

function text(obj: any): string {
  if (!obj) return "";
  if (typeof obj.simpleText === "string") return obj.simpleText;
  if (Array.isArray(obj.runs)) return obj.runs.map((r: any) => r.text).join("");
  return "";
}

function extract(data: any, keyword: string) {
  const items: ScrapedItem[] = [];
  let token: string | null = null;
  walk(data, (key, value) => {
    if (key === "videoRenderer" && value?.videoId) {
      const thumbs = value.thumbnail?.thumbnails ?? [];
      items.push({
        videoId: value.videoId,
        url: `https://www.youtube.com/watch?v=${value.videoId}`,
        title: text(value.title),
        channel: text(value.ownerText) || text(value.longBylineText),
        duration:
          text(value.lengthText) ||
          (JSON.stringify(value.badges ?? "").includes("LIVE") ? "LIVE" : ""),
        views: text(value.viewCountText),
        published: text(value.publishedTimeText),
        thumbnail:
          thumbs[0]?.url?.split("?")[0] ??
          `https://i.ytimg.com/vi/${value.videoId}/hqdefault.jpg`,
        keyword,
      });
    } else if (key === "continuationItemRenderer") {
      // Only the continuation item at the end of the result list is the
      // "next page" token (other continuation tokens belong to filter chips).
      const t = value?.continuationEndpoint?.continuationCommand?.token;
      if (typeof t === "string") token = t;
    }
  });
  return { items, token };
}

export type SortOption = "relevance" | "views" | "trending" | "latest";

const SP_MAP: Record<SortOption, string | null> = {
  relevance: null,
  views: "CAMSAhAB",   // Most viewed (famous/top hits)
  trending: "CAMSAgAB",// This month's top viewed (viral/trending)
  latest: "CAI%253D",  // Latest uploads
};

class KeywordSearch {
  private apiKey = "";
  private clientVersion = "2.20240101.00.00";
  private token: string | null = null;
  private started = false;
  private pages = 0;
  exhausted = false;

  constructor(public keyword: string, public sortBy: SortOption = "relevance") {}

  async nextPage(): Promise<ScrapedItem[]> {
    if (this.exhausted) return [];
    this.pages++;
    if (this.pages > MAX_PAGES_PER_KEYWORD) {
      this.exhausted = true;
      return [];
    }

    if (!this.started) {
      this.started = true;
      const sp = SP_MAP[this.sortBy];
      const spParam = sp ? `&sp=${sp}` : "";
      const res = await fetch(
        `https://www.youtube.com/results?search_query=${encodeURIComponent(
          this.keyword,
        )}${spParam}&hl=en&gl=US`,
        { headers: BASE_HEADERS, signal: AbortSignal.timeout(20000) },
      );
      if (!res.ok) throw new Error(`YouTube search returned ${res.status}`);
      const html = await res.text();

      this.apiKey = html.match(/"INNERTUBE_API_KEY":"([^"]+)"/)?.[1] ?? "";
      this.clientVersion =
        html.match(/"INNERTUBE_CONTEXT_CLIENT_VERSION":"([^"]+)"/)?.[1] ??
        this.clientVersion;

      const marker = "ytInitialData = ";
      const start = html.indexOf(marker);
      if (start === -1) {
        this.exhausted = true;
        throw new Error(
          "Could not read YouTube results (page layout changed or request blocked).",
        );
      }
      const from = start + marker.length;
      const end = html.indexOf(";</script>", from);
      const data = JSON.parse(html.slice(from, end));
      const { items, token } = extract(data, this.keyword);
      this.token = token;
      if (!token) this.exhausted = true;
      return items;
    }

    if (!this.token || !this.apiKey) {
      this.exhausted = true;
      return [];
    }

    const res = await fetch(
      `https://www.youtube.com/youtubei/v1/search?key=${this.apiKey}&prettyPrint=false`,
      {
        method: "POST",
        headers: { ...BASE_HEADERS, "Content-Type": "application/json" },
        body: JSON.stringify({
          context: {
            client: {
              clientName: "WEB",
              clientVersion: this.clientVersion,
              hl: "en",
              gl: "US",
            },
          },
          continuation: this.token,
        }),
        signal: AbortSignal.timeout(20000),
      },
    );
    if (!res.ok) {
      this.exhausted = true;
      return [];
    }
    const data = await res.json();
    const { items, token } = extract(data, this.keyword);
    this.token = token;
    if (!token || items.length === 0) this.exhausted = true;
    return items;
  }
}

/** Returns true when the video is live/available on YouTube. */
async function isActive(videoId: string): Promise<boolean> {
  const url = `https://www.youtube.com/oembed?url=${encodeURIComponent(
    `https://www.youtube.com/watch?v=${videoId}`,
  )}&format=json`;
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const res = await fetch(url, {
        headers: { "User-Agent": UA },
        signal: AbortSignal.timeout(8000),
      });
      // 200 = public video; 401 = exists but embedding disabled (still active)
      if (res.status === 200 || res.status === 401) return true;
      // 400/404 = deleted, private or invalid
      if (res.status === 400 || res.status === 404 || res.status === 403)
        return false;
    } catch {
      // retry
    }
    await new Promise((r) => setTimeout(r, 300));
  }
  // Could not verify; the video was just returned by search so assume active
  return true;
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

export async function scrapeYouTube(
  keywords: string[],
  count: number,
  opts: { verifyActive?: boolean; sortBy?: SortOption; maxDurationMs?: number } = {},
): Promise<ScrapeResult> {
  const verify = opts.verifyActive !== false;
  const sortBy = opts.sortBy ?? "relevance";
  const deadline = opts.maxDurationMs ? Date.now() + opts.maxDurationMs : Infinity;
  const searches = keywords.map((k) => new KeywordSearch(k, sortBy));
  const perKeyword: ScrapedItem[][] = keywords.map(() => []);
  const seen = new Set<string>();
  let checked = 0;
  let inactiveSkipped = 0;
  let lastError: Error | null = null;
  let total = 0;

  // Gather a little extra per keyword so the final mix is balanced
  while (total < count && searches.some((s) => !s.exhausted) && Date.now() < deadline) {
    for (let i = 0; i < searches.length; i++) {
      const s = searches[i];
      if (s.exhausted || total >= count || Date.now() >= deadline) continue;
      let page: ScrapedItem[] = [];
      try {
        page = await s.nextPage();
      } catch (e) {
        lastError = e as Error;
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
        const flags = await mapLimit(fresh, 10, (f) => isActive(f.videoId));
        checked += fresh.length;
        fresh.forEach((f, idx) => {
          if (flags[idx]) {
            perKeyword[i].push(f);
            total++;
          } else inactiveSkipped++;
        });
      } else {
        perKeyword[i].push(...fresh);
        total += fresh.length;
      }
    }
  }

  if (total === 0 && lastError) throw lastError;

  // Interleave keywords so results are evenly mixed, then trim to count
  const items: ScrapedItem[] = [];
  let round = 0;
  while (items.length < count && perKeyword.some((l) => round < l.length)) {
    for (const list of perKeyword) {
      if (round < list.length && items.length < count) items.push(list[round]);
    }
    round++;
  }

  return { items, checked, inactiveSkipped };
}
