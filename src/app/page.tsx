import ScraperWorkspace from "@/components/ScraperWorkspace";
import SeoContentSection from "@/components/SeoContentSection";

export default function Home() {
  return (
    <main className="mx-auto max-w-6xl px-4 py-10">
      <header className="mb-8 text-center">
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

      <ScraperWorkspace />
      <SeoContentSection />

      <footer className="mt-10 border-t border-slate-200 pt-6 text-center text-xs text-slate-500">
        For personal research and educational use. Respect YouTube’s Terms of Service and creators’
        rights.
      </footer>
    </main>
  );
}
