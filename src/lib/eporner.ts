import type { Title } from "@/data/content";

type ProviderVideo = {
  id?: string; title?: string; embed?: string; url?: string;
  default_thumb?: { src?: string }; thumbs?: { src?: string }[];
  length_min?: string; length_sec?: number; added?: string;
  keywords?: string; categories?: string[]; rate?: string | number;
};
function safeEmbed(video: ProviderVideo): string | undefined {
  if (video.id && /^[a-zA-Z0-9_-]+$/.test(video.id)) {
    return `https://www.eporner.com/embed/${video.id}/`;
  }
  if (!video.embed) return undefined;
  try {
    const u = new URL(video.embed);
    return u.protocol === "https:" && /(^|\.)eporner\.com$/i.test(u.hostname) && u.pathname.startsWith("/embed/")
      ? u.toString() : undefined;
  } catch { return undefined; }
}
function mapVideo(video: ProviderVideo, index: number): Title | null {
  const source = safeEmbed(video);
  const title = video.title?.trim();
  if (!source || !title || !video.id) return null;
  const poster = video.default_thumb?.src || video.thumbs?.[0]?.src || "/placeholder.svg";
  const keywords = typeof video.keywords === "string" ? video.keywords.split(",").map(x => x.trim()).filter(Boolean) : [];
  const categories = Array.isArray(video.categories) ? video.categories.filter((x): x is string => typeof x === "string") : [];
  const genres = [...new Set([...categories, ...keywords])].slice(0, 5);
  const year = video.added ? Number(video.added.slice(0, 4)) : new Date().getFullYear();
  return {
    id: `eporner-${video.id}`, title, poster, backdrop: poster,
    year: Number.isFinite(year) && year > 2000 ? year : new Date().getFullYear(),
    duration: video.length_min || (video.length_sec ? `${Math.floor(video.length_sec / 60)}:${String(video.length_sec % 60).padStart(2, "0")}` : "Video"),
    rating: "18+", genres: genres.length ? genres : ["Video"],
    description: title, match: 95, type: "film", videoUrl: source,
    featured: index < 12, publicationStatus: "published",
  };
}
export async function fetchEpornerTitles(pageCount = 1): Promise<Title[]> {
  const pages = Array.from({ length: Math.max(1, Math.min(pageCount, 40)) }, (_, i) => i + 1);
  const responses = await Promise.all(pages.map(page => fetch(`/api/eporner?page=${page}`)));
  const collected: Title[] = [];
  const seen = new Set<string>();
  for (const response of responses) {
    if (!response.ok) throw new Error(`Video API returned ${response.status}`);
    const data: unknown = await response.json();
    if (!data || typeof data !== "object" || !("videos" in data) || !Array.isArray(data.videos)) continue;
    for (const raw of data.videos as ProviderVideo[]) {
      const mapped = mapVideo(raw, collected.length);
      if (mapped && !seen.has(mapped.id)) { seen.add(mapped.id); collected.push(mapped); }
    }
  }
  return collected;
}

export async function fetchEpornerTitleById(id: string): Promise<Title | null> {
  const providerId = id.startsWith("eporner-") ? id.slice("eporner-".length) : "";
  if (!/^[A-Za-z0-9_-]{5,40}$/.test(providerId)) return null;
  const response = await fetch(`/api/eporner?id=${encodeURIComponent(providerId)}`);
  if (!response.ok) return null;
  const data: unknown = await response.json();
  if (!data || typeof data !== "object") return null;
  const video = "video" in data && data.video && typeof data.video === "object" ? data.video : data;
  return mapVideo(video as ProviderVideo, 0);
}
