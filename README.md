# YouTube URL Scraper & Combiner

A fast, stateless **YouTube URL Scraper & Combiner** built with Next.js App Router, TypeScript, and Tailwind CSS. Extract up to 500 active YouTube video URLs per search without a YouTube API key, verify video availability, combine & deduplicate multiple lists, and export to **TXT**, **CSV**, or **JSON**.

## Features

- **No API Key Required:** Extracts search results directly via YouTube search & `youtubei/v1/search` with multi-keyword round-robin mixing (up to 20 keywords per job).
- **Ranking & Priority Filters:** Sort results by **Relevance**, **Most Viewed**, **Trending**, or **Latest**.
- **Active URL Verification:** Optionally verifies each video via YouTube oEmbed before counting, skipping deleted, private, or unavailable videos.
- **Combine & Deduplicate:** Drag & drop recent scrapes or upload `.txt`, `.csv`, and `.json` files to merge lists and remove duplicate video IDs/URLs.
- **Instant Export:** Download results as clean URL lists (`.txt`), Excel-ready UTF-8 CSV (`.csv`), or structured JSON (`.json`).
- **Stateless & Privacy-Friendly:** Scrape history, combining, and exports run locally in the user's browser (`localStorage`), requiring zero server-side database or filesystem writes.
- **SEO & Production Ready:** Includes OpenGraph/Twitter metadata, dynamic `opengraph-image`, `robots.txt`, `sitemap.xml`, `manifest.webmanifest`, `WebApplication` + `FAQPage` JSON-LD structured data, and security headers.

## Tech Stack

- **Framework:** Next.js 16 (App Router, Turbopack)
- **Language:** TypeScript & React 19
- **Styling:** Tailwind CSS v4

## Local Development

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Configure environment variables (optional locally):**
   Copy `.env.example` to `.env.local` and set your site URL for canonicals & sitemap:
   ```env
   NEXT_PUBLIC_SITE_URL=http://localhost:3000
   ```

3. **Run the development server:**
   ```bash
   npm run dev
   ```
   Open [http://localhost:3000](http://localhost:3000).

## Production Build & Checks

```bash
npm run typecheck
npm run lint
npm run build
npm run start
```

## Deployment

Because the app is stateless (no server filesystem or database required), you can deploy it directly to any Node.js hosting provider such as **Render**, **Koyeb**, or **Railway**:

- **Build Command:** `npm run build`
- **Start Command:** `npm run start`
- **Environment Variable:** `NEXT_PUBLIC_SITE_URL=https://your-domain.com`

## Disclaimer

For personal research and educational use. Please respect YouTube's Terms of Service and creators' rights.
