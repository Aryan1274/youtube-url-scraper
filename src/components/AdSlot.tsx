"use client";

import { useEffect, useRef } from "react";

export type AdVariant = "leaderboard" | "rectangle" | "native" | "anchor";

type AdSlotProps = {
  id: string;
  variant: AdVariant;
  scriptSrc?: string;
  placeholderComment: string;
  className?: string;
};

const VARIANT_CLASSES: Record<AdVariant, string> = {
  // 728x90 on desktop, 320x50 on mobile
  leaderboard:
    "w-full max-w-[320px] min-h-[50px] md:max-w-[728px] md:min-h-[90px]",
  // 300x250 Medium Rectangle
  rectangle: "w-full max-w-[300px] min-h-[250px]",
  // Full-width responsive native / display banner
  native: "w-full max-w-[728px] min-h-[90px] md:min-h-[120px]",
  // Sticky bottom anchor (320x50 mobile, 728x90 desktop)
  anchor: "w-[320px] min-h-[50px] md:w-[728px] md:min-h-[90px]",
};

export default function AdSlot({
  id,
  variant,
  scriptSrc,
  placeholderComment,
  className = "",
}: AdSlotProps) {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const container = containerRef.current;
    const src = scriptSrc?.trim();
    if (!container || !src) return;

    // Clear previous mount and inject async script safely (anti-adblock safe)
    container.innerHTML = "";
    try {
      const script = document.createElement("script");
      script.src = src;
      script.async = true;
      script.defer = true;
      script.setAttribute("data-cfasync", "false");
      script.onerror = () => {
        // Adblockers may block external ad scripts; fail silently without breaking UI
      };
      container.appendChild(script);
    } catch {
      // Ignore script injection errors
    }

    return () => {
      if (container) container.innerHTML = "";
    };
  }, [scriptSrc]);

  const hasScript = Boolean(scriptSrc?.trim());

  return (
    <div
      id={id}
      aria-label="Advertisement"
      data-ad-placeholder={placeholderComment}
      className={`mx-auto flex flex-col items-center justify-center overflow-hidden rounded-xl border border-slate-200/90 bg-white/80 text-center shadow-xs ${VARIANT_CLASSES[variant]} ${className}`}
    >
      <span className="w-full border-b border-slate-100 bg-slate-50/80 py-0.5 text-[10px] font-medium uppercase tracking-widest text-slate-400">
        Advertisement
      </span>

      <div
        ref={containerRef}
        className="flex flex-1 w-full items-center justify-center p-1"
      >
        {!hasScript && (
          <span className="px-2 text-[11px] font-medium text-slate-400 select-none">
            {placeholderComment}
          </span>
        )}
      </div>
    </div>
  );
}
