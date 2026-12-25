import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, Maximize, Pause, Play, RotateCcw, Volume2, VolumeX } from "lucide-react";
import { attachPlayback } from "@/lib/playerEngine";

const SAMPLE = "https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4";

function timeLabel(value: number) {
  if (!Number.isFinite(value)) return "0:00";
  const minutes = Math.floor(value / 60);
  return `${minutes}:${String(Math.floor(value % 60)).padStart(2, "0")}`;
}

export default function PlayerTest() {
  const player = useRef<HTMLVideoElement>(null);
  const frame = useRef<HTMLDivElement>(null);
  const [playing, setPlaying] = useState(false);
  const [muted, setMuted] = useState(true);
  const [position, setPosition] = useState(0);
  const [duration, setDuration] = useState(0);
  const [failed, setFailed] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    document.title = "Player Testi | ReelsPorn";
    const meta = document.createElement("meta");
    meta.name = "robots";
    meta.content = "noindex,nofollow";
    meta.dataset.playerTest = "true";
    document.head.appendChild(meta);
    return () => { meta.remove(); };
  }, []);

  useEffect(() => {
    const video = player.current;
    if (!video) return;
    setFailed(false);
    setLoaded(false);
    setPlaying(false);
    const cleanup = attachPlayback(video, SAMPLE, () => setFailed(true));
    video.muted = true;
    const start = () => { setLoaded(true); void video.play().catch(() => setPlaying(false)); };
    const onTime = () => setPosition(video.currentTime);
    const onDuration = () => setDuration(Number.isFinite(video.duration) ? video.duration : 0);
    const onPlay = () => setPlaying(true);
    const onPause = () => setPlaying(false);
    const onError = () => setFailed(true);
    video.addEventListener("loadedmetadata", onDuration);
    video.addEventListener("canplay", start, { once: true });
    video.addEventListener("timeupdate", onTime);
    video.addEventListener("play", onPlay);
    video.addEventListener("pause", onPause);
    video.addEventListener("error", onError);
    return () => {
      video.removeEventListener("loadedmetadata", onDuration);
      video.removeEventListener("canplay", start);
      video.removeEventListener("timeupdate", onTime);
      video.removeEventListener("play", onPlay);
      video.removeEventListener("pause", onPause);
      video.removeEventListener("error", onError);
      cleanup();
    };
  }, [attempt]);

  const togglePlay = () => {
    const video = player.current;
    if (!video) return;
    if (video.paused) void video.play().catch(() => setPlaying(false));
    else video.pause();
  };
  const toggleMute = () => {
    const video = player.current;
    if (!video) return;
    video.muted = !video.muted;
    setMuted(video.muted);
  };
  const seek = (next: number) => {
    const video = player.current;
    if (!video || !duration) return;
    video.currentTime = Math.min(duration, Math.max(0, next));
    setPosition(video.currentTime);
  };
  const fullscreen = () => {
    if (document.fullscreenElement) void document.exitFullscreen();
    else void frame.current?.requestFullscreen?.();
  };
  return (
    <main className="min-h-[100dvh] bg-[#060608] text-white">
      <div className="mx-auto flex w-full max-w-[1500px] items-center justify-between px-4 py-4 md:px-8">
        <Link to="/" className="inline-flex items-center gap-2 text-sm font-bold text-white/80 hover:text-white">
          <ArrowLeft className="h-5 w-5" /> Reels<span className="text-[#ff315f]">Porn</span>
        </Link>
        <span className="rounded-full border border-[#ff315f]/30 bg-[#ff315f]/10 px-3 py-1 text-xs font-bold tracking-wide text-[#ff6488]">PLAYER TEST</span>
      </div>
      <div className="mx-auto grid max-w-[1450px] gap-8 px-0 pb-10 md:grid-cols-[minmax(0,1fr)_290px] md:px-8 md:pt-8">
        <section className="min-w-0">
          <div ref={frame} className="relative mx-auto flex h-[calc(100dvh-132px)] w-full max-w-[540px] items-center justify-center overflow-hidden bg-black shadow-2xl md:aspect-video md:h-auto md:max-w-none md:rounded-2xl md:border md:border-white/10">
            <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_50%_42%,#33202a,#080808_70%)]" />
            <video ref={player} playsInline muted preload="auto" loop
              className="relative z-10 h-full w-full object-contain" onClick={togglePlay} />
            {(!loaded || failed) && (
              <div className="pointer-events-none absolute inset-0 z-20 grid place-items-center bg-black/70 px-5 text-center">
                <p className="font-semibold">{failed ? "Örnek video açılamadı" : "Video yükleniyor..."}</p>
              </div>
            )}
            <div className="absolute inset-x-0 bottom-0 z-30 bg-gradient-to-t from-black via-black/75 to-transparent px-4 pb-[max(1.5rem,env(safe-area-inset-bottom))] pt-12 md:px-6 md:pb-6">
              <p className="mb-3 text-xs font-semibold text-white/60 md:text-sm">Telifsiz örnek video · MP4</p>
              <input aria-label="Videoda ilerle" type="range" min={0} max={duration||1} step={0.1} value={Math.min(position,duration||1)}
                onChange={e=>seek(Number(e.target.value))} className="mb-3 w-full accent-[#ff315f]" />
              <div className="flex items-center gap-3">
                <button type="button" onClick={togglePlay} aria-label={playing?"Duraklat":"Oynat"}
                  className="grid h-11 w-11 place-items-center rounded-full bg-[#ff315f]">
                  {playing?<Pause className="h-5 w-5 fill-current"/>:<Play className="h-5 w-5 fill-current"/>}
                </button>
                <button type="button" onClick={toggleMute} aria-label={muted?"Sesi aç":"Sessize al"}
                  className="grid h-10 w-10 place-items-center rounded-full bg-white/10">{muted?<VolumeX className="h-5 w-5"/>:<Volume2 className="h-5 w-5"/>}</button>
                <span className="text-xs tabular-nums text-white/70">{timeLabel(position)} / {timeLabel(duration)}</span>
                <div className="flex-1" />
                <button type="button" onClick={()=>setAttempt(n=>n+1)} aria-label="Yeniden yükle" className="grid h-10 w-10 place-items-center rounded-full bg-white/10"><RotateCcw className="h-5 w-5"/></button>
                <button type="button" onClick={fullscreen} aria-label="Tam ekran" className="grid h-10 w-10 place-items-center rounded-full bg-white/10"><Maximize className="h-5 w-5"/></button>
              </div>
            </div>
          </div>
          <div className="px-4 pt-5 md:px-0">
            <h1 className="text-xl font-black md:text-3xl">Video oynatıcı testi</h1>
            <p className="mt-2 text-sm leading-6 text-white/60">Mobilde dikey Reels ekranı, bilgisayarda geniş sinema oynatıcısı. Bu örnek video ana kataloğa eklenmez.</p>
          </div>
        </section>
        <aside className="hidden space-y-4 md:block">
          <div className="rounded-2xl border border-white/10 bg-white/[0.035] p-6">
            <p className="text-xs font-black uppercase tracking-[0.18em] text-[#ff315f]">Masaüstü görünümü</p>
            <h2 className="mt-3 text-xl font-bold">Geniş ekran player</h2>
            <p className="mt-3 text-sm leading-6 text-white/60">Oynat, duraklat, ses aç/kapat, video konumu, tam ekran ve yeniden yükle kontrolleri.</p>
          </div>
          <div className="rounded-2xl border border-white/10 bg-white/[0.035] p-6">
            <p className="text-xs font-black uppercase tracking-[0.18em] text-[#ff315f]">Mobil görünümü</p>
            <p className="mt-3 text-sm leading-6 text-white/60">Telefonda video dikey tam ekran alana sığar. Kontroller alt bölümde kalır.</p>
          </div>
        </aside>
      </div>
    </main>
  );
}
