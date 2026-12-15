import { ImageResponse } from "next/og";

export const runtime = "edge";
export const alt = "YouTube URL Scraper – Bulk Video Link Extractor & Combiner";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          padding: "72px",
          background: "linear-gradient(135deg, #0f172a 0%, #1e293b 55%, #450a0a 100%)",
          color: "#ffffff",
          fontFamily: "sans-serif",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: "20px",
            marginBottom: "32px",
          }}
        >
          <div
            style={{
              width: "72px",
              height: "72px",
              borderRadius: "18px",
              background: "#dc2626",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontSize: "36px",
              fontWeight: "bold",
            }}
          >
            ▶
          </div>
          <span
            style={{
              fontSize: "26px",
              fontWeight: 700,
              color: "#fca5a5",
              letterSpacing: "0.04em",
              textTransform: "uppercase",
            }}
          >
            Free Online Tool
          </span>
        </div>

        <div
          style={{
            fontSize: "64px",
            fontWeight: 800,
            lineHeight: 1.1,
            marginBottom: "24px",
          }}
        >
          YouTube URL Scraper &amp; Combiner
        </div>

        <div
          style={{
            fontSize: "30px",
            color: "#cbd5e1",
            lineHeight: 1.4,
            maxWidth: "960px",
          }}
        >
          Extract up to 500 active YouTube video URLs per search, verify availability, deduplicate lists, and export to TXT, CSV, or JSON.
        </div>
      </div>
    ),
    { ...size },
  );
}
