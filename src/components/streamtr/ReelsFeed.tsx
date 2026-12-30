import {inSection,rankedTags,itemTagSlugs,tagLabelFromSlug} from "@/lib/catalogSeo";
import {CatalogLinks} from "./CatalogLinks";
import { publicId } from "@/lib/videoUrl";
import { useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { ChevronDown, ChevronUp, Grid2X2, House, Maximize, Pause, Play, Search, SlidersHorizontal, Volume2, VolumeX, X } from "lucide-react";
import { useNavigate } from "react-router-dom";
import type { Title } from "@/data/content";
import { getDirectPlaybackSource, getEmbedPlaybackSource, hasPlayableSource } from "@/lib/playbackSource";
import { displayVideoTitle, displayVideoGenre, displayVideoDuration } from "@/lib/videoLocale";
import { StreamVideo } from "./StreamVideo";
import { ReportVideoLink } from "./ReportVideoLink";
import { VideoArtwork } from "./VideoArtwork";
import { AddedDate } from "./AddedDate";
import { compareNewest, isCatalogueDiscoverable, riskyDiscoveryLabel } from "@/lib/catalogueMetadata";

const MOBILE_QUERY = "(max-width: 767px)";
const ALL = "Tümü";
const GRID_PAGE_SIZE = 24;
type FeedMode = "all" | "turkish" | "amateur" | "new" | "featured" | "short";
const quickModes: ReadonlyArray<{id:FeedMode;label:string}> = [{id:"all",label:"Tümü"},{id:"turkish",label:"Türkçe"},{id:"amateur",label:"Amatör"},{id:"new",label:"Yeni"},{id:"featured",label:"Öne çıkanlar"},{id:"short",label:"Kısa videolar"}];
const normalizeSearch = (value:string) => value.toLocaleLowerCase("tr-TR").normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/ı/g,"i");
const isShort = (item:Title) => {const duration=(item.duration||"").trim();const parts=duration.split(":").map(Number);return normalizeSearch(duration)==="kisa video"||item.genres.some(g=>normalizeSearch(g)==="kisa video")||(/^\d{1,2}:\d{2}$/.test(duration)&&parts[0]*60+parts[1]<=180);};
// Do not promote labels that indicate potentially unauthorized intimate material.
const isMobileViewport = () => typeof window !== "undefined" && window.matchMedia(MOBILE_QUERY).matches;
const formatTime = (value: number) => {
  const seconds = Math.max(0, Math.floor(Number.isFinite(value) ? value : 0));
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
};

function matchesMode(item:Title,mode:FeedMode) {
 if(mode==="short")return isShort(item);
 if(mode==="turkish")return inSection("turkce",item);
 if(mode==="amateur")return inSection("amator",item);
 return mode!=="featured"||item.featured;
}
export function ReelsFeed({ items, onLoadMore, loadingMore, canLoadMore = false }: { items: Title[]; onLoadMore?: () => void; loadingMore?: boolean; canLoadMore?: boolean }) {
  const navigate = useNavigate();
  const [mobile, setMobile] = useState(isMobileViewport);
  const [view, setView] = useState<"grid" | "feed">("grid");
  const [gridLimit, setGridLimit] = useState(GRID_PAGE_SIZE);
  const [category, setCategory] = useState(ALL);
  const [mode, setMode] = useState<FeedMode>("all");
  const [searchDraft, setSearchDraft] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [searchFocused, setSearchFocused] = useState(false);
  const searchRef = useRef<HTMLInputElement>(null);
  const [active, setActive] = useState(0);
  const [muted, setMuted] = useState(true);
  const [playIntentId, setPlayIntentId] = useState<string | null>(null);
  const [controlsStartedId, setControlsStartedId] = useState<string | null>(null);
  const [sheet, setSheet] = useState(false);
  const [visible, setVisible] = useState(() => typeof document === "undefined" || !document.hidden);
  const [errors, setErrors] = useState<Record<string, boolean>>({});
  const [playing, setPlaying] = useState(false);
  const [controlsVisible, setControlsVisible] = useState(true);
  const [swipeHint, setSwipeHint] = useState(false);
  const swipeHintShown = useRef(false);
  const [feedOrder, setFeedOrder] = useState<{key: string; ids: string[]} | null>(null);
  const lastFeedStart = useRef<string | null>(null);
  const controlsTimer = useRef<number | null>(null);
  const filterActive = mode !== "all" || category !== ALL;
  const [time, setTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [playbackRate, setPlaybackRate] = useState(1);
  const scrollRef = useRef<HTMLDivElement>(null);
  const cardsRef = useRef<(HTMLElement | null)[]>([]);
  const activeRef = useRef(0);
  const videoRef = useRef<HTMLVideoElement | null>(null);

  const playable = useMemo(() => items.filter(item=>hasPlayableSource(item)&&isCatalogueDiscoverable(item)), [items]);
  const groups=useMemo(()=>rankedTags(playable).filter(([t])=>!riskyDiscoveryLabel(t)),[playable]);
  const visibleModes=quickModes.filter(({id})=>id==="all"||playable.some(item=>matchesMode(item,id)));
  const catalogue = useMemo(() => {
    const q = normalizeSearch(searchQuery.trim());
    const discoveryActive = Boolean(q) || mode !== "all" || category !== ALL;
    const result = playable.filter(item =>
      (!discoveryActive || !riskyDiscoveryLabel(q)) &&
      (category === ALL || itemTagSlugs(item).includes(category)) &&
      matchesMode(item,mode) &&
      (!q || [item.title, ...item.genres, item.description].some(value => normalizeSearch(value || "").includes(q)))
    );
    // The catalogue is received in newest-first order; stable year sorting preserves that order.
    return mode === "new" ? [...result].sort((a,b) => compareNewest(a,b)) : result;
  }, [playable, category, mode, searchQuery]);

  const filterKey = JSON.stringify([mode, category, searchQuery]);
  const feed = useMemo(() => {
    if (view !== "feed" || mode === "new" || feedOrder?.key !== filterKey) return catalogue;
    const byId = new Map(catalogue.map(item => [item.id, item]));
    const ordered: Title[] = [];
    for (const id of feedOrder.ids) {
      const item = byId.get(id);
      if (item) { ordered.push(item); byId.delete(id); }
    }
    // Newly loaded records are appended, never reshuffling the current video.
    return [...ordered, ...byId.values()];
  }, [view, mode, feedOrder, filterKey, catalogue]);

  const hasNextVideo = active < feed.length - 1;
  useEffect(() => {
    if (!mobile || view !== "feed" || !hasNextVideo || sheet) {
      setSwipeHint(false);
      return;
    }
    if (swipeHintShown.current) return;
    swipeHintShown.current = true;
    setSwipeHint(true);
    const timer = window.setTimeout(() => setSwipeHint(false), 1000);
    return () => window.clearTimeout(timer);
  }, [mobile, view, hasNextVideo, sheet]);

  useEffect(() => {
    const query = window.matchMedia(MOBILE_QUERY);
    const onChange = () => setMobile(query.matches);
    query.addEventListener("change", onChange);
    return () => query.removeEventListener("change", onChange);
  }, []);

  useEffect(() => {
    const change = () => setVisible(!document.hidden);
    document.addEventListener("visibilitychange", change);
    return () => document.removeEventListener("visibilitychange", change);
  }, []);

  useEffect(() => {
    activeRef.current = 0;
    setActive(0);
    setGridLimit(GRID_PAGE_SIZE);
    setPlayIntentId(null);
    scrollRef.current?.scrollTo({ top: 0, behavior: "auto" });
  }, [category, mode, searchQuery]);

  useLayoutEffect(() => {
    if (!mobile || view !== "feed") return;
    const card = cardsRef.current[activeRef.current];
    if (card && scrollRef.current) scrollRef.current.scrollTop = card.offsetTop;
  }, [mobile, view]);

  useEffect(() => {
    if (!mobile || view !== "feed") return;
    const root = scrollRef.current;
    if (!root) return;
    const observer = new IntersectionObserver(entries => {
      const best = entries.filter(entry => entry.isIntersecting && entry.intersectionRatio >= 0.65)
        .sort((left, right) => right.intersectionRatio - left.intersectionRatio)[0];
      if (!best) return;
      const next = Number((best.target as HTMLElement).dataset.index);
      if (Number.isFinite(next) && next !== activeRef.current) {
        activeRef.current = next;
        setActive(next);
        setPlayIntentId(null);
      }
    }, { root, threshold: [0.65, 0.9] });
    cardsRef.current.slice(0, feed.length).forEach(card => card && observer.observe(card));
    return () => observer.disconnect();
  }, [mobile, feed, view]);

  useEffect(() => {
    if (active >= feed.length && active !== 0) {
      activeRef.current = 0;
      setActive(0);
      setPlayIntentId(null);
      scrollRef.current?.scrollTo({ top: 0, behavior: "auto" });
    }
  }, [active, feed.length]);

  const currentId = feed[active]?.id;
  useEffect(() => { setControlsStartedId(null); }, [currentId, view]);
  const currentError = currentId ? errors[currentId] : false;
  useEffect(() => {
    setTime(0); setDuration(0); setPlaying(false);
    const video = mobile && view === "feed" ? cardsRef.current[active]?.querySelector("video") : null;
    videoRef.current = video ?? null;
    if (!video) return;
    const sync = () => {
      setTime(Number.isFinite(video.currentTime) ? video.currentTime : 0);
      setDuration(Number.isFinite(video.duration) ? video.duration : 0);
      setPlaying(!video.paused && !video.ended);
    };
    const events = ["timeupdate", "loadedmetadata", "durationchange", "play", "pause", "ended"] as const;
    events.forEach(event => video.addEventListener(event, sync));
    sync();
    return () => {
      events.forEach(event => video.removeEventListener(event, sync));
      videoRef.current = null;
    };
  }, [active, currentId, currentError, mobile, view]);

  useEffect(() => {
    if (videoRef.current) videoRef.current.playbackRate = playbackRate;
  }, [currentId, currentError, view, playbackRate]);

  function revealControls() {
    setControlsVisible(true);
    if (controlsTimer.current !== null) window.clearTimeout(controlsTimer.current);
    controlsTimer.current = window.setTimeout(() => setControlsVisible(false), 3200);
  }

  useEffect(() => {
    if (controlsTimer.current !== null) window.clearTimeout(controlsTimer.current);
    setControlsVisible(true);
    if (mobile && view === "feed" && playing) {
      controlsTimer.current = window.setTimeout(() => setControlsVisible(false), 3200);
    }
    return () => {
      if (controlsTimer.current !== null) window.clearTimeout(controlsTimer.current);
    };
  }, [active, mobile, playing, view]);

  useEffect(() => {
    if (!sheet) return;
    const close = (event: KeyboardEvent) => { if (event.key === "Escape") setSheet(false); };
    window.addEventListener("keydown", close);
    return () => window.removeEventListener("keydown", close);
  }, [sheet]);

  useEffect(() => {
    if (!mobile || view !== "feed" || sheet) return;
    const handleKey = (event: KeyboardEvent) => {
      if (event.altKey || event.ctrlKey || event.metaKey || (event.target as HTMLElement | null)?.closest("button, input, textarea, select, a, [contenteditable=true]")) return;
      if (event.key === "ArrowDown" || event.key === "ArrowUp") {
        event.preventDefault();
        const next = activeRef.current + (event.key === "ArrowDown" ? 1 : -1);
        if (next >= 0 && next < feed.length) cardsRef.current[next]?.scrollIntoView({ block: "start", behavior: "smooth" });
      }
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [mobile, view, sheet, feed.length]);

  function go(index: number) {
    if (index < 0 || index >= feed.length) return;
    cardsRef.current[index]?.scrollIntoView({ block: "start", behavior: "smooth" });
  }

  function togglePlay() {
    const video = videoRef.current;
    const id = feed[activeRef.current]?.id;
    if (!video || !id) return;
    if (video.paused) {
      setControlsStartedId(id);
      setPlayIntentId(id);
      // On a source that is still attaching, retain the explicit play intent.
      if (video.currentSrc || video.readyState > 0) {
        void video.play().catch(error => {
          if (error?.name === "NotAllowedError") setPlayIntentId(previous => previous === id ? null : previous);
        });
      }
    } else {
      setPlayIntentId(null);
      video.pause();
    }
  }

  function toggleMute() {
    const video = videoRef.current;
    if (video) video.muted = !muted; // user gesture is important for mobile audio
    setMuted(!muted);
  }

  function seek(value: number) {
    const video = videoRef.current;
    if (video && Number.isFinite(video.duration)) {
      video.currentTime = Math.max(0, Math.min(value, video.duration));
      setTime(video.currentTime);
    }
  }

  function openFeed(index?: number) {
    if (view === "feed") return;
    swipeHintShown.current = false;
    setSwipeHint(false);

    let next = 0;
    let ordered = catalogue;
    if (typeof index === "number") {
      // Opening a specific card always preserves the selected video.
      next = Math.max(0, Math.min(index, catalogue.length - 1));
    } else if (mode !== "new" && catalogue.length > 1) {
      // Rotate the start on each explicit feed entry. No reordering while watching.
      const previous = catalogue.findIndex(item => item.id === lastFeedStart.current);
      const start = previous < 0 ? Math.floor(Math.random() * catalogue.length) : (previous + 1) % catalogue.length;
      ordered = [...catalogue.slice(start), ...catalogue.slice(0, start)];
    }
    lastFeedStart.current = ordered[next]?.id ?? null;
    setFeedOrder({key: filterKey, ids: ordered.map(item => item.id)});
    activeRef.current = next;
    setActive(next);
    // Playback requires an explicit play action for the selected item.
    setPlayIntentId(null);
    setView("feed");
    searchRef.current?.blur();
  }

  async function expand(item: Title) {
    const video = videoRef.current as (HTMLVideoElement & { webkitEnterFullscreen?: () => void }) | null;
    try {
      if (video && typeof video.requestFullscreen === "function") { await video.requestFullscreen(); return; }
      if (video && typeof video.webkitEnterFullscreen === "function") { video.webkitEnterFullscreen(); return; }
    } catch { /* Native fullscreen is unavailable; open the full player. */ }
    navigate(`/izle/${encodeURIComponent(publicId(item))}`);
  }

  function resetHome() {
    setSheet(false);
    setCategory(ALL);
    setMode("all");
    setSearchDraft("");
    setSearchQuery("");
    searchRef.current?.blur();
    go(0);
  }

  if (!mobile) return null;
  return (
    <section aria-label={view === "grid" ? "Video kataloğu" : "Dikey video akışı"} className="relative isolate flex h-[100dvh] flex-col overflow-hidden bg-[#0a080f] text-white md:hidden">
      {view === "grid" ? (
        <div className="order-2 min-h-0 flex-1 overflow-y-auto overscroll-y-contain px-3 pb-[calc(3.75rem+env(safe-area-inset-bottom))] scrollbar-hide">
          <nav aria-label="Hızlı filtreler" className="sticky top-0 z-10 -mx-3 flex items-center gap-1.5 overflow-x-auto bg-[#0a080f] px-3 py-2 scrollbar-hide">
            <button type="button" onClick={()=>openFeed()} aria-label="Akışa geç" className="flex h-9 shrink-0 items-center gap-1.5 rounded-full border border-[#a387dc]/30 bg-[#211a30] px-3 text-xs font-semibold text-[#c2adee]"><Play className="h-4 w-4" />Akış</button>
            {visibleModes.map(({id,label}) => <button key={id} type="button" aria-pressed={mode===id&&category===ALL} onClick={()=>{setMode(id);setCategory(ALL);setSearchDraft("");setSearchQuery("");searchRef.current?.blur();}} className={`h-9 shrink-0 rounded-full border px-3 text-xs font-semibold ${mode===id&&category===ALL?"border-[#a387dc] bg-[#a387dc] text-[#0a080f]":"border-white/10 bg-white/5 text-white/80"}`}>{label}</button>)}
            {category!==ALL && <span className="shrink-0 rounded-full border border-[#a387dc]/30 bg-[#a387dc]/10 px-3 py-2 text-xs text-[#c2adee]">{tagLabelFromSlug(category)}</span>}
          </nav>
          <div className="grid grid-cols-2 gap-x-2.5 gap-y-4">
            {feed.slice(0, gridLimit).map((item) => isCatalogueDiscoverable(item) ? (
              <article key={item.id} className="min-w-0">
                <button type="button" onClick={()=>navigate(`/izle/${encodeURIComponent(publicId(item))}`)} className="relative block aspect-square w-full overflow-hidden rounded-xl border border-white/10 bg-black text-left" aria-label={displayVideoTitle(item)}>
                  <VideoArtwork item={item} />
                  <span className="absolute bottom-2 right-2 grid h-8 w-8 place-items-center rounded-full bg-black/65 text-white"><Play className="h-4 w-4 fill-current" /></span>
                </button>
                <button type="button" onClick={()=>navigate(`/izle/${encodeURIComponent(publicId(item))}`)} className="mt-1.5 block min-w-0 text-left text-[13px] font-semibold leading-[1.15rem] text-white"><span className="line-clamp-2">{displayVideoTitle(item)}</span></button>
                <div className="mt-1 flex items-center gap-2 text-[10px] text-white/50 flex-wrap"><span>{item.rating || "18+"}</span>{displayVideoDuration(item.duration)&&<span>{displayVideoDuration(item.duration)}</span>}<AddedDate item={item}/></div>
              </article>
            ) : null)}
          </div>
          {!feed.length && <p className="py-16 text-center text-sm text-white/55">Bu seçimde video bulunmuyor.</p>}
          {feed.length > gridLimit ? <button type="button" onClick={() => setGridLimit(value => value + GRID_PAGE_SIZE)} className="mx-auto mt-5 block rounded-xl border border-white/15 px-4 py-3 text-sm font-semibold">Daha fazla video</button> : canLoadMore && onLoadMore && <button type="button" onClick={onLoadMore} disabled={loadingMore} className="mx-auto mt-5 block rounded-xl border border-white/15 px-4 py-3 text-sm font-semibold disabled:opacity-50">{loadingMore?"Yükleniyor...":"Daha fazla video"}</button>}
          <CatalogLinks items={items}/>
        </div>
      ) : <div ref={scrollRef} className="h-full snap-y snap-mandatory overflow-y-auto overscroll-y-contain scrollbar-hide">
        {!feed.length ? (
          <div className="grid h-full place-items-center px-8 pb-24 pt-24 text-center">
            <div>
              <Play className="mx-auto mb-5 h-9 w-9 text-white/55" />
              <h2 className="text-xl font-semibold">{category !== ALL || mode !== "all" || Boolean(searchQuery) ? "Bu seçimde video bulunmuyor" : "Henüz yayın yok"}</h2>
              {canLoadMore && onLoadMore && <button type="button" onClick={onLoadMore} disabled={loadingMore} className="mt-5 rounded-xl border border-white/15 px-5 py-3 text-sm font-semibold">{loadingMore ? "Yükleniyor..." : "Daha fazla video"}</button>}
              {(category !== ALL || mode !== "all" || Boolean(searchQuery)) && <button type="button" onClick={resetHome} className="mt-5 rounded-xl bg-[#a387dc] px-5 py-3 text-sm font-semibold text-[#0a080f]">Tüm videolar</button>}
            </div>
          </div>
        ) : feed.map((item, index) => {
          const selected = index === active;
          const src = getDirectPlaybackSource(item);
          const isEmbed = Boolean(getEmbedPlaybackSource(item));
          const cover = item.backdrop || item.poster || "/placeholder.svg";
          const unavailable = errors[item.id];
          return (
            <article key={item.id} ref={element => { cardsRef.current[index] = element; }} data-index={index}
              aria-label={displayVideoTitle(item)}
              className="relative h-[100dvh] snap-start snap-always overflow-hidden bg-[#08070b]">
              {isEmbed ? (
                <div className="absolute inset-0 flex items-center justify-center px-3 pb-24 pt-24">
                  <div className="relative aspect-video w-full overflow-hidden rounded-xl bg-black">
                    <VideoArtwork item={item} eager={selected} />
                    <button type="button" onClick={() => navigate(`/izle/${encodeURIComponent(publicId(item))}`)} aria-label="Videoyu oynat" className="absolute inset-0 z-10 grid place-items-center bg-black/20">
                      <span className="grid h-12 w-12 place-items-center rounded-full bg-black/60"><Play className="h-5 w-5 fill-white" /></span>
                    </button>
                  </div>
                </div>
              ) : !isEmbed && !unavailable && Math.abs(index - active) <= 1 ? (
                <StreamVideo src={src} poster={cover} selected={selected} active={selected && !sheet && !searchFocused && visible} muted={muted}
                  paused={playIntentId !== item.id}
                  onPlayBlocked={() => setPlayIntentId(previous => previous === item.id ? null : previous)}
                  onError={() => { setPlayIntentId(previous => previous === item.id ? null : previous); setErrors(previous => ({ ...previous, [item.id]: true })); }}
                  className="absolute inset-0 h-full w-full object-contain" />
              ) : !unavailable ? (
                <img src={cover} alt="" loading="lazy" decoding="async" className="absolute inset-0 h-full w-full object-contain" />
              ) : (
                <div className="absolute inset-0 grid place-items-center px-10 text-center text-sm text-white/65">
                  <div><p>Video şu anda oynatılamıyor.</p><button type="button" onClick={() => setErrors(previous => ({ ...previous, [item.id]: false }))} className="relative z-30 mt-4 rounded-lg bg-white/10 px-4 py-2">Tekrar dene</button></div>
                </div>
              )}
              {!isEmbed && !unavailable && (
                <button type="button" aria-label={playing && selected ? (controlsVisible ? "Duraklat" : "Oynatma kontrollerini göster") : "Oynat"}
                  className="absolute inset-0 z-10 touch-pan-y" onClick={() => { if (!selected) return; if (playing && !controlsVisible) revealControls(); else { revealControls(); togglePlay(); } }} />
              )}
              <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(180deg,rgba(0,0,0,.38),transparent_20%,transparent_68%,rgba(0,0,0,.28)_100%)]" />
              {selected && !isEmbed && !unavailable && !playing && (
                <div className="pointer-events-none absolute left-1/2 top-1/2 z-20 grid h-12 w-12 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-black/45">
                  <Play className="h-5 w-5 fill-white" />
                </div>
              )}
              <div className="absolute inset-x-0 bottom-[calc(3.25rem+env(safe-area-inset-bottom))] z-20 bg-gradient-to-t from-black/90 via-black/60 to-transparent px-3.5 pb-1 pt-7">
                {index === feed.length - 1 && canLoadMore && onLoadMore && <div className="mb-2 flex justify-center"><button type="button" onClick={onLoadMore} disabled={loadingMore} className="rounded-lg border border-white/15 bg-black/55 px-4 py-2 text-xs font-semibold disabled:opacity-50">{loadingMore ? "Yükleniyor..." : "Daha fazla video"}</button></div>}
                <div className="flex items-center justify-between gap-3">
                  <div className="pointer-events-none min-w-0 flex-1">
                  <h2 className="line-clamp-2 text-base font-semibold leading-snug tracking-tight">{displayVideoTitle(item)}</h2>
                  <div className="mt-1 flex items-center gap-2.5 text-[11px] text-white/65">
                    <span>{item.rating || "18+"}</span>
                    <AddedDate item={item}/>
                  </div>
                  </div>
                  <ReportVideoLink videoId={publicId(item)} compact className="h-11 w-11 rounded-xl border border-white/10 bg-[#211a30]/70 text-[#c2adee]" />
                </div>
                {!isEmbed && !unavailable ? (selected && controlsStartedId === item.id && (
                  <div onPointerDown={revealControls} onFocusCapture={revealControls}>
                    <input type="range" min={0} max={selected ? duration || 1 : 1} step={0.1}
                      value={selected && duration ? Math.min(time, duration) : 0} disabled={!selected || !duration}
                      onChange={event => {revealControls();seek(Number(event.currentTarget.value));}} aria-label="Video konumu"
                      className="reels-seek block h-8 w-full cursor-pointer" style={{"--seek-progress": `${selected && duration > 0 ? Math.max(0, Math.min(100, time / duration * 100)) : 0}%`} as CSSProperties} />
                    <div className={`flex items-center gap-1 transition-opacity duration-200 focus-within:opacity-100 focus-within:pointer-events-auto ${!selected || !playing || controlsVisible ? "opacity-100" : "pointer-events-none opacity-0"}`}>
                      <button type="button" disabled={!selected} onClick={()=>{revealControls();togglePlay();}} aria-label={selected && playing ? "Duraklat" : "Oynat"} className="grid h-11 w-11 shrink-0 place-items-center rounded-xl hover:bg-white/5 active:bg-white/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#a387dc]">
                        {selected && playing ? <Pause className="h-[18px] w-[18px]" /> : <Play className="h-[18px] w-[18px]" />}
                      </button>
                      <span className="min-w-0 flex-1 text-xs font-medium tabular-nums text-white/75">{selected ? formatTime(time) : "0:00"}{selected && duration > 0 ? " / " + formatTime(duration) : ""}</span>
                      <button type="button" onClick={()=>{revealControls();toggleMute();}} aria-label={muted ? "Sesi aç" : "Sesi kapat"} className="grid h-11 w-11 shrink-0 place-items-center rounded-xl hover:bg-white/5 active:bg-white/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#a387dc]">
                        {muted ? <VolumeX className="h-[18px] w-[18px]" /> : <Volume2 className="h-[18px] w-[18px]" />}
                      </button>
                      <button type="button" disabled={!selected} onClick={() => setPlaybackRate(rate => { const rates = [0.75,1,1.25,1.5,2]; return rates[(rates.indexOf(rate)+1)%rates.length]; })} aria-label={`Oynatma hızı ${playbackRate} kat; değiştirmek için dokunun`} className="grid h-11 min-w-11 shrink-0 place-items-center rounded-xl px-1 text-xs font-semibold tabular-nums active:bg-white/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#a387dc]">{playbackRate}×</button>
                      <button type="button" disabled={!selected} onClick={()=>void expand(item)} aria-label="Tam ekran" className="grid h-11 w-11 shrink-0 place-items-center rounded-xl hover:bg-white/5 active:bg-white/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#a387dc]"><Maximize className="h-[18px] w-[18px]" /></button>
                    </div>
                  </div>
                )) : (
                  <div className="flex justify-end gap-1">
                    {isEmbed && <button type="button" onClick={()=>void expand(item)} aria-label="Tam ekran" className="grid h-9 w-9 place-items-center rounded-lg bg-black/45"><Maximize className="h-4 w-4" /></button>}
                    <button type="button" onClick={() => go(index - 1)} disabled={index === 0} aria-label="Önceki video" className="grid h-9 w-9 place-items-center rounded-lg bg-black/45 disabled:opacity-25"><ChevronUp className="h-4 w-4" /></button>
                    <button type="button" onClick={() => go(index + 1)} disabled={index === feed.length - 1} aria-label="Sonraki video" className="grid h-9 w-9 place-items-center rounded-lg bg-black/45 disabled:opacity-25"><ChevronDown className="h-4 w-4" /></button>
                  </div>
                )}
              </div>
            </article>
          );
        })}
      </div>}
      <header className={`z-30 px-3 pt-[calc(0.65rem+env(safe-area-inset-top))] ${view==="grid"?"order-1 shrink-0 border-b border-white/10 bg-[#0a080f] pb-3":"absolute inset-x-0 top-0 bg-gradient-to-b from-black/95 via-black/80 to-black/20 pb-4"}`}>
        <div className="flex items-center gap-2">
          <button type="button" onClick={()=>{setView("grid");resetHome();}} aria-label="Ana sayfa" className="grid h-11 w-11 shrink-0 place-items-center rounded-xl border border-white/15 bg-[#171320]/95 text-[#c2adee]"><House className="h-[20px] w-[20px]"/></button>
          <form role="search" onSubmit={event=>{event.preventDefault();setSearchQuery(searchDraft.trim());setCategory(ALL);setMode("all");searchRef.current?.blur();}} className="flex h-11 min-w-0 flex-1 items-center gap-1.5 rounded-xl border border-white/15 bg-[#171320]/95 pl-2.5 pr-1 focus-within:border-[#a387dc]/70 focus-within:ring-2 focus-within:ring-[#a387dc]/15">
            <Search aria-hidden="true" className="h-[18px] w-[18px] shrink-0 text-[#a387dc]"/>
            <input ref={searchRef} type="search" inputMode="search" aria-label="Video veya kategori ara" value={searchDraft} onChange={event=>setSearchDraft(event.target.value)} onFocus={()=>setSearchFocused(true)} onBlur={()=>setSearchFocused(false)} placeholder="Video ara" className="min-w-0 flex-1 bg-transparent text-[16px] text-white outline-none placeholder:text-white/45 [&::-webkit-search-cancel-button]:hidden"/>
            {searchDraft&&<button type="button" aria-label="Aramayı temizle" onClick={()=>{setSearchDraft("");setSearchQuery("");searchRef.current?.blur();}} className="grid h-8 w-8 shrink-0 place-items-center text-white/70"><X className="h-4 w-4"/></button>}
            <button type="submit" className="h-9 shrink-0 rounded-lg bg-primary px-2.5 text-xs font-semibold text-white">Ara</button>
          </form>

          {<button type="button" aria-label="Filtreler" aria-expanded={sheet} aria-haspopup="dialog" onClick={()=>{searchRef.current?.blur();setSheet(true);}} className={`relative grid h-11 w-11 shrink-0 place-items-center rounded-xl border transition ${filterActive?"border-[#a387dc]/60 bg-[#a387dc]/15 text-[#c2adee]":"border-[#a387dc]/30 bg-[#211a30] text-[#c2adee]"}`}><SlidersHorizontal className="h-[18px] w-[18px]"/>{filterActive&&<span className="absolute right-2 top-2 h-1.5 w-1.5 rounded-full bg-[#a387dc]"/>}</button>}
        </div>
        {searchQuery&&<div className="mt-2 flex items-center justify-between gap-2 rounded-lg bg-black/50 px-2.5 py-1.5 text-xs text-white/85"><span className="truncate">{feed.length} sonuç · {searchQuery}</span><button type="button" onClick={()=>{setSearchDraft("");setSearchQuery("");}} className="shrink-0 text-[#d0bef5]">Temizle</button></div>}
      </header>
      {view==="feed" && swipeHint && hasNextVideo && !sheet && (
        <div role="status" className="pointer-events-none absolute inset-x-0 bottom-[calc(12.5rem+env(safe-area-inset-bottom))] z-[25] flex justify-center px-4">
          <div className="flex items-center gap-2 rounded-full border border-white/20 bg-black/75 px-4 py-2.5 text-xs font-semibold text-white shadow-lg backdrop-blur-md motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-bottom-2 motion-safe:duration-150">
            <ChevronUp aria-hidden="true" className="h-4 w-4" />
            Sonraki video için yukarı kaydır
          </div>
        </div>
      )}
      <nav aria-label="Mobil menü" className="absolute inset-x-0 bottom-0 z-30 flex h-[calc(3.25rem+env(safe-area-inset-bottom))] items-start justify-center border-t border-white/10 bg-[#0a080f]/95 px-4 pt-1 backdrop-blur-lg">
        <button type="button" aria-pressed={view==="grid"} onClick={()=>{setView("grid");resetHome();}} className={`flex h-10 w-1/2 max-w-40 items-center justify-center gap-2 rounded-lg text-xs font-semibold ${view==="grid"?"text-[#bba5e9]":"text-white/60"}`}><Grid2X2 className="h-[18px] w-[18px]" />Videolar</button>
        <button type="button" aria-pressed={view==="feed"} onClick={()=>openFeed()} className={`flex h-10 w-1/2 max-w-40 items-center justify-center gap-2 rounded-lg text-xs font-semibold ${view==="feed"?"text-[#bba5e9]":"text-white/60"}`}><Play className="h-[18px] w-[18px]" />Akış</button>
      </nav>
      {sheet && (
        <div className="absolute inset-0 z-40 bg-black/65 backdrop-blur-sm" onClick={() => setSheet(false)}>
          <section role="dialog" aria-modal="true" aria-label="Filtreler" onClick={event => event.stopPropagation()} className="absolute inset-x-0 bottom-0 max-h-[78dvh] overflow-y-auto rounded-t-[24px] border-t border-white/15 bg-[#1a1525] px-5 pb-[calc(1rem+env(safe-area-inset-bottom))] pt-5">
            <div className="mb-5 flex items-center justify-between"><h2 className="text-lg font-bold">Filtreler</h2><button type="button" aria-label="Kapat" onClick={() => setSheet(false)} className="grid h-10 w-10 place-items-center rounded-full bg-white/10"><X className="h-5 w-5" /></button></div>
            <div className="mb-5 flex flex-wrap gap-2">
              {visibleModes.map(({id,label})=><button key={id} type="button" aria-pressed={mode===id&&category===ALL} onClick={()=>{setMode(id);setCategory(ALL);setSearchDraft("");setSearchQuery("");setSheet(false);}} className={`min-h-10 rounded-full border px-4 text-xs font-semibold transition ${mode===id&&category===ALL?"border-[#a387dc] bg-[#a387dc]/15 text-[#c8b4ef]":"border-white/10 bg-white/5 text-white/80"}`}>{label}</button>)}
            </div>
            {groups.length>0&&<h3 className="mb-2 text-xs font-semibold text-white/50">Etiketler</h3>}
            <div className="grid grid-cols-2 gap-2">
              {groups.map(([group,count]) => <button type="button" key={group} aria-pressed={group === category && mode === "all"} onClick={() => { setMode("all");setCategory(group); setSheet(false); }} className={`flex min-h-12 items-center gap-2 rounded-xl border px-3 py-3 text-left text-sm font-medium ${group === category && mode === "all" ? "border-[#a387dc]/50 bg-[#a387dc]/15 text-[#c2adee]" : "border-white/10 bg-white/5 text-white/80"}`}><span className="h-1.5 w-1.5 shrink-0 rounded-full bg-[#a387dc]" />{tagLabelFromSlug(group)} ({count})</button>)}
            </div>
          </section>
        </div>
      )}
    </section>
  );
}
