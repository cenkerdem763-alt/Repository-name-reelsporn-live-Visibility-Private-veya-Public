import { useQuery } from "@tanstack/react-query";

export type ArchiveItem = {
  id: string;
  title: string;
  url: string;
  cover: string | null;
  photos: number;
  videos: number;
  createdAt: string;
};

const ARCHIVES_URL = "https://reels-liveadmin.xyz/api/archives/public";

export function useArchives() {
  return useQuery({
    queryKey: ["published-archives"],
    refetchInterval: 30000,
    queryFn: async (): Promise<ArchiveItem[]> => {
      const response = await fetch(ARCHIVES_URL, {
        headers: { Accept: "application/json" },
        cache: "no-cache",
      });
      if (!response.ok) throw new Error(`Arşiv kataloğu HTTP ${response.status} döndürdü`);
      const payload: unknown = await response.json();
      return Array.isArray(payload) ? (payload as ArchiveItem[]) : [];
    },
  });
}
