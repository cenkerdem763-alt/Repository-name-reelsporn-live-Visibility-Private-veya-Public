// Direct video files and HTTPS iframe embed URLs can coexist.
const VIDEO_EXT = /\.(mp4|webm|ogg|m3u8)(?:[?#]|$)/i;
export function isDirectVideoSource(value: string | undefined | null) { return VIDEO_EXT.test(value || ""); }
export function normalizeDirectVideoSource(value: string | null | undefined) {
  const src = (value || "").trim();
  if (!src || !isDirectVideoSource(src)) return undefined;
  if (src.startsWith("/") && !src.startsWith("//")) return src;
  try { const u = new URL(src); return u.protocol === "https:" ? u.toString() : undefined; }
  catch { return undefined; }
}
export function normalizeEmbedSource(value: string | null | undefined) {
  const raw = (value || "").trim();
  if (!raw) return undefined;
  // Accept a pasted iframe snippet, but never render arbitrary HTML.
  const match = raw.match(/<iframe\b[^>]*\bsrc\s*=\s*["']([^"']+)["'][^>]*>/i);
  const src = match ? match[1].replace(/&amp;/g, "&") : raw;
  if (!match && /[<>]/.test(src)) return undefined;
  try {
    const url = new URL(src);
    if (url.protocol !== "https:" || url.username || url.password) return undefined;
    if (isDirectVideoSource(url.toString())) return undefined;
    return url.toString();
  } catch { return undefined; }
}
export function normalizeVideoSource(value: string | null | undefined) {
  return normalizeDirectVideoSource(value) || normalizeEmbedSource(value);
}
