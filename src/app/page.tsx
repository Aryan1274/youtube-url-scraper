import AdSlot from "@/components/AdSlot";
import HilltopPopunder from "@/components/HilltopPopunder";
import ScraperWorkspace from "@/components/ScraperWorkspace";
import SeoContentSection from "@/components/SeoContentSection";
import StickyBottomAd from "@/components/StickyBottomAd";
import { HILLTOPADS_CONFIG } from "@/lib/hilltopads";

export default function Home() {
  return (
    <>
      <HilltopPopunder />

      <main className="mx-auto max-w-6xl px-4 pt-10 pb-28">
        <header className="mb-4 text-center">
          <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-red-600 text-white shadow-lg">
            <svg viewBox="0 0 24 24" aria-hidden="true" className="h-7 w-7 fill-current">
              <path d="M8 5v14l11-7z" />
            </svg>
          </div>
          <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
            YouTube URL Scraper &amp; Combiner
          </h1>
          <p className="mx-auto mt-2 max-w-2xl text-slate-600">
            Free bulk YouTube video URL extractor. Scrape active YouTube links by keyword, verify
            availability, remove duplicates, and export to TXT, CSV, or JSON.
          </p>
        </header>

        {/* Placement 1: Top Leaderboard Banner (728x90 desktop / 320x50 mobile, 16px top/bottom margin) */}
        {/* HILLTOPADS_BANNER_728x90_SCRIPT_HERE */}
        <div className="my-4 flex justify-center">
          <AdSlot
            id="hilltopads-top-leaderboard"
            variant="leaderboard"
            scriptSrc={HILLTOPADS_CONFIG.topLeaderboardScriptSrc}
            placeholderComment="HILLTOPADS_BANNER_728x90_SCRIPT_HERE (728x90 Desktop / 320x50 Mobile)"
          />
        </div>

        <ScraperWorkspace />
        <SeoContentSection />

        <footer className="mt-10 border-t border-slate-200 pt-6 text-center text-xs text-slate-500">
          For personal research and educational use. Respect YouTube’s Terms of Service and
          creators’ rights.
        </footer>
      </main>

      {/* Placement 4: Sticky Bottom Anchor Ad */}
      <StickyBottomAd />
    </>
  );
}
