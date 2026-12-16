"use client";

import { useCallback, useEffect, useState } from "react";
import {
  parseTxtFile,
  parseCsvFile,
  parseJsonFile,
  type ParsedVideoItem,
} from "@/lib/file-parser";
import AdSlot from "@/components/AdSlot";
import { HILLTOPADS_CONFIG, triggerHilltopDirectLink } from "@/lib/hilltopads";
import {
  parseClientKeywords,
  scrapeYouTubeClient,
} from "@/lib/client-youtube-scraper";
import {
  combineLocalJobs,
  deleteLocalJob,
  downloadVideosFile,
  getLocalJobs,
  getLocalJobWithVideos,
  saveLocalJob,
  type ScrapeJob,
  type ScrapedVideo,
} from "@/lib/client-storage";

type DroppedFileItem = {
  name: string;
  count: number;
  videos: ParsedVideoItem[];
};

type CombineStats = {
  total: number;
  duplicatesRemoved: number;
  unique: number;
};

const PRESETS = [10, 25, 50, 100, 250, 500];

function DownloadButtons({
  job,
  videos,
}: {
  job: ScrapeJob;
  videos: ScrapedVideo[];
}) {
  const cls = "rounded-lg px-3 py-2 text-sm font-semibold transition cursor-pointer";
  const handleDownload = (format: "txt" | "csv" | "json") => {
    downloadVideosFile(job, videos, format);
    triggerHilltopDirectLink();
  };
  return (
    <div className="flex flex-wrap gap-2">
      <button
        type="button"
        onClick={() => handleDownload("txt")}
        className={`${cls} bg-red-600 text-white hover:bg-red-700`}
      >
        ⬇ TXT (URLs only)
      </button>
      <button
        type="button"
        onClick={() => handleDownload("csv")}
        className={`${cls} bg-slate-800 text-white hover:bg-slate-900`}
      >
        ⬇ CSV
      </button>
      <button
        type="button"
        onClick={() => handleDownload("json")}
        className={`${cls} bg-slate-200 text-slate-800 hover:bg-slate-300`}
      >
        ⬇ JSON
      </button>
    </div>
  );
}

export default function ScraperWorkspace() {
  const [activeTab, setActiveTab] = useState<"scrape" | "combine">("scrape");
  const [keywords, setKeywords] = useState("");
  const [count, setCount] = useState(50);
  const [verify, setVerify] = useState(true);
  const [sortBy, setSortBy] = useState<"relevance" | "views" | "trending" | "latest">("relevance");
  const [loading, setLoading] = useState(false);
  const [statusText, setStatusText] = useState("");
  const [error, setError] = useState<string | null>(null);

  const [job, setJob] = useState<ScrapeJob | null>(null);
  const [videos, setVideos] = useState<ScrapedVideo[]>([]);
  const [history, setHistory] = useState<ScrapeJob[]>([]);
  const [copied, setCopied] = useState(false);
  const [elapsed, setElapsed] = useState(0);

  const [selectedJobIds, setSelectedJobIds] = useState<string[]>([]);
  const [droppedFiles, setDroppedFiles] = useState<DroppedFileItem[]>([]);
  const [isDragOver, setIsDragOver] = useState(false);
  const [combineLoading, setCombineLoading] = useState(false);
  const [combineStats, setCombineStats] = useState<CombineStats | null>(null);
  const [customCombineTitle, setCustomCombineTitle] = useState("");

  const loadHistory = useCallback(() => {
    setHistory(getLocalJobs());
  }, []);

  useEffect(() => {
    const id = setTimeout(() => {
      setHistory(getLocalJobs());
    }, 0);
    return () => clearTimeout(id);
  }, []);

  useEffect(() => {
    if (!loading) return;
    const t = setInterval(() => setElapsed((e) => e + 1), 1000);
    return () => clearInterval(t);
  }, [loading]);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    triggerHilltopDirectLink();

    const parsedKeywords = parseClientKeywords(keywords);
    const parsedCount = Math.floor(Number(count));
    if (parsedKeywords.length === 0) {
      setError("Enter at least one topic or keyword.");
      return;
    }
    if (parsedKeywords.length > 20) {
      setError("Please use 20 keywords or fewer.");
      return;
    }
    if (!Number.isFinite(parsedCount) || parsedCount < 1 || parsedCount > 500) {
      setError("Number of URLs must be between 1 and 500.");
      return;
    }

    setError(null);
    setElapsed(0);
    setStatusText("Starting browser-side search…");
    setLoading(true);
    setJob(null);
    setVideos([]);
    setCombineStats(null);

    try {
      let result: { job: ScrapeJob; videos: ScrapedVideo[] };
      try {
        // Primary: 100% client-side Piped API with auto-fallback (uses user's IP, zero cookies)
        result = await scrapeYouTubeClient(parsedKeywords, parsedCount, {
          verifyActive: verify,
          sortBy,
          onStatus: setStatusText,
        });
      } catch {
        // Secondary fallback: server API route only if all public Piped instances fail
        setStatusText("Public Piped instances busy — trying backup endpoint…");
        const res = await fetch("/api/scrape", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            keywords,
            count: parsedCount,
            verifyActive: verify,
            sortBy,
          }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error ?? "Scrape failed");
        result = { job: data.job, videos: data.videos };
      }

      saveLocalJob(result.job, result.videos);
      setJob(result.job);
      setVideos(result.videos);
      loadHistory();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setLoading(false);
      setStatusText("");
    }
  }

  function openJob(id: string) {
    setError(null);
    setCombineStats(null);
    const found = getLocalJobWithVideos(id);
    if (!found) return;
    setJob(found.job);
    setVideos(found.videos);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function removeJob(id: string) {
    deleteLocalJob(id);
    if (job?.id === id) {
      setJob(null);
      setVideos([]);
    }
    setSelectedJobIds((prev) => prev.filter((jId) => jId !== id));
    loadHistory();
  }

  function downloadHistoryJob(id: string, format: "txt" | "csv" | "json") {
    const found = getLocalJobWithVideos(id);
    if (!found) return;
    downloadVideosFile(found.job, found.videos, format);
    triggerHilltopDirectLink();
  }

  async function copyAll() {
    await navigator.clipboard.writeText(videos.map((v) => v.url).join("\n"));
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  }

  function toggleJobInCombine(jobId: string) {
    setSelectedJobIds((prev) =>
      prev.includes(jobId) ? prev.filter((id) => id !== jobId) : [...prev, jobId],
    );
  }

  function readUploadedFiles(files: File[]) {
    files.forEach((file) => {
      const reader = new FileReader();
      reader.onload = (event) => {
        const content = String(event.target?.result || "");
        let parsed: ParsedVideoItem[] = [];
        const ext = file.name.split(".").pop()?.toLowerCase();
        if (ext === "csv") {
          parsed = parseCsvFile(content, file.name);
        } else if (ext === "json") {
          parsed = parseJsonFile(content, file.name);
        } else {
          parsed = parseTxtFile(content, file.name);
        }
        if (parsed.length > 0) {
          setDroppedFiles((prev) => [
            ...prev,
            { name: file.name, count: parsed.length, videos: parsed },
          ]);
        }
      };
      reader.readAsText(file);
    });
  }

  function handleFileDrop(e: React.DragEvent<HTMLDivElement>) {
    e.preventDefault();
    setIsDragOver(false);

    const internalJobId =
      e.dataTransfer.getData("scrape-job-id") || e.dataTransfer.getData("text/plain");
    if (internalJobId && history.some((h) => h.id === internalJobId)) {
      if (!selectedJobIds.includes(internalJobId)) {
        setSelectedJobIds((prev) => [...prev, internalJobId]);
      }
      return;
    }

    const files = Array.from(e.dataTransfer.files);
    if (files.length > 0) {
      readUploadedFiles(files);
    }
  }

  function handleCombine() {
    if (selectedJobIds.length === 0 && droppedFiles.length === 0) return;
    setCombineLoading(true);
    setError(null);
    setCombineStats(null);

    try {
      const extraVideos = droppedFiles.flatMap((f) => f.videos);
      const result = combineLocalJobs(
        selectedJobIds,
        customCombineTitle.trim() || undefined,
        extraVideos,
      );
      setJob(result.job);
      setVideos(result.videos);
      setCombineStats(result.stats);
      setCustomCombineTitle("");
      loadHistory();
      window.scrollTo({ top: 300, behavior: "smooth" });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Combine failed");
    } finally {
      setCombineLoading(false);
    }
  }

  const keywordCount = keywords
    .split(/[\n,;]+/)
    .map((k) => k.trim())
    .filter(Boolean).length;

  const selectedScrapes = history.filter((h) => selectedJobIds.includes(h.id));
  const totalCombineItemsCount =
    selectedScrapes.reduce((acc, s) => acc + s.found, 0) +
    droppedFiles.reduce((acc, f) => acc + f.count, 0);

  return (
    <>
      {/* Tabs */}
      <div className="mb-6 flex justify-center">
        <div
          role="tablist"
          aria-label="Scraper tools"
          className="inline-flex rounded-xl bg-slate-200/80 p-1 shadow-inner"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "scrape"}
            onClick={() => setActiveTab("scrape")}
            className={`flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold transition cursor-pointer ${
              activeTab === "scrape"
                ? "bg-white text-slate-900 shadow-sm"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            <span aria-hidden="true">🔍</span> Scrape New URLs
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "combine"}
            onClick={() => setActiveTab("combine")}
            className={`flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold transition cursor-pointer ${
              activeTab === "combine"
                ? "bg-white text-slate-900 shadow-sm"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            <span aria-hidden="true">🔀</span> Combine &amp; Deduplicate
            {(selectedJobIds.length > 0 || droppedFiles.length > 0) && (
              <span className="rounded-full bg-red-600 px-2 py-0.5 text-xs text-white">
                {selectedJobIds.length + droppedFiles.length}
              </span>
            )}
          </button>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
        <div className="space-y-6">
          {/* TAB 1: SCRAPER FORM */}
          {activeTab === "scrape" && (
            <form
              onSubmit={onSubmit}
              className="rounded-2xl bg-white p-6 shadow-sm ring-1 ring-slate-200"
            >
              <label
                htmlFor="keywords-input"
                className="block text-sm font-semibold text-slate-700"
              >
                Topic / keywords
              </label>
              <textarea
                id="keywords-input"
                value={keywords}
                onChange={(e) => setKeywords(e.target.value)}
                rows={3}
                placeholder={
                  "e.g. learn python for beginners\nor several keywords separated by commas / new lines"
                }
                className="mt-2 w-full resize-y rounded-xl border border-slate-300 px-4 py-3 text-sm outline-none focus:border-red-500 focus:ring-2 focus:ring-red-200"
                disabled={loading}
              />
              <p className="mt-1 text-xs text-slate-500">
                {keywordCount > 1
                  ? `${keywordCount} keywords – results will be mixed evenly across them.`
                  : "Tip: separate multiple keywords with commas or new lines."}
              </p>

              <label
                htmlFor="url-count-input"
                className="mt-5 block text-sm font-semibold text-slate-700"
              >
                How many active URLs?
              </label>
              <div className="mt-2 flex flex-wrap items-center gap-2">
                {PRESETS.map((p) => (
                  <button
                    type="button"
                    key={p}
                    disabled={loading}
                    onClick={() => setCount(p)}
                    className={`rounded-full px-3 py-1.5 text-sm font-medium ring-1 transition cursor-pointer ${
                      count === p
                        ? "bg-red-600 text-white ring-red-600"
                        : "bg-white text-slate-700 ring-slate-300 hover:bg-slate-50"
                    }`}
                  >
                    {p}
                  </button>
                ))}
                <input
                  id="url-count-input"
                  type="number"
                  min={1}
                  max={500}
                  value={count}
                  disabled={loading}
                  onChange={(e) => setCount(Number(e.target.value))}
                  className="w-24 rounded-lg border border-slate-300 px-3 py-1.5 text-sm outline-none focus:border-red-500 focus:ring-2 focus:ring-red-200"
                />
                <span className="text-xs text-slate-500">max 500</span>
              </div>

              <span className="mt-5 block text-sm font-semibold text-slate-700">
                Ranking &amp; Priority
              </span>
              <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-4">
                {[
                  { id: "relevance", label: "🎯 Relevance", desc: "YouTube default" },
                  { id: "views", label: "🔥 Most Viewed", desc: "All-time famous" },
                  { id: "trending", label: "📈 Trending", desc: "This month's hits" },
                  { id: "latest", label: "⚡ Latest", desc: "Newest uploads" },
                ].map((opt) => (
                  <button
                    type="button"
                    key={opt.id}
                    disabled={loading}
                    onClick={() => setSortBy(opt.id as typeof sortBy)}
                    className={`flex flex-col items-start rounded-xl p-2.5 text-left ring-1 transition cursor-pointer ${
                      sortBy === opt.id
                        ? "bg-red-50 text-red-950 ring-2 ring-red-600"
                        : "bg-white text-slate-700 ring-slate-200 hover:bg-slate-50"
                    }`}
                  >
                    <span className="text-xs font-bold">{opt.label}</span>
                    <span className="mt-0.5 text-[11px] text-slate-500">{opt.desc}</span>
                  </button>
                ))}
              </div>

              <label className="mt-5 flex cursor-pointer items-start gap-3">
                <input
                  type="checkbox"
                  checked={verify}
                  disabled={loading}
                  onChange={(e) => setVerify(e.target.checked)}
                  className="mt-1 h-4 w-4 accent-red-600"
                />
                <span className="text-sm text-slate-700">
                  <span className="font-semibold">Verify each URL is active</span>
                  <span className="block text-xs text-slate-500">
                    Removes deleted / private / unavailable videos before counting. Slightly slower.
                  </span>
                </span>
              </label>

              <button
                type="submit"
                disabled={loading || keywordCount === 0}
                className="mt-6 flex w-full items-center justify-center gap-2 rounded-xl bg-red-600 px-5 py-3 font-semibold text-white shadow transition hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-60 cursor-pointer"
              >
                {loading ? (
                  <>
                    <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" />
                    Scraping… {elapsed}s
                  </>
                ) : (
                  "Scrape YouTube URLs"
                )}
              </button>
              {loading && (
                <p className="mt-2 text-center text-xs text-slate-500">
                  {statusText || "Running in your browser… Keep this tab open."}
                </p>
              )}

              {/* Placement 2: Action Zone Rectangle Banner (300x250) */}
              {/* HILLTOPADS_BANNER_300x250_SCRIPT_HERE */}
              <div className="mt-5 flex justify-center">
                <AdSlot
                  id="hilltopads-action-rectangle"
                  variant="rectangle"
                  scriptSrc={HILLTOPADS_CONFIG.actionRectangleScriptSrc}
                  placeholderComment="HILLTOPADS_BANNER_300x250_SCRIPT_HERE (300x250)"
                />
              </div>
            </form>
          )}

          {/* TAB 2: COMBINE & DEDUPLICATE BOX */}
          {activeTab === "combine" && (
            <div className="space-y-5 rounded-2xl bg-white p-6 shadow-sm ring-1 ring-slate-200">
              <div>
                <h2 className="text-lg font-bold text-slate-900">
                  Combine Files &amp; Remove Duplicates
                </h2>
                <p className="text-sm text-slate-600">
                  Drag and drop items from <strong>Recent Scrapes</strong> on the right, or upload{" "}
                  <code>.txt</code>, <code>.csv</code>, or <code>.json</code> files from your computer.
                </p>
              </div>

              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setIsDragOver(true);
                }}
                onDragLeave={() => setIsDragOver(false)}
                onDrop={handleFileDrop}
                className={`flex flex-col items-center justify-center rounded-2xl border-2 border-dashed p-8 text-center transition ${
                  isDragOver
                    ? "scale-[1.01] border-red-500 bg-red-50/80"
                    : "border-slate-300 bg-slate-50/70 hover:border-slate-400 hover:bg-slate-50"
                }`}
              >
                <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-white shadow-sm ring-1 ring-slate-200">
                  <span className="text-2xl" aria-hidden="true">
                    📥
                  </span>
                </div>
                <h3 className="mt-3 text-base font-bold text-slate-800">
                  Drop Files or Recent Scrapes Here
                </h3>
                <p className="mt-1 max-w-sm text-xs text-slate-500">
                  Drag items from <strong>Recent Scrapes</strong> or drop <code>.txt</code> /{" "}
                  <code>.csv</code> / <code>.json</code> files from your device.
                </p>

                <label className="mt-3 inline-block cursor-pointer rounded-lg bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 shadow-sm ring-1 ring-slate-300 hover:bg-slate-100">
                  Browse file from PC
                  <input
                    type="file"
                    accept=".txt,.csv,.json"
                    multiple
                    className="hidden"
                    onChange={(e) => {
                      const files = Array.from(e.target.files || []);
                      if (files.length > 0) readUploadedFiles(files);
                    }}
                  />
                </label>
              </div>

              {(selectedScrapes.length > 0 || droppedFiles.length > 0) && (
                <div className="rounded-xl border border-slate-200 bg-slate-50/50 p-4">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                      Selected Sources ({selectedScrapes.length + droppedFiles.length} files · ~
                      {totalCombineItemsCount} total URLs)
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedJobIds([]);
                        setDroppedFiles([]);
                      }}
                      className="text-xs font-semibold text-red-600 hover:underline cursor-pointer"
                    >
                      Clear all
                    </button>
                  </div>

                  <div className="mt-3 flex flex-wrap gap-2">
                    {selectedScrapes.map((s) => (
                      <span
                        key={s.id}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 bg-red-50 px-2.5 py-1 text-xs font-medium text-red-900 shadow-sm"
                      >
                        <span aria-hidden="true">🎬</span>
                        <span className="max-w-[150px] truncate">{s.keywords}</span>
                        <span className="rounded bg-red-200/70 px-1 py-0.2 text-[10px] font-bold">
                          {s.found} URLs
                        </span>
                        <button
                          type="button"
                          aria-label={`Remove ${s.keywords}`}
                          onClick={() => toggleJobInCombine(s.id)}
                          className="ml-1 text-red-600 hover:text-red-900 cursor-pointer"
                        >
                          ×
                        </button>
                      </span>
                    ))}

                    {droppedFiles.map((f, idx) => (
                      <span
                        key={`${f.name}-${idx}`}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-blue-200 bg-blue-50 px-2.5 py-1 text-xs font-medium text-blue-900 shadow-sm"
                      >
                        <span aria-hidden="true">📄</span>
                        <span className="max-w-[150px] truncate">{f.name}</span>
                        <span className="rounded bg-blue-200/70 px-1 py-0.2 text-[10px] font-bold">
                          {f.count} URLs
                        </span>
                        <button
                          type="button"
                          aria-label={`Remove ${f.name}`}
                          onClick={() =>
                            setDroppedFiles((prev) => prev.filter((_, i) => i !== idx))
                          }
                          className="ml-1 text-blue-600 hover:text-blue-900 cursor-pointer"
                        >
                          ×
                        </button>
                      </span>
                    ))}
                  </div>

                  <div className="mt-4 flex flex-col gap-3 border-t border-slate-200 pt-3 sm:flex-row sm:items-center">
                    <input
                      type="text"
                      placeholder="Combined file name (optional)"
                      value={customCombineTitle}
                      onChange={(e) => setCustomCombineTitle(e.target.value)}
                      className="flex-1 rounded-lg border border-slate-300 px-3 py-2 text-xs outline-none focus:border-red-500 focus:ring-1 focus:ring-red-200"
                    />
                    <button
                      type="button"
                      disabled={combineLoading || totalCombineItemsCount === 0}
                      onClick={handleCombine}
                      className="flex items-center justify-center gap-2 rounded-xl bg-red-600 px-5 py-2.5 text-sm font-bold text-white shadow transition hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-60 cursor-pointer"
                    >
                      {combineLoading ? "Processing…" : "⚡ Combine & Remove Duplicates"}
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Combine Stats Banner */}
          {combineStats && (
            <div className="rounded-2xl border border-emerald-200 bg-emerald-50/80 p-5 shadow-sm">
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-600 text-lg text-white">
                  ✓
                </span>
                <div>
                  <h3 className="font-bold text-emerald-950">
                    Files Merged &amp; Duplicates Successfully Purged!
                  </h3>
                  <p className="text-xs text-emerald-800">
                    All duplicate video links were merged into a single unique record.
                  </p>
                </div>
              </div>

              <div className="mt-4 grid grid-cols-3 gap-3 text-center">
                <div className="rounded-xl bg-white p-3 shadow-sm ring-1 ring-emerald-200/60">
                  <span className="block text-xl font-extrabold text-slate-800">
                    {combineStats.total}
                  </span>
                  <span className="text-[11px] font-medium text-slate-500">
                    Total Input URLs
                  </span>
                </div>
                <div className="rounded-xl bg-white p-3 shadow-sm ring-1 ring-red-200/60">
                  <span className="block text-xl font-extrabold text-red-600">
                    -{combineStats.duplicatesRemoved}
                  </span>
                  <span className="text-[11px] font-medium text-red-500">
                    Duplicates Removed
                  </span>
                </div>
                <div className="rounded-xl bg-white p-3 shadow-sm ring-1 ring-emerald-300">
                  <span className="block text-xl font-extrabold text-emerald-700">
                    {combineStats.unique}
                  </span>
                  <span className="text-[11px] font-bold text-emerald-800">
                    Clean Unique URLs
                  </span>
                </div>
              </div>
            </div>
          )}

          {error && (
            <div
              role="alert"
              className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
            >
              {error}
            </div>
          )}

          {/* RESULTS DISPLAY SECTION */}
          {job && (
            <section className="rounded-2xl bg-white p-6 shadow-sm ring-1 ring-slate-200">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                <div>
                  <h2 className="text-lg font-bold">
                    {job.found} active URL{job.found === 1 ? "" : "s"} ready
                  </h2>
                  <p className="mt-0.5 text-sm text-slate-600">for “{job.keywords}”</p>
                  <p className="mt-1 text-xs text-slate-500">
                    Requested {job.requested}
                    {job.checked > 0 &&
                      ` · ${job.checked} checked · ${job.inactiveSkipped} skipped`}
                  </p>
                </div>
                <div className="flex flex-col gap-2 sm:items-end">
                  <DownloadButtons job={job} videos={videos} />
                  <button
                    type="button"
                    onClick={copyAll}
                    className="text-sm font-medium text-slate-600 hover:text-slate-900 cursor-pointer"
                  >
                    {copied ? "✓ Copied!" : "Copy all URLs"}
                  </button>
                </div>
              </div>

              <div className="mt-5 max-h-[560px] overflow-auto rounded-xl border border-slate-200">
                <table className="w-full text-left text-sm">
                  <thead className="sticky top-0 bg-slate-50 text-xs uppercase text-slate-500">
                    <tr>
                      <th className="px-3 py-2">#</th>
                      <th className="px-3 py-2">Video</th>
                      <th className="hidden px-3 py-2 md:table-cell">Source / Info</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {videos.map((v) => (
                      <tr key={v.id} className="hover:bg-slate-50">
                        <td className="px-3 py-2 text-slate-400">{v.position}</td>
                        <td className="px-3 py-2">
                          <div className="flex items-center gap-3">
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                              src={v.thumbnail}
                              alt={v.title ? `${v.title} thumbnail` : "YouTube video thumbnail"}
                              loading="lazy"
                              className="hidden h-12 w-20 shrink-0 rounded object-cover sm:block"
                            />
                            <div className="min-w-0">
                              <div className="truncate font-medium">
                                {v.title || v.videoId}
                              </div>
                              <a
                                href={v.url}
                                target="_blank"
                                rel="noreferrer"
                                className="block truncate text-xs text-red-600 hover:underline"
                              >
                                {v.url}
                              </a>
                            </div>
                          </div>
                        </td>
                        <td className="hidden px-3 py-2 text-xs text-slate-500 md:table-cell">
                          {v.keyword && (
                            <span className="mb-1 inline-block rounded bg-slate-100 px-1.5 py-0.5 text-[11px] font-medium text-slate-700">
                              {v.keyword}
                            </span>
                          )}
                          <div>{v.channel}</div>
                          <div>
                            {[v.duration, v.views, v.published].filter(Boolean).join(" · ")}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          )}
        </div>

        {/* SIDEBAR: RECENT SCRAPES */}
        <aside className="h-fit rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-200">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold uppercase tracking-wide text-slate-500">
              Recent scrapes
            </h2>
            {history.length > 1 && (
              <button
                type="button"
                onClick={() => {
                  const allIds = history
                    .filter((h) => h.status === "completed")
                    .map((h) => h.id);
                  setSelectedJobIds(allIds);
                  setActiveTab("combine");
                }}
                className="text-xs font-semibold text-red-600 hover:underline cursor-pointer"
              >
                Combine All
              </button>
            )}
          </div>

          <p className="mt-1 text-[11px] text-slate-400">
            Saved privately in your browser. Drag any card to Combine, or click{" "}
            <strong>+ Combine</strong>.
          </p>

          {history.length === 0 ? (
            <p className="mt-3 text-sm text-slate-500">
              Nothing yet. Your scrapes will show up here so you can download or combine them.
            </p>
          ) : (
            <ul className="mt-3 space-y-3">
              {history.map((h) => {
                const isSelected = selectedJobIds.includes(h.id);
                return (
                  <li
                    key={h.id}
                    draggable={h.status === "completed"}
                    onDragStart={(e) => {
                      e.dataTransfer.setData("scrape-job-id", h.id);
                      e.dataTransfer.setData("text/plain", h.id);
                      e.dataTransfer.effectAllowed = "copy";
                    }}
                    className={`group relative rounded-xl border p-3 text-sm transition ${
                      isSelected
                        ? "border-red-500 bg-red-50/50 ring-1 ring-red-500"
                        : "border-slate-200 hover:border-slate-300 hover:shadow-sm"
                    } ${h.status === "completed" ? "cursor-grab active:cursor-grabbing" : ""}`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="truncate font-medium text-slate-800" title={h.keywords}>
                        {h.keywords}
                      </div>
                      {h.status === "completed" && (
                        <span
                          className="text-[11px] text-slate-400 group-hover:text-slate-600"
                          title="Drag to Combine"
                        >
                          ⠿
                        </span>
                      )}
                    </div>

                    <div className="mt-0.5 text-xs text-slate-500">
                      {h.status === "failed" ? "Failed" : `${h.found}/${h.requested} URLs`} ·{" "}
                      {new Date(h.createdAt).toLocaleTimeString([], {
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </div>

                    {h.status === "completed" && (
                      <div className="mt-2.5 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs font-semibold">
                        <button
                          type="button"
                          onClick={() => openJob(h.id)}
                          className="text-slate-700 hover:underline cursor-pointer"
                        >
                          View
                        </button>
                        <button
                          type="button"
                          onClick={() => downloadHistoryJob(h.id, "txt")}
                          className="text-red-600 hover:underline cursor-pointer"
                        >
                          TXT
                        </button>
                        <button
                          type="button"
                          onClick={() => downloadHistoryJob(h.id, "csv")}
                          className="text-red-600 hover:underline cursor-pointer"
                        >
                          CSV
                        </button>
                        <button
                          type="button"
                          onClick={() => downloadHistoryJob(h.id, "json")}
                          className="text-red-600 hover:underline cursor-pointer"
                        >
                          JSON
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            toggleJobInCombine(h.id);
                            setActiveTab("combine");
                          }}
                          className={`rounded px-1.5 py-0.5 text-[11px] transition cursor-pointer ${
                            isSelected
                              ? "bg-red-600 text-white"
                              : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                          }`}
                        >
                          {isSelected ? "✓ Added" : "+ Combine"}
                        </button>

                        <button
                          type="button"
                          onClick={() => removeJob(h.id)}
                          className="ml-auto text-slate-400 hover:text-red-600 cursor-pointer"
                        >
                          Delete
                        </button>
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </aside>
      </div>
    </>
  );
}
