import { useEffect, useMemo, useRef, useState } from "react";
import { ChevronDown, ChevronUp, Compass, House, Pause, Play, Search, Volume2, VolumeX, X } from "lucide-react";
import { useNavigate } from "react-router-dom";
import type { Title } from "@/data/content";
import { getDirectPlaybackSource, getEmbedPlaybackSource, hasPlayableSource } from "@/lib/playbackSource";
import { displayVideoTitle, displayVideoGenre } from "@/lib/videoLocale";
import { StreamVideo } from "./StreamVideo";

const MOBILE_QUERY = "(max-width: 767px)";
const ALL = "Tümü";
const accent = "#ff496c";
const isMobileViewport = () => typeof window !== "undefined" && window.matchMedia(MOBILE_QUERY).matches;
const formatTime = (value: number) => {
  const seconds = Math.max(0, Math.floor(Number.isFinite(value) ? value : 0));
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
};

export function ReelsFeed({ items, onLoadMore, loadingMore, canLoadMore = false }: { items: Title[]; onLoadMore?: () => void; loadingMore?: boolean; canLoadMore?: boolean }) {
  const navigate = useNavigate();
  const [mobile, setMobile] = useState(isMobileViewport);
  const [category, setCategory] = useState(ALL);
  const [featured, setFeatured] = useState(false);
  const [active, setActive] = useState(0);
  const [muted, setMuted] = useState(true);
  const [paused, setPaused] = useState(false);
  const [sheet, setSheet] = useState(false);
  const [visible, setVisible] = useState(() => typeof document === "undefined" || !document.hidden);
  const [errors, setErrors] = useState<Record<string, boolean>>({});
  const [playing, setPlaying] = useState(false);
  const [time, setTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const scrollRef = useRef<HTMLDivElement>(null);
  const cardsRef = useRef<(HTMLElement | null)[]>([]);
  const activeRef = useRef(0);
  const videoRef = useRef<HTMLVideoElement | null>(null);

  const playable = useMemo(() => items.filter(hasPlayableSource), [items]);
  const groups = useMemo(() => [ALL, ...new Set(playable.flatMap(item => item.genres).filter(Boolean))], [playable]);
  const feed = useMemo(() => playable.filter(item =>
    (category === ALL || item.genres.includes(category)) && (!featured || item.featured)
  ), [playable, category, featured]);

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
    setPaused(false);
    scrollRef.current?.scrollTo({ top: 0, behavior: "auto" });
  }, [category, featured]);

  useEffect(() => {
    if (!mobile) return;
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
        setPaused(false);
      }
    }, { root, threshold: [0.65, 0.9] });
    cardsRef.current.slice(0, feed.length).forEach(card => card && observer.observe(card));
    return () => observer.disconnect();
  }, [mobile, feed]);

  useEffect(() => {
    if (active >= feed.length && active !== 0) {
      activeRef.current = 0;
      setActive(0);
      setPaused(false);
      scrollRef.current?.scrollTo({ top: 0, behavior: "auto" });
    }
  }, [active, feed.length]);

  const currentId = feed[active]?.id;
  const currentError = currentId ? errors[currentId] : false;
  useEffect(() => {
    setTime(0); setDuration(0); setPlaying(false);
    const video = mobile ? cardsRef.current[active]?.querySelector("video") : null;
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
  }, [active, currentId, currentError, mobile]);

  function go(index: number) {
    if (index < 0 || index >= feed.length) return;
    cardsRef.current[index]?.scrollIntoView({ block: "start", behavior: "smooth" });
  }

  function togglePlay() {
    const video = videoRef.current;
    if (!video) return;
    if (video.paused) {
      setPaused(false);
      void video.play().catch(() => setPaused(true));
    } else {
      setPaused(true);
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

  function resetHome() {
    setSheet(false);
    setCategory(ALL);
    setFeatured(false);
    go(0);
  }

  if (!mobile) return null;
  return (
    <section aria-label="Dikey video akışı" className="relative isolate h-[100dvh] overflow-hidden bg-[#101014] text-white md:hidden">
      <div ref={scrollRef} className="h-full snap-y snap-mandatory overflow-y-auto overscroll-y-contain scrollbar-hide">
        {!feed.length ? (
          <div className="grid h-full place-items-center px-8 pb-24 pt-24 text-center">
            <div>
              <Play className="mx-auto mb-5 h-9 w-9 text-white/55" />
              <h2 className="text-xl font-semibold">{category !== ALL || featured ? "Bu seçimde video bulunmuyor" : "Henüz yayın yok"}</h2>
              {canLoadMore && onLoadMore && <button type="button" onClick={onLoadMore} disabled={loadingMore} className="mt-5 rounded-xl border border-white/15 px-5 py-3 text-sm font-semibold">{loadingMore ? "Yükleniyor..." : "Daha fazla video"}</button>}
              {(category !== ALL || featured) && <button type="button" onClick={resetHome} className="mt-5 rounded-xl bg-[#ff496c] px-5 py-3 text-sm font-semibold">Tüm videolar</button>}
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
              className="relative h-[100dvh] snap-start snap-always overflow-hidden bg-[#08080b]">
              {isEmbed ? (
                <div className="absolute inset-0 flex items-center justify-center px-3 pb-24 pt-24">
                  <div className="relative aspect-video w-full overflow-hidden rounded-xl bg-black">
                    <img src={cover} alt="" loading={selected ? "eager" : "lazy"} decoding="async" className="h-full w-full object-cover" />
                    <button type="button" onClick={() => navigate(`/izle/${encodeURIComponent(item.id)}`)} aria-label="Videoyu oynat" className="absolute inset-0 z-10 grid place-items-center bg-black/20">
                      <span className="grid h-12 w-12 place-items-center rounded-full bg-black/60"><Play className="h-5 w-5 fill-white" /></span>
                    </button>
                  </div>
                </div>
              ) : !isEmbed && !unavailable && Math.abs(index - active) <= 1 ? (
                <StreamVideo src={src} poster={cover} active={selected && !sheet && visible} muted={muted}
                  paused={paused} onError={() => setErrors(previous => ({ ...previous, [item.id]: true }))}
                  className="absolute inset-0 h-full w-full object-contain" />
              ) : !unavailable ? (
                <img src={cover} alt="" loading="lazy" decoding="async" className="absolute inset-0 h-full w-full object-contain" />
              ) : (
                <div className="absolute inset-0 grid place-items-center px-10 text-center text-sm text-white/65">
                  <div><p>Video şu anda oynatılamıyor.</p><button type="button" onClick={() => setErrors(previous => ({ ...previous, [item.id]: false }))} className="relative z-30 mt-4 rounded-lg bg-white/10 px-4 py-2">Tekrar dene</button></div>
                </div>
              )}
              {!isEmbed && !unavailable && (
                <button type="button" aria-label={playing && selected ? "Duraklat" : "Oynat"}
                  className="absolute inset-0 z-10 touch-pan-y" onClick={() => selected && togglePlay()} />
              )}
              <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(180deg,rgba(0,0,0,.38),transparent_20%,transparent_65%,rgba(0,0,0,.64)_100%)]" />
              {selected && !isEmbed && !unavailable && !playing && (
                <div className="pointer-events-none absolute left-1/2 top-1/2 z-20 grid h-12 w-12 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-black/45">
                  <Play className="h-5 w-5 fill-white" />
                </div>
              )}
              <div className="absolute inset-x-0 bottom-[calc(4rem+env(safe-area-inset-bottom))] z-20 px-4 pb-2 pt-3">
                {index === feed.length - 1 && canLoadMore && onLoadMore && <div className="mb-2 flex justify-center"><button type="button" onClick={onLoadMore} disabled={loadingMore} className="rounded-lg border border-white/15 bg-black/55 px-4 py-2 text-xs font-semibold disabled:opacity-50">{loadingMore ? "Yükleniyor..." : "Daha fazla video"}</button></div>}
                <div className="pointer-events-none mb-2">
                  <div className="mb-1 text-[10px] font-semibold text-white/75">{item.genres[0] ? displayVideoGenre(item.genres[0]) : "Video"}</div>
                  <h2 className="line-clamp-2 text-[15px] font-semibold leading-snug tracking-tight">{displayVideoTitle(item)}</h2>
                </div>
                {!isEmbed && !unavailable ? (
                  <div className="flex items-center gap-2">
                    <button type="button" disabled={!selected} onClick={togglePlay} aria-label={selected && playing ? "Duraklat" : "Oynat"} className="grid h-10 w-9 shrink-0 place-items-center rounded-lg active:bg-white/10">
                      {selected && playing ? <Pause className="h-[17px] w-[17px]" /> : <Play className="h-[17px] w-[17px]" />}
                    </button>
                    <input type="range" min={0} max={selected ? duration || 1 : 1} step={0.1}
                      value={selected && duration ? Math.min(time, duration) : 0} disabled={!selected || !duration}
                      onChange={event => seek(Number(event.currentTarget.value))} aria-label="Video konumu"
                      className="h-6 min-w-0 flex-1 cursor-pointer" style={{ accentColor: accent }} />
                    <span className="shrink-0 text-[10px] tabular-nums text-white/80">{selected ? formatTime(time) : "0:00"}{selected && duration > 0 ? " / " + formatTime(duration) : ""}</span>
                    <button type="button" onClick={toggleMute} aria-label={muted ? "Sesi aç" : "Sesi kapat"} className="grid h-10 w-9 shrink-0 place-items-center rounded-lg active:bg-white/10">
                      {muted ? <VolumeX className="h-[18px] w-[18px]" /> : <Volume2 className="h-[18px] w-[18px]" />}
                    </button>
                  </div>
                ) : (
                  <div className="flex justify-end gap-1">
                    <button type="button" onClick={() => go(index - 1)} disabled={index === 0} aria-label="Önceki video" className="grid h-9 w-9 place-items-center rounded-lg bg-black/45 disabled:opacity-25"><ChevronUp className="h-4 w-4" /></button>
                    <button type="button" onClick={() => go(index + 1)} disabled={index === feed.length - 1} aria-label="Sonraki video" className="grid h-9 w-9 place-items-center rounded-lg bg-black/45 disabled:opacity-25"><ChevronDown className="h-4 w-4" /></button>
                  </div>
                )}
              </div>
            </article>
          );
        })}
      </div>
      <header className="pointer-events-none absolute inset-x-0 top-0 z-30 flex items-center justify-between gap-2 bg-gradient-to-b from-black/60 to-transparent px-3 pb-3 pt-[calc(0.75rem+env(safe-area-inset-top))]">
        <button type="button" onClick={resetHome} aria-label="Ana sayfa" className="pointer-events-auto grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-[#ff496c] text-[#101014]">
          <Play className="h-[18px] w-[18px] fill-current" />
        </button>
        <div className="pointer-events-auto flex min-w-0 rounded-xl bg-black/35 p-1 backdrop-blur-lg">
          <button type="button" onClick={() => setFeatured(false)} aria-pressed={!featured} className={`rounded-lg px-3 py-2 text-xs font-semibold whitespace-nowrap ${!featured ? "bg-white/20" : "text-white/75"}`}>Sana özel</button>
          <button type="button" onClick={() => setFeatured(true)} aria-pressed={featured} className={`rounded-lg px-3 py-2 text-xs font-semibold whitespace-nowrap ${featured ? "bg-white/20" : "text-white/75"}`}>Öne çıkanlar</button>
        </div>
        <button type="button" onClick={() => navigate("/ara")} aria-label="Ara" className="pointer-events-auto grid h-9 w-9 shrink-0 place-items-center rounded-full bg-black/30"><Search className="h-[18px] w-[18px]" /></button>
      </header>
      <nav aria-label="Mobil menü" className="absolute inset-x-0 bottom-0 z-30 flex h-[calc(4rem+env(safe-area-inset-bottom))] items-start justify-around border-t border-white/10 bg-[#101014]/95 px-2 pt-2 backdrop-blur-lg">
        <button onClick={resetHome} className="grid min-w-16 justify-items-center gap-1 px-2 py-1 text-[10px] font-medium text-[#ff6e87]"><House className="h-[21px] w-[21px]" />Akış</button>
        <button onClick={() => setSheet(true)} className="grid min-w-16 justify-items-center gap-1 px-2 py-1 text-[10px] font-medium text-white/65"><Compass className="h-[21px] w-[21px]" />Keşfet</button>
        <button onClick={() => navigate("/ara")} className="grid min-w-16 justify-items-center gap-1 px-2 py-1 text-[10px] font-medium text-white/65"><Search className="h-[21px] w-[21px]" />Ara</button>
      </nav>
      {sheet && (
        <div className="absolute inset-0 z-40 bg-black/65 backdrop-blur-sm" onClick={() => setSheet(false)}>
          <section role="dialog" aria-modal="true" aria-label="Kategoriler" onClick={event => event.stopPropagation()} className="absolute inset-x-0 bottom-0 max-h-[78dvh] overflow-y-auto rounded-t-[24px] border-t border-white/15 bg-[#19191e] px-5 pb-[calc(1rem+env(safe-area-inset-bottom))] pt-5">
            <div className="mb-5 flex items-center justify-between"><h2 className="text-lg font-bold">Kategoriler</h2><button type="button" aria-label="Kapat" onClick={() => setSheet(false)} className="grid h-10 w-10 place-items-center rounded-full bg-white/10"><X className="h-5 w-5" /></button></div>
            <div className="grid grid-cols-2 gap-2">
              {groups.map(group => <button type="button" key={group} aria-pressed={group === category} onClick={() => { setCategory(group); setSheet(false); }} className={`flex min-h-12 items-center gap-2 rounded-xl border px-3 py-3 text-left text-sm font-medium ${group === category ? "border-[#ff496c]/50 bg-[#ff496c]/15 text-[#ff889f]" : "border-white/10 bg-white/5 text-white/80"}`}><span className="h-1.5 w-1.5 shrink-0 rounded-full bg-[#ff496c]" />{displayVideoGenre(group)}</button>)}
            </div>
          </section>
        </div>
      )}
    </section>
  );
}
