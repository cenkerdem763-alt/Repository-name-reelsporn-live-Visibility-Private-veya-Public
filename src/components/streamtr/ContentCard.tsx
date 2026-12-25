import { useState } from "react";
import { Link } from "react-router-dom";
import { Play, Plus, Check, ThumbsUp } from "lucide-react";
import type { Title } from "@/data/content";
import { displayVideoTitle, displayVideoGenre } from "@/lib/videoLocale";
import { useApp } from "@/contexts/AppContext";
import { formatCompactCount, getLikeCount } from "@/lib/engagement";
import { VideoHoverPreview } from "./VideoHoverPreview";

export function ContentCard({ item, progress }: { item: Title; progress?: number }) {
  const { likedTitles, toggleLike, watchlist, toggleWatchlist } = useApp();
  const [previewing, setPreviewing] = useState(false);
  const [artworkFailed, setArtworkFailed] = useState(false);
  const liked = likedTitles.includes(item.id);
  const inList = watchlist.includes(item.id);
  const image = item.backdrop || item.poster;
  const hasArtwork = Boolean(image && image !== "/placeholder.svg" && !artworkFailed);
  const duration = item.duration && item.duration !== "Video" ? item.duration : null;

  return (
    <article className="group min-w-0 overflow-hidden rounded-2xl border border-white/[.08] bg-[#141418] p-1.5 transition duration-200 hover:-translate-y-0.5 hover:border-white/20 hover:bg-[#1b1b21] focus-within:border-primary/60">
      <Link to={`/icerik/${encodeURIComponent(item.id)}`}
        aria-label={`${item.title} videosunun detayları`}
        className="block rounded-xl focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
        onMouseEnter={() => setPreviewing(true)} onMouseLeave={() => setPreviewing(false)}
        onFocus={() => setPreviewing(true)} onBlur={() => setPreviewing(false)}>
        <div className="relative aspect-video overflow-hidden rounded-xl bg-[#08080a]">
          {hasArtwork ? (
            <img src={image} alt={item.title} loading="lazy" decoding="async"
              onError={() => setArtworkFailed(true)}
              className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.04]" />
          ) : (
            <div className="absolute inset-0 grid place-items-center bg-[radial-gradient(circle_at_top,rgba(255,49,95,.14),#09090c_70%)]"><Play className="h-8 w-8 text-white/25" /></div>
          )}
          <VideoHoverPreview item={item} active={previewing} />
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-black/25" />
          <span className="absolute left-2.5 top-2.5 rounded-md border border-white/15 bg-black/70 px-2 py-1 text-[10px] font-bold text-white backdrop-blur">18+</span>
          {duration && <span className="absolute bottom-2.5 right-2.5 rounded-md bg-black/80 px-2 py-1 text-[11px] font-bold tabular-nums text-white">{duration}</span>}
          <span className="pointer-events-none absolute inset-0 grid place-items-center opacity-0 transition-opacity group-hover:opacity-100 group-focus-within:opacity-100">
            <span className="grid h-12 w-12 place-items-center rounded-full border border-white/30 bg-primary/95 text-white shadow-xl"><Play className="ml-1 h-5 w-5 fill-current" /></span>
          </span>
          {progress !== undefined && <div className="absolute inset-x-0 bottom-0 h-1 bg-white/20"><div className="h-full bg-primary" style={{width:`${Math.max(0,Math.min(100,Math.round(progress*100)))}%`}} /></div>}
        </div>
      </Link>
      <div className="flex min-w-0 items-start gap-2 px-2 pb-2 pt-3">
        <div className="min-w-0 flex-1">
          <Link to={`/icerik/${encodeURIComponent(item.id)}`} className="line-clamp-2 min-h-[2.5rem] text-[13px] font-semibold leading-5 text-zinc-100 transition hover:text-primary">{displayVideoTitle(item)}</Link>
          <div className="mt-2 flex items-center gap-2 text-[11px] text-zinc-400">
            <span className="max-w-[65%] truncate">{displayVideoGenre(item.genres[0] || "Video")}</span>
            <span className="ml-auto flex shrink-0 items-center gap-1"><ThumbsUp className="h-3 w-3" />{formatCompactCount(getLikeCount(item, liked))}</span>
          </div>
        </div>
        <div className="flex shrink-0 flex-col gap-1">
          <button type="button" onClick={() => toggleWatchlist(item.id)} aria-label={inList ? "Listeden çıkar" : "Listeme ekle"} aria-pressed={inList} className="grid h-8 w-8 place-items-center rounded-lg text-zinc-400 hover:bg-white/10 hover:text-white">{inList ? <Check className="h-4 w-4 text-primary" /> : <Plus className="h-4 w-4" />}</button>
          <button type="button" onClick={() => toggleLike(item.id)} aria-label={liked ? "Beğeniyi kaldır" : "Beğen"} aria-pressed={liked} className="grid h-8 w-8 place-items-center rounded-lg text-zinc-400 hover:bg-white/10 hover:text-white"><ThumbsUp className={`h-4 w-4 ${liked ? "fill-primary text-primary" : ""}`} /></button>
        </div>
      </div>
    </article>
  );
}
