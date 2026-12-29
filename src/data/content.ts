// Type definitions + DB mapping for content
import type { Tables } from "@/integrations/supabase/types";
import { normalizeDirectVideoSource, normalizeVideoSource } from "@/lib/videoSources";

export type Title = {
  slug?: string;
  id: string;
  title: string;
  poster: string;
  backdrop: string;
  year: number;
  createdAt?: string;
  duration: string;
  rating: string;
  genres: string[];
  description: string;
  match: number;
  type: "film" | "dizi";
  trailerUrl?: string;
  videoUrl?: string;
  previewUrl?: string;
  previewStart?: number;
  featured?: boolean;
  publicationStatus?: "published" | "unpublished" | "draft";
  playbackStatus?: "unchecked" | "healthy" | "warning" | "broken";
  playbackCheckedAt?: string | null;
  playbackError?: string | null;
  artworkStatus?: "unchecked" | "healthy" | "cached" | "warning" | "broken";
  artworkCheckedAt?: string | null;
  artworkCachedAt?: string | null;
  artworkError?: string | null;
  posterSourceUrl?: string | null;
  backdropSourceUrl?: string | null;
};

export type Row = { title: string; items: Title[] };

function isDirectPreviewVideo(value: string | null | undefined) {
  return /\.(mp4|webm|ogg)(\?|#|$)/i.test(value || "");
}

export function normalizePlayableSource(value: string | null | undefined) {
  return normalizeDirectVideoSource(value);
}

type JsonVideo = {
  slug?: string;
  id?: string;
  title?: string;
  category?: string;
  categories?: string[];
  thumbnail?: string;
  poster?: string;
  backdrop?: string;
  duration?: string;
  rating?: string;
  year?: number;
  createdAt?: string;
  created_at?: string;
  description?: string;
  videoUrl?: string;
  trailerUrl?: string;
  previewUrl?: string;
  previewStart?: number;
  featured?: boolean;
  type?: "film" | "dizi";
};

export const fallbackTitles: Title[] = [];
export const fallbackRows: Row[] = [];

function cleanDescription(value: string) {
  return value;
}

export function mapTitle(r: Tables<"titles">): Title {
  return {
    id: r.id,
    title: r.title,
    poster: r.poster_url || "/placeholder.svg",
    backdrop: r.backdrop_url || r.poster_url || "/placeholder.svg",
    year: r.year,
    createdAt: r.created_at || undefined,
    duration: r.duration,
    rating: r.rating,
    genres: r.genres ?? [],
    description: cleanDescription(r.description),
    match: r.match_score,
    type: (r.type as "film" | "dizi"),
    trailerUrl: normalizePlayableSource(r.trailer_url),
    videoUrl: normalizeVideoSource(r.video_url) || undefined,
    previewUrl: isDirectPreviewVideo(r.trailer_url) && r.trailer_url !== r.video_url ? r.trailer_url ?? undefined : undefined,
    previewStart: 0,
    featured: r.featured,
    publicationStatus: (r.publication_status as Title["publicationStatus"]) || "published",
    playbackStatus: (r.playback_status as Title["playbackStatus"]) || "unchecked",
    playbackCheckedAt: r.playback_checked_at,
    playbackError: r.playback_error,
    artworkStatus: (r.artwork_status as Title["artworkStatus"]) || "unchecked",
    artworkCheckedAt: r.artwork_checked_at,
    artworkCachedAt: r.artwork_cached_at,
    artworkError: r.artwork_error,
    posterSourceUrl: r.poster_source_url,
    backdropSourceUrl: r.backdrop_source_url,
  };
}

function slugify(value: string) {
  return value
    .trim()
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

function mapJsonVideo(video: JsonVideo, index: number): Title | null {
  const title = video.title?.trim();
  const source = normalizeVideoSource(video.videoUrl || video.trailerUrl);
  if (!title || !source) return null;

  const genres = video.categories?.length ? video.categories : [video.category || "Video"];
  const poster = video.poster || video.thumbnail || "/placeholder.svg";
  const backdrop = video.backdrop || video.thumbnail || poster;

  return {
    slug: video.slug,
    id: video.id || slugify(title) || `video-${index + 1}`,
    title,
    poster,
    backdrop,
    year: video.year || new Date().getFullYear(),
    createdAt: video.createdAt || video.created_at || undefined,
    duration: video.duration || "Video",
    rating: video.rating || "18+",
    genres,
    description: video.description || genres.join(", "),
    match: 95,
    type: video.type || "film",
    videoUrl: source,
    previewUrl: video.previewUrl || (isDirectPreviewVideo(source) ? source : undefined),
    previewStart: video.previewStart || 0,
    featured: video.featured ?? index < 6,
  };
}

export function mapJsonTitles(data: unknown): Title[] {
  if (!Array.isArray(data)) return [];
  return data.map((video, index) => mapJsonVideo(video, index))
    .filter((video): video is Title => Boolean(video));
}

export async function fetchJsonTitles(): Promise<Title[]> {
  const response = await fetch("/videos.json", { cache: "no-cache" });
  if (!response.ok) return [];

  const data = await response.json();
  if (!Array.isArray(data)) return [];

  return mapJsonTitles(data);
}

const LIVEADMIN_CATALOG_URL = import.meta.env.VITE_LIVEADMIN_CATALOG_URL || "https://reels-liveadmin.xyz/api/catalog";

export async function fetchLiveAdminTitles(): Promise<Title[]> {
  try {
    const response = await fetch(LIVEADMIN_CATALOG_URL, { cache: "no-store" });
    if (!response.ok) return [];
    return mapJsonTitles(await response.json());
  } catch (error) {
    console.warn("LiveAdmin catalogue unavailable:", error);
    return [];
  }
}

export function buildRowsFromTitles(titles: Title[]): Row[] {
  const genres = [...new Set(titles.flatMap((title) => title.genres).filter(Boolean))].slice(0, 4);
  const genreRows = genres.map((genre) => ({
    title: genre,
    items: titles.filter((title) => title.genres.includes(genre)),
  }));

  return [
    { title: "Bugün Öne Çıkanlar", items: titles.filter((title) => title.featured).slice(0, 12) || titles.slice(0, 12) },
    ...genreRows,
  ].filter((row) => row.items.length);
}
