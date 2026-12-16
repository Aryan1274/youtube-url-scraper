import AdSlot from "@/components/AdSlot";
import { HILLTOPADS_CONFIG } from "@/lib/hilltopads";

export default function SeoContentSection() {
  return (
    <section
      aria-label="About YouTube URL Scraper"
      className="mt-14 space-y-10 border-t border-slate-200 pt-10 text-slate-700"
    >
      {/* Intro & Value Proposition */}
      <article className="rounded-2xl bg-white p-6 shadow-sm ring-1 ring-slate-200 sm:p-8">
        <h2 className="text-2xl font-bold tracking-tight text-slate-900">
          Free Online YouTube URL Scraper &amp; Bulk Video Link Extractor
        </h2>
        <p className="mt-3 text-sm leading-relaxed text-slate-600 sm:text-base">
          Looking for a fast, reliable <strong>YouTube URL scraper</strong> without juggling API
          quotas or writing Python scripts? Our tool lets you{" "}
          <strong>extract YouTube video URLs</strong> by keyword or topic in seconds. Whether you
          need 10 links or 500 active video URLs, you can sort by <em>Relevance</em>,{" "}
          <em>Most Viewed</em>, <em>Trending</em>, or <em>Latest</em>, verify every video is live,
          and export clean lists as <strong>TXT</strong>, <strong>CSV</strong>, or{" "}
          <strong>JSON</strong>.
        </p>

        <div className="mt-6 grid gap-4 sm:grid-cols-3">
          <div className="rounded-xl bg-slate-50 p-4 ring-1 ring-slate-200/70">
            <h3 className="text-sm font-bold text-slate-900">
              1. Enter Topics or Keywords
            </h3>
            <p className="mt-1 text-xs leading-relaxed text-slate-600">
              Add one keyword or paste up to 20 keywords separated by commas or new lines. Results
              are mixed evenly across all keywords.
            </p>
          </div>
          <div className="rounded-xl bg-slate-50 p-4 ring-1 ring-slate-200/70">
            <h3 className="text-sm font-bold text-slate-900">
              2. Filter &amp; Verify Active Links
            </h3>
            <p className="mt-1 text-xs leading-relaxed text-slate-600">
              Choose up to 500 URLs, pick your ranking mode, and automatically filter out deleted,
              private, or unavailable YouTube videos.
            </p>
          </div>
          <div className="rounded-xl bg-slate-50 p-4 ring-1 ring-slate-200/70">
            <h3 className="text-sm font-bold text-slate-900">
              3. Export or Deduplicate Lists
            </h3>
            <p className="mt-1 text-xs leading-relaxed text-slate-600">
              Download ready-to-use TXT URL lists, Excel-compatible CSV spreadsheets with titles and
              views, or merge multiple files with zero duplicates.
            </p>
          </div>
        </div>
      </article>

      {/* Features & Use Cases */}
      <div className="space-y-6">
        <article className="rounded-2xl bg-white p-6 shadow-sm ring-1 ring-slate-200">
          <h2 className="text-lg font-bold text-slate-900">
            Why Use This YouTube Link Extractor?
          </h2>
          <ul className="mt-3 space-y-2.5 text-sm text-slate-600">
            <li>
              <strong>No YouTube API Key Required:</strong> Extract video URLs instantly with zero
              Google Cloud setup or daily quota limits.
            </li>
            <li>
              <strong>Bulk YouTube URL Extraction:</strong> Scrape up to 500 unique video links per
              search with title, channel, views, duration, and publish date.
            </li>
            <li>
              <strong>Built-in URL Combiner &amp; Deduplicator:</strong> Upload{" "}
              <code>.txt</code>, <code>.csv</code>, or <code>.json</code> files and merge them with
              past scrapes to remove duplicate video IDs automatically.
            </li>
            <li>
              <strong>Private Browser History:</strong> Your recent scrapes stay stored locally in
              your browser so nobody else sees your research.
            </li>
          </ul>
        </article>

        {/* Placement 3: Content / FAQ Native Banner */}
        {/* HILLTOPADS_NATIVE_FAQ_BANNER_SCRIPT_HERE */}
        <div className="flex justify-center">
          <AdSlot
            id="hilltopads-content-native"
            variant="native"
            scriptSrc={HILLTOPADS_CONFIG.contentNativeScriptSrc}
            placeholderComment="HILLTOPADS_NATIVE_FAQ_BANNER_SCRIPT_HERE (728x90 / 336x280)"
          />
        </div>

        <article className="rounded-2xl bg-white p-6 shadow-sm ring-1 ring-slate-200">
          <h2 className="text-lg font-bold text-slate-900">
            Popular Use Cases
          </h2>
          <ul className="mt-3 space-y-2.5 text-sm text-slate-600">
            <li>
              <strong>YouTube SEO &amp; Competitor Research:</strong> Find top-viewed and trending
              videos for any niche keyword in seconds.
            </li>
            <li>
              <strong>Dataset &amp; AI Training Collection:</strong> Build clean, verified lists of
              video URLs for transcription, summarization, or research pipelines.
            </li>
            <li>
              <strong>Content Curation &amp; Playlists:</strong> Gather active tutorials, music,
              reviews, or educational videos and export them to CSV.
            </li>
            <li>
              <strong>List Cleaning:</strong> Use the YouTube URL deduplicator to merge multiple
              scraped lists into one clean master file.
            </li>
          </ul>
        </article>
      </div>

      {/* FAQ Section matching JSON-LD */}
      <article className="rounded-2xl bg-white p-6 shadow-sm ring-1 ring-slate-200 sm:p-8">
        <h2 className="text-xl font-bold text-slate-900">
          Frequently Asked Questions
        </h2>
        <div className="mt-4 divide-y divide-slate-200">
          <details className="group py-3" open>
            <summary className="cursor-pointer list-none font-semibold text-slate-900 flex items-center justify-between">
              <span>What is a YouTube URL Scraper?</span>
              <span className="text-slate-400 group-open:rotate-180 transition">▾</span>
            </summary>
            <p className="mt-2 text-sm text-slate-600">
              A YouTube URL scraper is an automated tool that extracts YouTube video links, titles,
              channel names, view counts, and durations from YouTube search results based on
              keywords—saving hours of manual copy-pasting.
            </p>
          </details>

          <details className="group py-3">
            <summary className="cursor-pointer list-none font-semibold text-slate-900 flex items-center justify-between">
              <span>How do I scrape YouTube video URLs in bulk?</span>
              <span className="text-slate-400 group-open:rotate-180 transition">▾</span>
            </summary>
            <p className="mt-2 text-sm text-slate-600">
              Enter your keywords in the box above, select how many URLs you want (from 10 up to
              500), choose Relevance, Most Viewed, Trending, or Latest, and click{" "}
              <strong>Scrape YouTube URLs</strong>. Once finished, download the list as TXT, CSV, or
              JSON.
            </p>
          </details>

          <details className="group py-3">
            <summary className="cursor-pointer list-none font-semibold text-slate-900 flex items-center justify-between">
              <span>Does this YouTube link extractor remove deleted or private videos?</span>
              <span className="text-slate-400 group-open:rotate-180 transition">▾</span>
            </summary>
            <p className="mt-2 text-sm text-slate-600">
              Yes. When <strong>Verify each URL is active</strong> is checked, the scraper checks
              every video before adding it to your final count so deleted, private, and unavailable
              links are skipped.
            </p>
          </details>

          <details className="group py-3">
            <summary className="cursor-pointer list-none font-semibold text-slate-900 flex items-center justify-between">
              <span>Can I combine and deduplicate multiple YouTube URL files?</span>
              <span className="text-slate-400 group-open:rotate-180 transition">▾</span>
            </summary>
            <p className="mt-2 text-sm text-slate-600">
              Yes. Open the <strong>Combine &amp; Deduplicate</strong> tab, drag in recent scrapes
              or upload <code>.txt</code>, <code>.csv</code>, or <code>.json</code> files from your
              computer, and merge them into a single duplicate-free export.
            </p>
          </details>
        </div>
      </article>
    </section>
  );
}
