import { Comments } from "@/components/streamtr/Comments";
import { internalId, publicId, videoPath } from "@/lib/videoUrl";
import { useEffect, useMemo, useRef, useState, type ReactNode, type CSSProperties } from "react";
import { Link, useParams } from "react-router-dom";
import {
  Maximize, Minimize, Pause, Play, SkipBack, SkipForward,
  Volume2, VolumeX,
} from "lucide-react";
import { useApp } from "@/contexts/AppContext";
import { useAllTitles, useTitle } from "@/hooks/useContent";
import { normalizePlayableSource, type Title } from "@/data/content";
import { AddedDate } from "@/components/streamtr/AddedDate";
import { isCatalogueDiscoverable } from "@/lib/catalogueMetadata";
import { getDirectPlaybackSource, getEmbedPlaybackSource } from "@/lib/playbackSource";
import { usePlaybackSession } from "@/hooks/usePlaybackSession";
import { PlaybackFeedback } from "@/components/streamtr/PlaybackFeedback";
import { ReportVideoLink } from "@/components/streamtr/ReportVideoLink";

const playbackRates = [0.75, 1, 1.25, 1.5, 2];

function fmt(s: number) {
  if (!isFinite(s)) return "0:00";
  const hour = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = Math.floor(s % 60);
  if (hour > 0) return `${hour}:${m.toString().padStart(2, "0")}:${sec.toString().padStart(2, "0")}`;
  return `${m}:${sec.toString().padStart(2, "0")}`;
}

function getNormalizedSource(value: string | undefined | null) {
  return normalizePlayableSource(value) || value?.trim() || "";
}

function PlayerIconButton({
  children,
  label,
  onClick,
  active,
  className = "",
}: {
  children: ReactNode;
  label: string;
  onClick?: () => void;
  active?: boolean;
  className?: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`grid h-11 w-11 shrink-0 place-items-center rounded-xl text-white/90 transition hover:bg-white/[0.10] active:bg-white/[0.14] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#a387dc] ${
        active ? "border-primary/50 text-primary" : ""
      } ${className}`}
      aria-label={label}
      title={label}
    >
      {children}
    </button>
  );
}

function GenrePills({ genres }: { genres: string[] }) {
  return (
    <div className="flex flex-wrap gap-2">
      {genres.slice(0, 4).map((genre) => (
        <span key={genre} className="rounded-md border border-white/10 bg-white/[0.08] px-2.5 py-1 text-xs font-semibold text-white/78 backdrop-blur">
          {genre}
        </span>
      ))}
    </div>
  );
}

function ReviewedVideoList({ items }: { items: Title[] }) {
  return (
    <section aria-labelledby="other-videos-heading" className="mt-7 border-t border-white/10 pt-5">
      <div className="flex items-center justify-between gap-3">
        <h2 id="other-videos-heading" className="text-lg font-semibold tracking-tight sm:text-xl">Diğer videolar</h2>
        {items.length > 0 && <span className="text-xs tabular-nums text-muted-foreground">{items.length} kayıt</span>}
      </div>
      {items.length ? <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 sm:gap-4">
        {items.map(related => (
          <Link key={related.id} to={`/izle/${encodeURIComponent(publicId(related))}`} className="group min-w-0 overflow-hidden rounded-xl border border-white/10 bg-card transition-colors hover:border-[#a387dc]/40 focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#a387dc]">
            <div className="relative grid aspect-video place-items-center bg-gradient-to-br from-[#241b35] to-[#100d18] text-[#c2adee]">
              <span className="grid h-10 w-10 place-items-center rounded-full border border-[#a387dc]/25 bg-black/25"><Play className="h-5 w-5" aria-hidden="true" /></span>
            </div>
            <div className="p-3">
              <h3 className="line-clamp-2 text-sm font-semibold leading-snug">{related.title}</h3>
              <p className="mt-1.5 text-[11px] text-muted-foreground"><AddedDate item={related}/></p>
            </div>
          </Link>
        ))}
      </div> : <p className="mt-3 rounded-xl border border-white/10 bg-card px-4 py-3 text-sm leading-relaxed text-muted-foreground">Son yayın ve rıza kontrolü tamamlanan diğer kayıtlar burada gösterilir.</p>}
    </section>
  );
}

export default function Player() {
  const { id: routeId = "" } = useParams();
  const id = internalId(routeId);
  const { data: item, isLoading } = useTitle(id);
  const { data: titles = [] } = useAllTitles();
  const { updateProgress } = useApp();
  const videoRef = useRef<HTMLVideoElement>(null);
  const wrapRef = useRef<HTMLDivElement>(null);
  const [playing, setPlaying] = useState(false);
  const [embedPlayId, setEmbedPlayId] = useState<string | null>(null);
  const [muted, setMuted] = useState(false);
  const [volume, setVolume] = useState(1);
  const [time, setTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [showControls, setShowControls] = useState(true);
  const [controlsStartedId, setControlsStartedId] = useState<string | null>(null);
  const hasStartedControls = controlsStartedId === id;
  useEffect(() => { setControlsStartedId(null); window.scrollTo({top: 0, behavior: "auto"}); }, [id]);
  const [fs, setFs] = useState(false);
  const [retry, setRetry] = useState(0);
  const [rate, setRate] = useState(1);
  const [showSettings, setShowSettings] = useState(false);
  const hideTimer = useRef<number | null>(null);
  const directSource = item ? getDirectPlaybackSource(item) : "";
  const sourceStatus = usePlaybackSession(videoRef, directSource, Boolean(item && !getEmbedPlaybackSource(item)), retry);
  const sourceFailed = sourceStatus === "error";

  const related = useMemo(() => {
    if (!item) return [];
    return titles.filter(title => title.id !== item.id && isCatalogueDiscoverable(title)).slice(0, 8);
  }, [item, titles]);

  useEffect(() => {
    const v = videoRef.current; if (!v) return;
    const onTime = () => {
      setTime(v.currentTime);
      if (v.duration) updateProgress(id, v.currentTime / v.duration);
    };
    const onLoaded = () => setDuration(v.duration || 0);
    const onPlay = () => { setPlaying(true); setControlsStartedId(id); };
    const onPause = () => setPlaying(false);
    const onVolume = () => {
      setMuted(v.muted || v.volume === 0);
      setVolume(v.volume);
    };
    v.addEventListener("timeupdate", onTime);
    v.addEventListener("loadedmetadata", onLoaded);
    v.addEventListener("play", onPlay);
    v.addEventListener("pause", onPause);
    v.addEventListener("volumechange", onVolume);
    return () => {
      v.removeEventListener("timeupdate", onTime);
      v.removeEventListener("loadedmetadata", onLoaded);
      v.removeEventListener("play", onPlay);
      v.removeEventListener("pause", onPause);
      v.removeEventListener("volumechange", onVolume);
    };
  }, [id, item?.id, updateProgress]);



  useEffect(() => {
    const onFs = () => setFs(!!document.fullscreenElement);
    document.addEventListener("fullscreenchange", onFs);
    return () => document.removeEventListener("fullscreenchange", onFs);
  }, []);

  const resetHide = () => {
    setShowControls(true);
    if (hideTimer.current) window.clearTimeout(hideTimer.current);
    if (playing && !showSettings) hideTimer.current = window.setTimeout(() => setShowControls(false), 3200);
  };

  useEffect(() => {
    resetHide();
    return () => {
      if (hideTimer.current) window.clearTimeout(hideTimer.current);
    };
  }, [id, playing, showSettings]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.altKey || event.ctrlKey || event.metaKey) return;
      if ((event.target as HTMLElement | null)?.closest("input, textarea, select, button, [contenteditable=true]")) return;
      if (event.key === "Escape") { setShowSettings(false); return; }
      const video = videoRef.current;
      if (!video || !item || getEmbedPlaybackSource(item)) return;
      if (event.code === "Space" || event.key.toLowerCase() === "k") {
        event.preventDefault(); if (video.paused) void video.play().catch(() => undefined); else video.pause();
      } else if (event.key === "ArrowLeft") {
        event.preventDefault(); video.currentTime = Math.max(0, video.currentTime - 10);
      } else if (event.key === "ArrowRight") {
        event.preventDefault(); video.currentTime = Math.min(video.duration || 0, video.currentTime + 10);
      } else if (event.key.toLowerCase() === "m") {
        video.muted = !video.muted;
      } else if (event.key.toLowerCase() === "f") {
        if (document.fullscreenElement) void document.exitFullscreen?.(); else void wrapRef.current?.requestFullscreen?.();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [item]);

  const togglePlay = () => {
    const v = videoRef.current; if (!v) return;
    if (v.paused) { setControlsStartedId(id); void v.play().then(() => setPlaying(true)).catch(() => setPlaying(false)); } else { v.pause(); setPlaying(false); }
  };
  const toggleMute = () => { const v = videoRef.current; if (!v) return; v.muted = !v.muted; setMuted(v.muted); };
  const changeVolume = (nextVolume: number) => {
    const v = videoRef.current; if (!v) return;
    v.volume = Math.min(1, Math.max(0, nextVolume));
    v.muted = nextVolume === 0;
  };
  const seek = (s: number) => { const v = videoRef.current; if (!v) return; v.currentTime = Math.max(0, Math.min((v.duration||0), v.currentTime + s)); };
  const seekTo = (t: number) => { const v = videoRef.current; if (!v) return; v.currentTime = t; };
  const changeRate = (nextRate: number) => {
    const v = videoRef.current; if (!v) return;
    v.playbackRate = nextRate;
    setRate(nextRate);
  };
  const toggleFs = () => {
    if (!document.fullscreenElement) wrapRef.current?.requestFullscreen?.();
    else document.exitFullscreen?.();
  };
  if (isLoading) return <div className="grid h-screen place-items-center bg-black p-10 text-foreground">Yükleniyor...</div>;
  if (!item) return <div className="grid min-h-screen place-items-center bg-background p-10">İçerik bulunamadı.</div>;
  const cover = item.backdrop || item.poster || "/placeholder.svg";
  const embedSrc = getEmbedPlaybackSource(item);

  return (
    <div className="min-h-[100dvh] bg-background px-3 pb-12 pt-3 sm:pt-5 text-foreground sm:px-6">
      <div className="mx-auto max-w-[1140px]">
    <div
      ref={wrapRef}
      className="watch-player relative isolate grid h-[min(58dvh,34rem)] min-h-[230px] w-full select-none place-items-center overflow-hidden rounded-xl border border-white/10 bg-black text-white sm:aspect-video sm:h-auto sm:max-h-[72dvh]"
      onPointerMove={(event) => { if (event.pointerType === "mouse") resetHide(); }}
      onFocusCapture={resetHide}
      onClick={(e) => { if (e.target === e.currentTarget) togglePlay(); }}
    >
      {embedSrc && (
        <>
          <div className="absolute inset-0 flex items-center justify-center bg-[#07060b]">
            {embedPlayId === item.id ? (
            <iframe src={embedSrc} title={`${item.title} video oynatıcı`} allow="autoplay; fullscreen; picture-in-picture; encrypted-media" allowFullScreen sandbox="allow-scripts allow-same-origin allow-presentation" referrerPolicy="strict-origin-when-cross-origin" className="h-full w-full border-0" />
            ) : (
              <button type="button" aria-label="Oynat" onClick={() => setEmbedPlayId(item.id)} className="relative grid h-full w-full place-items-center bg-black">
                <img src={cover} alt="" className="absolute inset-0 h-full w-full object-contain" />
                <span className="relative grid h-16 w-16 place-items-center rounded-full bg-black/70 text-white ring-1 ring-white/30"><Play className="h-7 w-7 fill-current" /></span>
              </button>
            )}
          </div>
          <div className="pointer-events-none absolute inset-x-0 top-0 z-30 bg-gradient-to-b from-black/90 via-black/50 to-transparent px-3 pb-9 pt-[max(0.75rem,env(safe-area-inset-top))] md:px-6">
            <div className="flex items-center justify-end gap-3">
              <ReportVideoLink videoId={publicId(item)} compact className="pointer-events-auto bg-black/70"/>
              <Link to={videoPath(item)} className="pointer-events-auto rounded-xl border border-white/15 bg-black/70 px-3 py-2.5 text-xs font-bold backdrop-blur-xl transition hover:bg-black/90">Video detayları</Link>
            </div>
          </div>
        </>
      )}
      <video
        ref={videoRef}
        playsInline
        preload="metadata"
        poster={cover}
        className={embedSrc ? "hidden" : "absolute inset-0 h-full w-full object-contain"}
        onClick={() => { if (playing && !showControls) resetHide(); else { resetHide(); togglePlay(); } }}
      />

      {!embedSrc && <PlaybackFeedback status={sourceStatus} onRetry={() => { setPlaying(false); setRetry(value => value + 1); }} />}

      {!embedSrc && !sourceFailed && !playing && <button type="button" aria-label="Oynat" onClick={togglePlay} className="absolute left-1/2 top-1/2 z-10 grid h-[52px] w-[52px] -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full border border-white/25 bg-black/65 text-white md:hidden"><Play className="h-6 w-6 fill-current" /></button>}
      {!embedSrc && <div className="pointer-events-none absolute inset-0">
        <div className="absolute inset-x-0 top-0 h-36 bg-gradient-to-b from-black/88 via-black/42 to-transparent" />
        {(hasStartedControls || fs) && <div className="absolute inset-x-0 bottom-0 h-32 bg-gradient-to-t from-black/90 via-black/45 to-transparent" />}

        <div className="pointer-events-auto absolute left-3 right-3 top-3 z-50 flex items-start justify-end gap-3 md:left-6 md:right-6">
          <ReportVideoLink videoId={publicId(item)} compact className="h-11 w-11 border border-white/10 bg-[#211a30]/70 text-[#c2adee]" />
        </div>

        <div className={`absolute left-1/2 top-1/2 hidden -translate-x-1/2 -translate-y-1/2 items-center gap-4 transition-opacity duration-200 focus-within:pointer-events-auto focus-within:opacity-100 md:flex ${showControls || !playing ? "pointer-events-auto opacity-100" : "pointer-events-none opacity-0"}`}>
          {hasStartedControls && <PlayerIconButton label="10 saniye geri" onClick={() => seek(-10)} className="h-14 w-14 rounded-full">
            <SkipBack className="h-6 w-6" />
          </PlayerIconButton>}
          <button
            type="button"
            onClick={togglePlay}
            className="grid h-20 w-20 place-items-center rounded-full border border-white/20 bg-white/92 text-zinc-950 shadow-[0_20px_60px_rgba(0,0,0,0.34)] transition hover:bg-white active:scale-95"
            aria-label={playing ? "Duraklat" : "Oynat"}
          >
            {playing ? <Pause className="h-9 w-9 fill-current" /> : <Play className="h-9 w-9 fill-current" />}
          </button>
          {hasStartedControls && <PlayerIconButton label="10 saniye ileri" onClick={() => seek(10)} className="h-14 w-14 rounded-full">
            <SkipForward className="h-6 w-6" />
          </PlayerIconButton>}
        </div>

        <div className="pointer-events-none absolute inset-x-0 bottom-0 px-3 pb-[max(0.5rem,env(safe-area-inset-bottom))] md:px-6 md:pb-4">
          {fs && <div className="max-w-3xl">
            <h2 className="line-clamp-1 text-base font-semibold leading-tight text-white md:text-xl">{item.title}</h2>
            <div className="mt-1 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[11px] text-white/65 md:text-xs">
              <span>{item.rating || "18+"}</span>
              <AddedDate item={item}/>
            </div>
          </div>}
          {hasStartedControls && <>
          <input
            type="range" min={0} max={Number.isFinite(duration) && duration > 0 ? duration : 1} step={0.1} value={Number.isFinite(time) && Number.isFinite(duration) ? Math.min(time, duration) : 0} disabled={!Number.isFinite(duration) || duration <= 0}
            onPointerDown={resetHide}
            onChange={(e) => { resetHide(); seekTo(Number(e.target.value)); }}
            className="reels-seek pointer-events-auto block h-8 w-full cursor-pointer"
            style={{"--seek-progress": `${Number.isFinite(time) && Number.isFinite(duration) && duration > 0 ? Math.max(0, Math.min(100, time / duration * 100)) : 0}%`} as CSSProperties}
            aria-label="İlerleme"
          />
          <div onPointerDown={resetHide} className={`flex items-center justify-between gap-1 transition-opacity duration-200 focus-within:pointer-events-auto focus-within:opacity-100 ${showControls || !playing || showSettings ? "pointer-events-auto opacity-100" : "pointer-events-none opacity-0"}`}>
            <div className="flex min-w-0 items-center gap-1">
              <PlayerIconButton label={playing ? "Duraklat" : "Oynat"} onClick={togglePlay}>
                {playing ? <Pause className="h-5 w-5 fill-current" /> : <Play className="h-5 w-5 fill-current" />}
              </PlayerIconButton>
              <PlayerIconButton label="10 saniye geri" onClick={() => seek(-10)} className="hidden sm:grid">
                <SkipBack className="h-5 w-5" />
              </PlayerIconButton>
              <PlayerIconButton label="10 saniye ileri" onClick={() => seek(10)} className="hidden sm:grid">
                <SkipForward className="h-5 w-5" />
              </PlayerIconButton>
              <span className="ml-1 shrink-0 text-xs tabular-nums text-white/76 md:text-sm">{fmt(time)} / {fmt(duration)}</span>
            </div>
            <div className="relative flex shrink-0 items-center gap-0.5 md:gap-2">
              <PlayerIconButton label={muted ? "Sesi aç" : "Sessize al"} onClick={toggleMute}>
                {muted ? <VolumeX className="h-5 w-5" /> : <Volume2 className="h-5 w-5" />}
              </PlayerIconButton>
              <input
                type="range"
                min={0}
                max={1}
                step={0.05}
                value={muted ? 0 : volume}
                onChange={(e) => changeVolume(Number(e.target.value))}
                className="hidden h-2 w-24 cursor-pointer accent-primary lg:block"
                aria-label="Ses seviyesi"
              />
              <PlayerIconButton label={`Oynatma hızı: ${rate} kat`} onClick={() => setShowSettings((v) => !v)} active={showSettings}>
                <span className="text-xs font-semibold tabular-nums">{rate}×</span>
              </PlayerIconButton>
              <PlayerIconButton label="Tam ekran" onClick={toggleFs}>
                {fs ? <Minimize className="h-5 w-5" /> : <Maximize className="h-5 w-5" />}
              </PlayerIconButton>
              {showSettings && (
                <div className="absolute bottom-14 right-0 w-60 rounded-md border border-white/10 bg-[#15121d] p-2 shadow-[0_18px_54px_rgba(0,0,0,0.38)] backdrop-blur-xl animate-scale-in">
                  <div className="px-2 py-1 text-xs font-bold text-white/46">Oynatma hızı</div>
                  <div className="grid grid-cols-5 gap-1 pb-2">
                    {playbackRates.map((nextRate) => (
                      <button
                        key={nextRate}
                        type="button"
                        onClick={() => changeRate(nextRate)}
                        className={`h-9 rounded-sm text-xs font-bold transition ${
                          rate === nextRate ? "bg-primary text-primary-foreground" : "bg-white/[0.06] text-white/72 hover:bg-white/[0.1]"
                        }`}
                      >
                        {nextRate}x
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
          </>}
        </div>
      </div>}
    </div>
    <section className="mt-4 rounded-2xl border border-white/10 bg-gradient-to-br from-[#191422] to-[#110e19] px-4 py-4 sm:px-5" aria-label="Video bilgileri">
      <div className="flex items-start justify-between gap-3">
        <h1 className="min-w-0 flex-1 break-words text-lg font-semibold leading-snug tracking-tight sm:text-2xl">{item.title}</h1>
        <ReportVideoLink videoId={publicId(item)} className="border border-white/10 bg-[#0a080f]/70 text-[#c2adee]" />
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-2 border-t border-white/10 pt-3 text-xs text-muted-foreground sm:text-sm">
        <span className="rounded-md border border-white/15 bg-white/[.035] px-2 py-1 font-medium text-foreground">{item.rating || "18+"}</span>
        <AddedDate item={item} label/>
        {Number.isFinite(duration) && duration > 0 && <span className="tabular-nums">Süre: {fmt(duration)}</span>}
      </div>
    </section>
    <Comments video={item.id}/>
    <ReviewedVideoList items={related} />
    </div>
    </div>
  );
}
