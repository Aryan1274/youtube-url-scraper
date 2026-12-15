import type { ParsedVideoItem } from "./file-parser";

export type ScrapeJob = {
  id: string;
  keywords: string;
  requested: number;
  found: number;
  checked: number;
  inactiveSkipped: number;
  status: string;
  error: string | null;
  createdAt: string;
};

export type ScrapedVideo = {
  id: string;
  jobId?: string;
  position: number;
  videoId: string;
  url: string;
  title: string;
  channel: string;
  duration: string;
  views: string;
  published: string;
  thumbnail: string;
  keyword: string;
  active?: boolean;
};

type StoredState = {
  jobs: ScrapeJob[];
  videos: Record<string, ScrapedVideo[]>;
};

const STORAGE_KEY = "yt_url_scraper_history_v1";
const MAX_JOBS = 25;

function readStore(): StoredState {
  if (typeof window === "undefined") return { jobs: [], videos: {} };
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return { jobs: [], videos: {} };
    const parsed = JSON.parse(raw) as Partial<StoredState>;
    return {
      jobs: Array.isArray(parsed.jobs) ? parsed.jobs : [],
      videos: parsed.videos && typeof parsed.videos === "object" ? parsed.videos : {},
    };
  } catch {
    return { jobs: [], videos: {} };
  }
}

function writeStore(state: StoredState) {
  if (typeof window === "undefined") return;
  const trimmedJobs = state.jobs.slice(0, MAX_JOBS);
  const allowedIds = new Set(trimmedJobs.map((j) => j.id));
  const trimmedVideos: Record<string, ScrapedVideo[]> = {};
  for (const id of allowedIds) {
    if (state.videos[id]) trimmedVideos[id] = state.videos[id];
  }

  let payload: StoredState = { jobs: trimmedJobs, videos: trimmedVideos };
  while (payload.jobs.length > 0) {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
      return;
    } catch {
      // If localStorage quota is full, drop the oldest job and retry
      const removed = payload.jobs[payload.jobs.length - 1];
      const nextJobs = payload.jobs.slice(0, -1);
      const nextVideos = { ...payload.videos };
      if (removed) delete nextVideos[removed.id];
      payload = { jobs: nextJobs, videos: nextVideos };
    }
  }
}

export function getLocalJobs(): ScrapeJob[] {
  return readStore().jobs.sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
  );
}

export function getLocalJobWithVideos(
  id: string,
): { job: ScrapeJob; videos: ScrapedVideo[] } | null {
  const store = readStore();
  const job = store.jobs.find((j) => j.id === id);
  if (!job) return null;
  return { job, videos: store.videos[id] ?? [] };
}

export function saveLocalJob(job: ScrapeJob, videos: ScrapedVideo[]) {
  const store = readStore();
  store.jobs = [job, ...store.jobs.filter((j) => j.id !== job.id)];
  store.videos[job.id] = videos;
  writeStore(store);
}

export function deleteLocalJob(id: string) {
  const store = readStore();
  store.jobs = store.jobs.filter((j) => j.id !== id);
  delete store.videos[id];
  writeStore(store);
}

export function combineLocalJobs(
  jobIds: string[],
  customTitle?: string,
  extraVideos?: ParsedVideoItem[],
): {
  job: ScrapeJob;
  videos: ScrapedVideo[];
  stats: { total: number; duplicatesRemoved: number; unique: number };
} {
  const store = readStore();
  const selectedJobs = store.jobs.filter((j) => jobIds.includes(j.id));

  const allVideos: Array<ScrapedVideo | ParsedVideoItem> = [];
  const titles: string[] = [];

  for (const j of selectedJobs) {
    titles.push(j.keywords);
    allVideos.push(...(store.videos[j.id] ?? []));
  }

  if (extraVideos && extraVideos.length > 0) {
    titles.push("Uploaded File");
    allVideos.push(...extraVideos);
  }

  const seen = new Set<string>();
  const uniqueRaw: ParsedVideoItem[] = [];

  for (const v of allVideos) {
    const key = (v.videoId || v.url || "").trim().toLowerCase();
    if (!key || seen.has(key)) continue;
    seen.add(key);
    uniqueRaw.push({
      videoId: v.videoId || "",
      url: v.url || "",
      title: v.title || "",
      channel: v.channel || "",
      duration: v.duration || "",
      views: v.views || "",
      published: v.published || "",
      thumbnail: v.thumbnail || "",
      keyword: v.keyword || "Combined",
    });
  }

  const combinedTitle =
    customTitle?.trim() ||
    `Combined: ${titles.slice(0, 3).join(" + ")}${
      titles.length > 3 ? ` (+${titles.length - 3} more)` : ""
    }`;

  const total = allVideos.length;
  const unique = uniqueRaw.length;
  const duplicatesRemoved = total - unique;

  const newJobId =
    typeof crypto !== "undefined" && crypto.randomUUID
      ? crypto.randomUUID()
      : `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;

  const savedVideos: ScrapedVideo[] = uniqueRaw.map((v, idx) => ({
    id:
      typeof crypto !== "undefined" && crypto.randomUUID
        ? crypto.randomUUID()
        : `${newJobId}-${idx}`,
    jobId: newJobId,
    position: idx + 1,
    ...v,
    active: true,
  }));

  const newJob: ScrapeJob = {
    id: newJobId,
    keywords: combinedTitle,
    requested: unique,
    found: unique,
    checked: total,
    inactiveSkipped: duplicatesRemoved,
    status: "completed",
    error: null,
    createdAt: new Date().toISOString(),
  };

  saveLocalJob(newJob, savedVideos);

  return {
    job: newJob,
    videos: savedVideos,
    stats: { total, duplicatesRemoved, unique },
  };
}

function csvCell(v: string | number): string {
  const s = String(v);
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

export function downloadVideosFile(
  job: ScrapeJob,
  videos: ScrapedVideo[],
  format: "txt" | "csv" | "json",
) {
  const slug =
    job.keywords
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "")
      .slice(0, 40) || "youtube";
  const filename = `youtube-urls-${slug}-${videos.length}.${format}`;

  let body: string;
  let mimeType: string;

  if (format === "txt") {
    body = videos.map((v) => v.url).join("\n") + "\n";
    mimeType = "text/plain;charset=utf-8";
  } else if (format === "csv") {
    const head = [
      "position",
      "url",
      "video_id",
      "title",
      "channel",
      "duration",
      "views",
      "published",
      "keyword",
    ];
    const lines = videos.map((v) =>
      [
        v.position,
        v.url,
        v.videoId,
        v.title,
        v.channel,
        v.duration,
        v.views,
        v.published,
        v.keyword,
      ]
        .map(csvCell)
        .join(","),
    );
    body = "\uFEFF" + [head.join(","), ...lines].join("\r\n") + "\r\n";
    mimeType = "text/csv;charset=utf-8";
  } else {
    body = JSON.stringify(
      videos.map((v) => ({
        position: v.position,
        url: v.url,
        videoId: v.videoId,
        title: v.title,
        channel: v.channel,
        duration: v.duration,
        views: v.views,
        published: v.published,
        thumbnail: v.thumbnail,
        keyword: v.keyword,
      })),
      null,
      2,
    );
    mimeType = "application/json;charset=utf-8";
  }

  const blob = new Blob([body], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}
