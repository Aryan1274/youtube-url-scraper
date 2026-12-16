"use client";

import { useState } from "react";
import AdSlot from "@/components/AdSlot";
import { HILLTOPADS_CONFIG } from "@/lib/hilltopads";

export default function StickyBottomAd() {
  const [dismissed, setDismissed] = useState(false);

  if (dismissed || !HILLTOPADS_CONFIG.stickyAnchorScriptSrc.trim()) return null;

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-0 z-[999] flex justify-center px-2 pb-1">
      <div className="pointer-events-auto relative rounded-t-xl bg-white/95 shadow-lg ring-1 ring-slate-200 backdrop-blur-xs">
        <button
          type="button"
          onClick={() => setDismissed(true)}
          aria-label="Close advertisement"
          title="Close ad"
          className="absolute -top-2.5 -right-2.5 z-10 flex h-6 w-6 cursor-pointer items-center justify-center rounded-full bg-slate-800 text-xs font-bold text-white shadow hover:bg-red-600"
        >
          ×
        </button>

        {/* HILLTOPADS_STICKY_ANCHOR_SCRIPT_HERE */}
        <AdSlot
          id="hilltopads-sticky-anchor"
          variant="anchor"
          scriptSrc={HILLTOPADS_CONFIG.stickyAnchorScriptSrc}
          placeholderComment="HILLTOPADS_STICKY_ANCHOR_SCRIPT_HERE (728x90 / 320x50)"
          className="border-0 shadow-none"
        />
      </div>
    </div>
  );
}
