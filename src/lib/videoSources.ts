const VIDEO_EXT = /\.(mp4|webm|ogg|m3u8)(?:[?#]|$)/i;
const PROVIDER_EMBED = /^https:\/\/www\.eporner\.com\/embed\/[A-Za-z0-9_-]+\/$/;
export function isDirectVideoSource(value: string | undefined | null) { return VIDEO_EXT.test(value || ""); }
export function isProviderEmbedSource(value: string | undefined | null) { return PROVIDER_EMBED.test((value || "").trim()); }
export function extractIframeNumber(value: string, key: "width" | "height") {
  const match = new RegExp(`(?:^|[?&])${key}=(\\d{2,4})`, "i").exec(value || "");
  return match ? Number(match[1]) : undefined;
}
export function normalizeProviderSource(value: string | null | undefined) {
  const src = (value || "").trim();
  if (!src) return undefined;
  if (PROVIDER_EMBED.test(src)) return src;
  if (!isDirectVideoSource(src)) return undefined;
  if (src.startsWith("/" ) && !src.startsWith("//")) return src;
  try { const u = new URL(src); return u.protocol === "https:" ? u.toString() : undefined; }
  catch { return undefined; }
}
