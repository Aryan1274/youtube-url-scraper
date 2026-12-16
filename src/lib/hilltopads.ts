/**
 * Centralized HilltopAds Configuration
 * Paste your actual HilltopAds script URLs / Zone IDs / Direct Link below.
 * Leaving any field empty ("") keeps the slot safely in placeholder mode.
 */
export const HILLTOPADS_CONFIG = {
  // HILLTOPADS_POPUNDER_SCRIPT_HERE (Zone 7737077)
  popunderScriptSrc:
    "https://smooth-survey.com/c/Dj9/6gb.2Y5llySJW/Qd9_NCzGcAzWN/z-Al3UNuyX0J3_N/zmMO3rMpDAggxY",

  // HILLTOPADS_INPAGE_PUSH_SCRIPT_HERE
  inPagePushScriptSrc:
    "https://juvenilechoice.com/bbXoVRsLd.Gplj0DY_Wbcf/ueEmA9yupZNUglckBPsTIc-3/MGzLcTxXMiD/kktwNJztcgzrN-zCEOxiMVwP",

  // HILLTOPADS_DIRECT_LINK_URL_HERE (Smart Link triggered on Scrape / Download clicks)
  directLinkUrl: "",

  // HILLTOPADS_BANNER_728x90_SCRIPT_HERE (Top Leaderboard: 728x90 desktop / 320x50 mobile)
  topLeaderboardScriptSrc: "",

  // HILLTOPADS_BANNER_300x250_SCRIPT_HERE (Action Zone Medium Rectangle: 300x250)
  actionRectangleScriptSrc:
    "https://juvenilechoice.com/bOXdV.swd/Gilt0JYGWbcH/Meums9PurZ/UZlXkRP/T-cH3DM/z/c-wrO/DXUFttNOz/cfzzNHzKAF4POvQ_",

  // HILLTOPADS_NATIVE_FAQ_BANNER_SCRIPT_HERE (Content / FAQ 300x250 Banner)
  contentNativeScriptSrc:
    "https://juvenilechoice.com/bOXdV.swd/Gilt0JYGWbcH/Meums9PurZ/UZlXkRP/T-cH3DM/z/c-wrO/DXUFttNOz/cfzzNHzKAF4POvQ_",

  // HILLTOPADS_STICKY_ANCHOR_SCRIPT_HERE (Sticky Bottom Anchor: 728x90 / 320x50)
  stickyAnchorScriptSrc: "",

  // Frequency cap for Direct Link / Popunder button trigger (2.5 minutes)
  directLinkCooldownMs: 150_000,
};

const COOLDOWN_STORAGE_KEY = "ht_direct_link_last_ts";

/**
 * Safely triggers the HilltopAds Direct Link with a localStorage cooldown.
 * Never throws or blocks the primary scrape/download action if an adblocker is active.
 */
export function triggerHilltopDirectLink(): void {
  if (typeof window === "undefined") return;
  const targetUrl = HILLTOPADS_CONFIG.directLinkUrl.trim();
  if (!targetUrl) return;

  try {
    const now = Date.now();
    const lastRaw = window.localStorage.getItem(COOLDOWN_STORAGE_KEY);
    const lastTs = lastRaw ? Number(lastRaw) : 0;

    if (Number.isFinite(lastTs) && now - lastTs < HILLTOPADS_CONFIG.directLinkCooldownMs) {
      return;
    }

    window.localStorage.setItem(COOLDOWN_STORAGE_KEY, String(now));
    window.open(targetUrl, "_blank", "noopener,noreferrer");
  } catch {
    // Silently ignore if localStorage or window.open is blocked by privacy/adblock tools
  }
}
