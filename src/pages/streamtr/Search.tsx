import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { Eye, Film, Flame, Play, Search as SearchIcon, SlidersHorizontal, ThumbsUp, Tv, X } from "lucide-react";
import { Seo } from "@/components/streamtr/Seo";
import { ContentCard } from "@/components/streamtr/ContentCard";
import { VideoHoverPreview } from "@/components/streamtr/VideoHoverPreview";
import { useApp } from "@/contexts/AppContext";
import type { Title } from "@/data/content";
import { useAllTitles } from "@/hooks/useContent";
import { Button } from "@/components/ui/button";
import { compareNewest, isCatalogueDiscoverable, riskyDiscoveryLabel } from "@/lib/catalogueMetadata";

const PAGE_SIZE = 24;
const ALL_GENRES = "Tümü";
type TypeFilter = "all" | "film" | "dizi";
type SortMode = "relevance" | "newest";

const TYPE_FILTERS: Array<{ value: TypeFilter; label: string }> = [
  { value: "all", label: "Tümü" },
  { value: "film", label: "Video" },
  { value: "dizi", label: "Seri" },
];

const SORT_OPTIONS: Array<{ value: SortMode; label: string }> = [
  { value: "relevance", label: "Akıllı sıralama" },
  { value: "newest", label: "En yeni" },
];

function normalize(value: string) {
  return value.toLocaleLowerCase("tr").trim();
}

function getInitialTypeFilter(value: string | null): TypeFilter {
  return TYPE_FILTERS.some((option) => option.value === value) ? (value as TypeFilter) : "all";
}

function getInitialSortMode(value: string | null): SortMode {
  return SORT_OPTIONS.some((option) => option.value === value) ? (value as SortMode) : "relevance";
}

function getMatchScore(title: Title, query: string) {
  const q = normalize(query);
  if (!q) return 0;

  const itemTitle = normalize(title.title);
  const description = normalize(title.description);
  const genres = title.genres.map(normalize);

  let score = 0;
  if (itemTitle === q) score += 120;
  if (itemTitle.startsWith(q)) score += 80;
  if (itemTitle.includes(q)) score += 50;
  if (genres.some((genre) => genre === q)) score += 45;
  if (genres.some((genre) => genre.includes(q))) score += 30;
  if (description.includes(q)) score += 15;
  return score;
}

function TypeIcon({ value }: { value: TypeFilter }) {
  if (value === "film") return <Film className="h-4 w-4" />;
  if (value === "dizi") return <Tv className="h-4 w-4" />;
  return <Flame className="h-4 w-4" />;
}

function SearchResultCard({ item }: { item: Title }) {
  return <ContentCard item={item} />;
}

export default function Search() {
  const { data: catalogue = [] } = useAllTitles();
  const titles=useMemo(()=>catalogue.filter(isCatalogueDiscoverable),[catalogue]);
  const [searchParams, setSearchParams] = useSearchParams();
  const inputRef = useRef<HTMLInputElement>(null);
  const [q, setQ] = useState(searchParams.get("q") || "");
  const [typeFilter, setTypeFilter] = useState<TypeFilter>(getInitialTypeFilter(searchParams.get("type")));
  const [selectedGenre, setSelectedGenre] = useState(searchParams.get("genre") || ALL_GENRES);
  const [sortMode, setSortMode] = useState<SortMode>(getInitialSortMode(searchParams.get("sort")));
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
  const [filterOpen, setFilterOpen] = useState(() => searchParams.get("filters") === "1");

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  useEffect(() => {
    const params: Record<string, string> = {};
    if (q.trim()) params.q = q.trim();
    if (typeFilter !== "all") params.type = typeFilter;
    if (selectedGenre !== ALL_GENRES) params.genre = selectedGenre;
    if (sortMode !== "relevance") params.sort = sortMode;
    setSearchParams(params, { replace: true });
  }, [q, selectedGenre, setSearchParams, sortMode, typeFilter]);

  useEffect(() => {
    setVisibleCount(PAGE_SIZE);
  }, [q, selectedGenre, sortMode, typeFilter]);

  const genres = useMemo(() => {
    const counts = new Map<string, number>();
    titles.flatMap((title) => title.genres).filter(Boolean).forEach((genre) => {
      counts.set(genre, (counts.get(genre) || 0) + 1);
    });

    return [
      ALL_GENRES,
      ...[...counts.entries()]
        .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], "tr"))
        .slice(0, 12)
        .map(([genre]) => genre),
    ];
  }, [titles]);

  const query = normalize(q);
  const isSearching = Boolean(query);

  const list = useMemo(() => {
    const filtered = titles.filter((title) => {
      if(riskyDiscoveryLabel(query))return false;
      const matchesType = typeFilter === "all" || title.type === typeFilter;
      const matchesGenre = selectedGenre === ALL_GENRES || title.genres.includes(selectedGenre);
      const score = getMatchScore(title, query);
      const matchesQuery = !query || score > 0;
      return matchesType && matchesGenre && matchesQuery;
    });

    return [...filtered].sort((a, b) => {
      if (sortMode === "newest") return compareNewest(a,b);
      return isSearching
        ? getMatchScore(b, query) - getMatchScore(a, query) || compareNewest(a,b)
        : compareNewest(a,b);
    });
  }, [isSearching, query, selectedGenre, sortMode, titles, typeFilter]);

  const visibleItems = list.slice(0, visibleCount);
  const hasAdvancedFilters = typeFilter !== "all" || selectedGenre !== ALL_GENRES || sortMode !== "relevance";
  const hasFilters = Boolean(q.trim()) || hasAdvancedFilters;
  const heading = isSearching
    ? `"${q.trim()}" araması`
    : selectedGenre !== ALL_GENRES
      ? selectedGenre
      : "Videolar";
  const resultLabel = isSearching ? `${list.length} eşleşme` : `${list.length} video`;

  const clearFilters = () => {
    setQ("");
    setTypeFilter("all");
    setSelectedGenre(ALL_GENRES);
    setSortMode("relevance");
    inputRef.current?.focus();
  };

  return (
    <main className="min-h-screen bg-[linear-gradient(180deg,#0c0912_0%,#08060d_42%,#060509_100%)] pb-20 pt-20">
      <Seo
        title="Türkçe Reels Porno Arama - ReelsPorn"
        description="ReelsPorn arama sayfasında Türkçe reels porno, amatör video ve trend 18+ içerikleri keşfet."
        path="/ara"
        robots="noindex,follow"
      />
      <section className="border-b border-primary/20 bg-[linear-gradient(180deg,rgba(121,83,185,0.12),rgba(10,8,15,0.98)_58%,hsl(var(--background)))] px-4 py-5 md:px-8">
        <div className="mx-auto max-w-[1480px]">
          <div className="flex max-w-[780px] items-center gap-2">
            <div role="search" className="flex h-12 min-w-0 flex-1 items-center gap-2 rounded-xl border border-white/15 bg-[#171320] px-3 focus-within:border-[#a387dc]/70 focus-within:ring-2 focus-within:ring-[#a387dc]/15">
              <SearchIcon aria-hidden="true" className="h-5 w-5 shrink-0 text-[#a387dc]" />
              <input ref={inputRef} id="searchbox" type="search" inputMode="search" aria-label="Video veya kategori ara" value={q} onChange={(event) => setQ(event.target.value)} placeholder="Video veya kategori ara" className="min-w-0 flex-1 bg-transparent text-base font-medium text-foreground outline-none placeholder:text-muted-foreground [&::-webkit-search-cancel-button]:hidden" />
              {q && <button type="button" onClick={() => { setQ(""); inputRef.current?.focus(); }} className="grid h-10 w-10 shrink-0 place-items-center rounded-lg text-muted-foreground hover:bg-white/10 hover:text-white" aria-label="Aramayı temizle"><X className="h-5 w-5" /></button>}
            </div>
            <button type="button" onClick={() => setFilterOpen(open => !open)} aria-label="Filtreler" aria-expanded={filterOpen} aria-controls="search-filter-panel" className={`relative grid h-12 w-12 shrink-0 place-items-center rounded-xl border transition ${filterOpen || hasAdvancedFilters ? "border-[#a387dc]/60 bg-[#a387dc]/15 text-[#c2adee]" : "border-[#a387dc]/30 bg-[#211a30] text-[#c2adee]"}`}>
              <SlidersHorizontal aria-hidden="true" className="h-5 w-5" />
              {hasAdvancedFilters && <span className="absolute right-2 top-2 h-1.5 w-1.5 rounded-full bg-[#a387dc]" />}
            </button>
          </div>
          <div id="search-filter-panel" hidden={!filterOpen} className={filterOpen ? "mt-3 flex max-w-[780px] flex-col gap-3 rounded-xl border border-white/10 bg-[#15121d] p-3 sm:p-4" : "hidden"}>
            <div className="flex min-w-0 w-full gap-2 overflow-x-auto pb-2 scrollbar-hide">
              {genres.map((genre) => (
                <button
                  key={genre}
                  type="button"
                  onClick={() => setSelectedGenre(genre)}
                  aria-pressed={selectedGenre === genre}
                  className={`h-9 shrink-0 rounded-full border px-3 text-xs font-semibold transition ${
                    selectedGenre === genre
                      ? "border-primary/50 bg-primary/90 text-primary-foreground"
                      : "border-white/10 bg-white/[0.045] text-zinc-300 hover:border-primary/30 hover:bg-white/[0.075] hover:text-white"
                  }`}
                >
                  {genre}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="grid grid-cols-3 rounded-lg border border-white/10 bg-white/[0.045] p-1">
                {TYPE_FILTERS.map(({ value, label }) => (
                  <button
                    key={value}
                    type="button"
                    onClick={() => setTypeFilter(value)}
                    aria-pressed={typeFilter === value}
                    className={`flex h-10 items-center justify-center gap-2 rounded-md px-3 text-sm font-bold transition ${
                      typeFilter === value
                        ? "bg-primary text-primary-foreground"
                        : "text-muted-foreground hover:bg-secondary hover:text-foreground"
                    }`}
                  >
                    <TypeIcon value={value} />
                    {label}
                  </button>
                ))}
              </div>

              <label className="relative flex h-12 min-w-[10rem] items-center rounded-lg border border-white/10 bg-white/[0.045] px-3">
                <SlidersHorizontal className="mr-2 h-4 w-4 text-muted-foreground" />
                <select
                  value={sortMode}
                  onChange={(event) => setSortMode(event.target.value as SortMode)}
                  className="h-full flex-1 appearance-none bg-transparent text-sm font-bold outline-none"
                  aria-label="Sıralama"
                >
                  {SORT_OPTIONS.map(({ value, label }) => (
                    <option key={value} value={value}>
                      {label}
                    </option>
                  ))}
                </select>
              </label>
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-[1480px] px-4 pt-6 md:px-8">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <div className="min-w-0">
            <h1 className="truncate text-xl font-extrabold tracking-tight md:text-2xl">{heading}</h1>
            <div className="mt-1 flex flex-wrap items-center gap-2 text-sm font-semibold text-muted-foreground">
              <span>{resultLabel}</span>
              {!isSearching && <span className="flex items-center gap-1 text-primary"><Flame className="h-3.5 w-3.5" /> eklenme sırasına göre</span>}
            </div>
          </div>
          {hasFilters && (
            <Button variant="secondary" onClick={clearFilters}>
              <X className="mr-2 h-4 w-4" />
              Temizle
            </Button>
          )}
        </div>

        {visibleItems.length ? (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {visibleItems.map((title) => (
              <SearchResultCard key={title.id} item={title} />
            ))}
          </div>
        ) : (
          <div className="grid min-h-[22rem] place-items-center rounded-lg border border-dashed border-white/12 bg-white/[0.025] px-6 text-center">
            <div>
              <div className="mx-auto grid h-12 w-12 place-items-center rounded-md border border-white/10 bg-card text-muted-foreground">
                <SearchIcon className="h-5 w-5" />
              </div>
              <h2 className="mt-4 text-xl font-extrabold">Sonuç yok</h2>
              <p className="mt-2 text-sm text-muted-foreground">Aramana uygun sonuç bulunamadı.</p>
              {hasFilters && (
                <Button variant="secondary" className="mt-5" onClick={clearFilters}>
                  <X className="mr-2 h-4 w-4" />
                  Temizle
                </Button>
              )}
            </div>
          </div>
        )}

        {visibleCount < list.length && (
          <div className="mt-10 flex justify-center">
            <Button variant="secondary" onClick={() => setVisibleCount((count) => count + PAGE_SIZE)}>
              Daha fazla göster
            </Button>
          </div>
        )}
      </section>
    </main>
  );
}
