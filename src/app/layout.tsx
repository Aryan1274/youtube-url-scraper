import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { Plus_Jakarta_Sans } from "next/font/google";
import { getSiteUrl, SEO_CONFIG } from "@/lib/seo";
import "./globals.css";

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-sans",
});

const siteUrl = getSiteUrl();

export const viewport: Viewport = {
  themeColor: "#dc2626",
  width: "device-width",
  initialScale: 1,
};

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: SEO_CONFIG.title,
    template: `%s | ${SEO_CONFIG.name}`,
  },
  description: SEO_CONFIG.description,
  keywords: SEO_CONFIG.keywords,
  applicationName: SEO_CONFIG.name,
  authors: [{ name: SEO_CONFIG.name }],
  creator: SEO_CONFIG.name,
  publisher: SEO_CONFIG.name,
  alternates: {
    canonical: "/",
  },
  openGraph: {
    type: "website",
    locale: "en_US",
    url: "/",
    siteName: SEO_CONFIG.name,
    title: SEO_CONFIG.title,
    description: SEO_CONFIG.description,
  },
  twitter: {
    card: "summary_large_image",
    title: SEO_CONFIG.title,
    description: SEO_CONFIG.description,
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-video-preview": -1,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
  category: "technology",
};

const jsonLd = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "WebApplication",
      name: SEO_CONFIG.name,
      url: siteUrl,
      applicationCategory: "UtilitiesApplication",
      operatingSystem: "Any",
      browserRequirements: "Requires JavaScript",
      offers: {
        "@type": "Offer",
        price: "0",
        priceCurrency: "USD",
      },
      description: SEO_CONFIG.description,
      featureList: [
        "Scrape up to 500 active YouTube video URLs per job",
        "Multi-keyword round-robin mixing",
        "Sort by Relevance, Most Viewed, Trending, or Latest",
        "Automatic active/unavailable video verification",
        "Combine and deduplicate TXT, CSV, and JSON URL lists",
        "Export results to TXT, CSV (Excel-ready), and JSON",
      ],
    },
    {
      "@type": "FAQPage",
      mainEntity: [
        {
          "@type": "Question",
          name: "What is a YouTube URL Scraper?",
          acceptedAnswer: {
            "@type": "Answer",
            text: "A YouTube URL Scraper is a tool that automatically extracts YouTube video links, titles, channel names, view counts, and durations from YouTube search results based on topics or keywords without needing a YouTube API key.",
          },
        },
        {
          "@type": "Question",
          name: "How do I extract YouTube video URLs in bulk?",
          acceptedAnswer: {
            "@type": "Answer",
            text: "Enter one or more keywords separated by commas or new lines, choose how many URLs you want (up to 500), select a sort order such as Relevance, Most Viewed, Trending, or Latest, and click Scrape URLs. You can then download the list as TXT, CSV, or JSON.",
          },
        },
        {
          "@type": "Question",
          name: "Does this YouTube link extractor remove deleted or private videos?",
          acceptedAnswer: {
            "@type": "Answer",
            text: "Yes. When 'Verify each URL is active' is enabled, the scraper checks each video before adding it to your results so deleted, private, or unavailable videos are filtered out.",
          },
        },
        {
          "@type": "Question",
          name: "Can I combine and deduplicate multiple YouTube URL files?",
          acceptedAnswer: {
            "@type": "Answer",
            text: "Yes. Switch to the Combine & Deduplicate tab, drag in recent scrapes or upload .txt, .csv, or .json files from your device, and merge them into a single duplicate-free list.",
          },
        },
      ],
    },
  ],
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={plusJakarta.variable}>
      <body className="min-h-screen bg-slate-100 font-sans text-slate-900 antialiased">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
        {children}
      </body>
    </html>
  );
}
