// ─── Duration ─────────────────────────────────────────────────────────────────

/**
 * Converts seconds → "1:04:23" or "4:23"
 */
export function formatDuration(seconds: number): string {
  if (!seconds || seconds < 0) return "0:00";
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = Math.floor(seconds % 60);
  const mm = String(m).padStart(h > 0 ? 2 : 1, "0");
  const ss = String(s).padStart(2, "0");
  return h > 0 ? `${h}:${mm}:${ss}` : `${mm}:${ss}`;
}

// ─── View / Count formatting ──────────────────────────────────────────────────

/**
 * 1200 → "1.2K", 1_500_000 → "1.5M"
 */
export function formatCount(n: number): string {
  if (n >= 1_000_000_000) return `${(n / 1_000_000_000).toFixed(1)}B`;
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(1)}K`;
  return String(n);
}

// alias — kept for semantics at call sites
export const formatViews = formatCount;
export const formatSubscribers = formatCount;

// ─── Relative time ────────────────────────────────────────────────────────────

/**
 * Returns "2 hours ago", "3 days ago", etc.
 */
export function timeAgo(date: Date | string): string {
  const d = typeof date === "string" ? new Date(date) : date;
  const seconds = Math.floor((Date.now() - d.getTime()) / 1000);

  const intervals: [number, string][] = [
    [31_536_000, "year"],
    [2_592_000, "month"],
    [604_800, "week"],
    [86_400, "day"],
    [3_600, "hour"],
    [60, "minute"],
  ];

  for (const [secs, label] of intervals) {
    const count = Math.floor(seconds / secs);
    if (count >= 1) return `${count} ${label}${count > 1 ? "s" : ""} ago`;
  }
  return "just now";
}

// ─── Slug ─────────────────────────────────────────────────────────────────────

/**
 * "My Awesome Video!" → "my-awesome-video"
 */
export function slugify(str: string): string {
  return str
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-]/g, "")
    .replace(/[\s_-]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

// ─── Video helpers ────────────────────────────────────────────────────────────

/**
 * Returns true if the video qualifies as a Short (≤ 180s)
 */
export function isShort(durationSeconds: number): boolean {
  return durationSeconds <= 180;
}

/**
 * Clamps a watch position to valid range [0, duration]
 */
export function clampWatchPosition(position: number, duration: number): number {
  return Math.max(0, Math.min(position, duration));
}

/**
 * Returns watch percentage 0–100
 */
export function watchPercent(watched: number, duration: number): number {
  if (!duration) return 0;
  return Math.round((watched / duration) * 100);
}

// ─── URL / string helpers ─────────────────────────────────────────────────────

/**
 * Strips query params + hash from a URL, returns the clean path
 */
export function cleanUrl(url: string): string {
  try {
    const u = new URL(url);
    return `${u.origin}${u.pathname}`;
  } catch {
    return url;
  }
}

/**
 * Truncates a string to maxLen with an ellipsis
 */
export function truncate(str: string, maxLen: number): string {
  if (str.length <= maxLen) return str;
  return str.slice(0, maxLen - 1) + "…";
}

/**
 * Splits a comma-separated tag string into a cleaned array
 */
export function parseTags(raw: string): string[] {
  return raw
    .split(",")
    .map((t) => t.trim().toLowerCase())
    .filter(Boolean)
    .slice(0, 15); // max 15 tags
}