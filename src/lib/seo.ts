export function getSiteUrl(): string {
  const raw =
    process.env.NEXT_PUBLIC_SITE_URL ||
    process.env.VERCEL_PROJECT_PRODUCTION_URL ||
    process.env.RENDER_EXTERNAL_URL ||
    "http://localhost:3000";

  if (raw.startsWith("http://") || raw.startsWith("https://")) {
    return raw.replace(/\/+$/, "");
  }
  return `https://${raw.replace(/\/+$/, "")}`;
}

export const SEO_CONFIG = {
  name: "YouTube URL Scraper",
  shortName: "YT URL Scraper",
  title: "YouTube URL Scraper – Free Bulk YouTube Video URL Extractor & Combiner",
  description:
    "Free online YouTube URL scraper to extract active YouTube video URLs by keyword, filter by views or latest, remove duplicates, and export to TXT, CSV, or JSON.",
  keywords: [
    "youtube url scraper",
    "youtube url extractor",
    "scrape youtube urls",
    "youtube link extractor",
    "youtube video url finder",
    "bulk youtube url scraper",
    "extract youtube video links",
    "youtube search scraper",
    "youtube url list generator",
    "youtube url deduplicator",
    "export youtube urls to csv",
    "youtube scraper online free",
  ],
};
