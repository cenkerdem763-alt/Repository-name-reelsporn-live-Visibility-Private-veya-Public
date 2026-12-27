import { fetchEpornerTitles, fetchEpornerTitleById } from "@/lib/eporner";
import { useQuery } from "@tanstack/react-query";
import { normalizeVideoSource } from "@/lib/videoSources";
import { isCatalogueDiscoverable } from "@/lib/catalogueMetadata";
import { supabase } from "@/integrations/supabase/client";
import { demoTitle, withTemporaryDemo } from "@/data/demoContent";
import type { Tables } from "@/integrations/supabase/types";
import { buildRowsFromTitles, fallbackRows, fallbackTitles, fetchJsonTitles, mapJsonTitles, mapTitle, type Title, type Row } from "@/data/content";
import {
  buildWordPressRows,
  fetchWordPressTitle,
  fetchWordPressTitles,
  hasWordPressConfig,
} from "@/integrations/wordpress/client";

const hasSupabaseConfig = Boolean(import.meta.env.VITE_SUPABASE_URL && import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY);

// Temporarily keep the public catalogue empty without deleting stored records.
const publicCataloguePaused = false;

const sourceChoice = import.meta.env.VITE_CONTENT_SOURCE || "liveadmin";
const useLiveAdmin = true;
const useEporner = sourceChoice === "iptv" || sourceChoice === "eporner";
const LIVEADMIN_CATALOG_URL = "https://reels-liveadmin.xyz/api/catalog";
async function fetchLiveAdminTitles(): Promise<Title[]> {
  const response = await fetch(LIVEADMIN_CATALOG_URL, { headers: { Accept: "application/json" }, cache: "no-cache" });
  if (!response.ok) throw new Error(`LiveAdmin catalogue returned HTTP ${response.status}`);
  const payload: unknown = await response.json();
  const approvedIds = new Set<string>();
  if (Array.isArray(payload)) for (const row of payload) {
    if (row && typeof row === "object" && typeof row.id === "string" && row.id.startsWith("liveadmin-") && row.rightsReviewApproved === true) approvedIds.add(row.id);
  }
  return withoutBrokenTitles(mapJsonTitles(payload)).filter(isCatalogueDiscoverable)
    .map(title => ({ ...title, rightsReviewApproved: approvedIds.has(title.id) }));
}
const useWordPress = sourceChoice === "wordpress" && hasWordPressConfig;
const useLocalJson = !hasSupabaseConfig && !useWordPress && !useLiveAdmin && !useEporner;
type ContentRowItem = Tables<"content_row_items"> & { titles: Tables<"titles"> | null };
type TitleQueryOptions = { includeBroken?: boolean; apiPages?: number };

function withoutBrokenTitles(titles: Title[], includeBroken = false) {
  return includeBroken
    ? titles
    : titles.filter((title) =>
        Boolean(title.videoUrl && normalizeVideoSource(title.videoUrl)) &&
        (title.publicationStatus ?? "published") === "published" &&
        title.playbackStatus !== "broken" &&
        title.artworkStatus !== "broken"
      );
}



async function fetchBackupTitles(includeBroken = false) {
  if (hasSupabaseConfig) {
    const { data, error } = await supabase.from("titles").select("*").order("created_at", { ascending: false });
    if (error) {
      console.warn("Using fallback titles because Supabase titles failed:", error.message);
      return withoutBrokenTitles(fallbackTitles, includeBroken);
    }

    const titles = (data ?? []).map(mapTitle);
    return withoutBrokenTitles(titles.length ? titles : fallbackTitles, includeBroken);
  }

  try {
    return withoutBrokenTitles(await fetchJsonTitles(), includeBroken);
  } catch (error) {
    console.warn("Using fallback titles because local JSON titles failed:", error);
    return withoutBrokenTitles(fallbackTitles, includeBroken);
  }
}

async function fetchWordPressTitlesOnly(includeBroken = false) {
  try {
    const titles = withoutBrokenTitles(await fetchWordPressTitles(), includeBroken);
    return titles;
  } catch (error) {
    console.warn("WordPress titles failed:", error);
    return [];
  }
}

async function buildSupabaseRowsFromTitles() {
  return buildRowsFromTitles(await fetchBackupTitles());
}

export function useAllTitles(options: TitleQueryOptions = {}) {
  const includeBroken = options.includeBroken ?? false;
  const apiPages = options.apiPages ?? 1;
  return useQuery({
    refetchOnWindowFocus: true,
    refetchInterval: useLiveAdmin ? 30000 : false,
    queryKey: ["titles", apiPages, useLiveAdmin ? "liveadmin" : (useWordPress ? "wordpress" : (useLocalJson ? "json" : "supabase")), includeBroken ? "all" : "playable"],
    queryFn: async (): Promise<Title[]> => {
      if (publicCataloguePaused) return [];
      if (useEporner) return withoutBrokenTitles(await fetchEpornerTitles(apiPages), includeBroken);
      if (useLiveAdmin) return withTemporaryDemo(await fetchLiveAdminTitles());
      if (useLocalJson) {
        return withTemporaryDemo(withoutBrokenTitles(await fetchJsonTitles(), includeBroken));
      }

      if (useWordPress) {
        return withTemporaryDemo(await fetchWordPressTitlesOnly(includeBroken));
      }

      return withTemporaryDemo(await fetchBackupTitles(includeBroken));
    },
  });
}

export function useTitle(id: string | undefined) {
  return useQuery({
    queryKey: ["title", useLiveAdmin ? "liveadmin" : (useWordPress ? "wordpress" : (useLocalJson ? "json" : "supabase")), id],
    enabled: !!id,
    queryFn: async (): Promise<Title | null> => {
      if (publicCataloguePaused) return null;
      if (useEporner) return fetchEpornerTitleById(id!);
      if (id === demoTitle.id) {
        const catalogue = useLiveAdmin ? await fetchLiveAdminTitles() : useLocalJson ? await fetchJsonTitles() : useWordPress ? await fetchWordPressTitlesOnly() : await fetchBackupTitles();
        return catalogue.length ? null : demoTitle;
      }
      if (useLiveAdmin) return (await fetchLiveAdminTitles()).find((title) => title.id === id) ?? null;
      if (useLocalJson) {
        const titles = await fetchJsonTitles();
        return titles.find((title) => title.id === id) ?? null;
      }

      if (useWordPress) {
        return (await fetchWordPressTitle(id!)) ?? null;
      }

      const { data, error } = await supabase.from("titles").select("*").eq("id", id!).maybeSingle();
      if (error) {
        console.warn("Using fallback title because Supabase title failed:", error.message);
        return fallbackTitles.find((title) => title.id === id) ?? null;
      }
      const title = data ? mapTitle(data) : (hasSupabaseConfig ? null : fallbackTitles.find((title) => title.id === id) ?? null);
      return title &&
        Boolean(title.videoUrl && normalizeVideoSource(title.videoUrl)) &&
        (title.publicationStatus ?? "published") === "published" &&
        title.playbackStatus !== "broken" &&
        title.artworkStatus !== "broken"
        ? title
        : null;
    },
  });
}

export function useFeaturedTitles() {
  return useQuery({
    queryKey: ["featured-titles", useLiveAdmin ? "liveadmin" : (useWordPress ? "wordpress" : (useLocalJson ? "json" : "supabase"))],
    queryFn: async (): Promise<Title[]> => {
      if (publicCataloguePaused) return [];
      if (useEporner) return (await fetchEpornerTitles()).filter(title => title.featured);
      if (useLiveAdmin) return withTemporaryDemo(await fetchLiveAdminTitles()).filter(title => title.featured);
      if (useLocalJson) {
        const titles = await fetchJsonTitles();
        return withoutBrokenTitles(titles.filter((title) => title.featured));
      }

      if (useWordPress) {
        const titles = await fetchWordPressTitlesOnly();
        return titles.filter((title) => title.featured);
      }

      const { data, error } = await supabase.from("titles").select("*").eq("featured", true).order("match_score", { ascending: false });
      if (error) {
        console.warn("Using fallback featured titles because Supabase featured titles failed:", error.message);
        return withTemporaryDemo(withoutBrokenTitles(fallbackTitles.filter((title) => title.featured)));
      }
      const titles = (data ?? []).map(mapTitle);
      return withoutBrokenTitles(hasSupabaseConfig ? titles : fallbackTitles.filter((title) => title.featured));
    },
  });
}

export function useContentRows() {
  return useQuery({
    queryKey: ["content-rows", useLiveAdmin ? "liveadmin" : (useWordPress ? "wordpress" : (useLocalJson ? "json" : "supabase"))],
    queryFn: async (): Promise<Row[]> => {
      if (publicCataloguePaused) return [];
      if (useEporner) return buildRowsFromTitles(await fetchEpornerTitles());
      if (useLiveAdmin) return buildRowsFromTitles(withTemporaryDemo(await fetchLiveAdminTitles()));
      if (useLocalJson) {
        const titles = await fetchJsonTitles();
        return buildRowsFromTitles(withTemporaryDemo(withoutBrokenTitles(titles)));
      }

      if (useWordPress) {
        const titles = await fetchWordPressTitlesOnly();
        return buildWordPressRows(withTemporaryDemo(titles));
      }

      const { data: rows, error: e1 } = await supabase.from("content_rows").select("id, title, position").order("position");
      if (e1) {
        console.warn("Using Supabase titles because content rows failed:", e1.message);
        return hasSupabaseConfig ? buildSupabaseRowsFromTitles() : fallbackRows;
      }

      if (!rows?.length) {
        return hasSupabaseConfig
          ? buildSupabaseRowsFromTitles()
          : buildRowsFromTitles(withoutBrokenTitles(fallbackRows.flatMap((row) => row.items)));
      }

      const { data: items, error: e2 } = await supabase
        .from("content_row_items")
        .select("row_id, position, titles(*)")
        .order("position");
      if (e2) {
        console.warn("Using Supabase titles because content row items failed:", e2.message);
        return hasSupabaseConfig ? buildSupabaseRowsFromTitles() : fallbackRows;
      }

      const mappedRows = rows.map((r) => ({
        title: r.title,
        items: ((items ?? []) as ContentRowItem[])
          .filter((it): it is ContentRowItem & { titles: Tables<"titles"> } => it.row_id === r.id && Boolean(it.titles))
          .map((it) => mapTitle(it.titles))
          .filter((title) =>
            Boolean(title.videoUrl && normalizeVideoSource(title.videoUrl)) &&
            (title.publicationStatus ?? "published") === "published" &&
            title.playbackStatus !== "broken" &&
            title.artworkStatus !== "broken"
          ),
      }));
      if (hasSupabaseConfig && !mappedRows.some((row) => row.items.length)) {
        return buildSupabaseRowsFromTitles();
      }

      return hasSupabaseConfig
        ? mappedRows
        : mappedRows.some((row) => row.items.length)
          ? mappedRows
          : fallbackRows;
    },
  });
}

