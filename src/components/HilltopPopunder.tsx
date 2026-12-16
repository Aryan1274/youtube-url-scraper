"use client";

import Script from "next/script";
import { HILLTOPADS_CONFIG } from "@/lib/hilltopads";

export default function HilltopPopunder() {
  const popunderSrc = HILLTOPADS_CONFIG.popunderScriptSrc.trim();
  const inPagePushSrc = HILLTOPADS_CONFIG.inPagePushScriptSrc.trim();

  return (
    <>
      {/* HILLTOPADS_POPUNDER_SCRIPT_HERE */}
      {popunderSrc ? (
        <Script
          id="hilltopads-popunder"
          src={popunderSrc}
          strategy="afterInteractive"
          referrerPolicy="no-referrer-when-downgrade"
          onError={() => {}}
        />
      ) : null}

      {/* HILLTOPADS_INPAGE_PUSH_SCRIPT_HERE */}
      {inPagePushSrc ? (
        <Script
          id="hilltopads-inpage-push"
          src={inPagePushSrc}
          strategy="afterInteractive"
          referrerPolicy="no-referrer-when-downgrade"
          onError={() => {}}
        />
      ) : null}
    </>
  );
}
