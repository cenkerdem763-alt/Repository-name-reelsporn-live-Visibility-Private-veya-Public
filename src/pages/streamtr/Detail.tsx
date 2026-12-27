import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import { Play } from "lucide-react";
import { NativeVideo } from "@/components/streamtr/NativeVideo";
import { ReportVideoLink } from "@/components/streamtr/ReportVideoLink";
import { Seo } from "@/components/streamtr/Seo";
import { VideoHoverPreview } from "@/components/streamtr/VideoHoverPreview";
import { useTitle, useAllTitles } from "@/hooks/useContent";
import type { Title } from "@/data/content";
import { AddedDate } from "@/components/streamtr/AddedDate";
import { isCatalogueDiscoverable } from "@/lib/catalogueMetadata";
import { getDirectPlaybackSource, getEmbedPlaybackSource } from "@/lib/playbackSource";
import { displayVideoDuration, isDisplayVideoGenre } from "@/lib/videoLocale";

const SITE_URL = (import.meta.env.VITE_SITE_URL || "https://www.reelsporn.live").replace(/\/$/, "");

function absoluteUrl(value: string) {
  if (/^https?:\/\//i.test(value)) return value;
  return `${SITE_URL}${value.startsWith("/") ? value : `/${value}`}`;
}

function RelatedCard({ item }: { item: Title }) {
  const image = item.backdrop || item.poster || "/placeholder.svg";
  const to = `/icerik/${item.id}`;
  const [previewing, setPreviewing] = useState(false);

  return (
    <Link
      to={to}
      className="group grid grid-cols-[9rem_1fr] gap-3"
      onMouseEnter={() => setPreviewing(true)}
      onMouseLeave={() => setPreviewing(false)}
      onFocus={() => setPreviewing(true)}
      onBlur={() => setPreviewing(false)}
    >
      <div className="relative aspect-video overflow-hidden rounded-lg border border-white/10 bg-secondary">
        <img src={image} alt={item.title} loading="lazy" className="h-full w-full object-cover transition group-hover:scale-[1.03]" />
        <VideoHoverPreview item={item} active={previewing} />
        {displayVideoDuration(item.duration) && <div className="absolute bottom-1.5 right-1.5 rounded-md bg-black/60 px-1.5 py-0.5 text-[11px] font-semibold text-white backdrop-blur">
          {displayVideoDuration(item.duration)}
        </div>}
      </div>
      <div className="min-w-0">
        <h3 className="line-clamp-2 text-sm font-semibold leading-5 text-foreground/95 group-hover:text-primary">{item.title}</h3>
        <div className="mt-1 flex items-center gap-1 text-xs text-muted-foreground">
          {item.genres.find(isDisplayVideoGenre) && <span>{item.genres.find(isDisplayVideoGenre)}</span>}
        </div>
        <div className="mt-1 flex items-center gap-1 text-xs text-muted-foreground">
          <AddedDate item={item}/>
        </div>
      </div>
    </Link>
  );
}

export default function Detail() {
  const { id = "" } = useParams();
  const [embedPlayId, setEmbedPlayId] = useState<string | null>(null);
  const { data: item, isLoading } = useTitle(id);
  const { data: titles = [] } = useAllTitles();

  if (isLoading) return <div className="pt-32 px-10 text-muted-foreground">Yükleniyor...</div>;
  if (!item) return <div className="pt-32 px-10">İçerik bulunamadı.</div>;

  const videoSrc = getDirectPlaybackSource(item);
  const embedSrc = getEmbedPlaybackSource(item);
  const cover = item.backdrop || item.poster || "/placeholder.svg";
  const related = titles.filter((title) => title.id !== item.id && isCatalogueDiscoverable(title)).sort((a, b) => Number(b.genres.some(g => item.genres.includes(g))) - Number(a.genres.some(g => item.genres.includes(g)))).slice(0, 10);
  const seoDescription = item.description || `${item.title} videosunu ReelsPorn'da hızlı ve kesintisiz izle.`;
  const seoPath = `/icerik/${item.id}`;
  const videoSchema = {
    "@context": "https://schema.org",
    "@type": "VideoObject",
    name: item.title,
    description: seoDescription,
    thumbnailUrl: [absoluteUrl(cover)],
    contentUrl: videoSrc ? absoluteUrl(videoSrc) : undefined,
    embedUrl: embedSrc || undefined,
  };

  return (
    <main className="min-h-screen bg-[linear-gradient(180deg,hsl(var(--background)),hsl(256_23%_9%))] px-4 pb-16 pt-20 md:px-8">
      <Seo
        title={`${item.title} izle - ReelsPorn`}
        description={seoDescription}
        path={seoPath}
        image={cover}
        type="video.other"
        jsonLd={videoSchema}
      />
      <nav aria-label="Sayfa yolu" className="mx-auto mb-5 flex max-w-[1480px] flex-wrap items-center gap-2 text-xs text-zinc-400"><Link to="/" className="hover:text-white">Ana sayfa</Link><span>/</span><Link to="/turkce" className="hover:text-white">Türkçe videolar</Link><span>/</span><span className="max-w-xs truncate text-zinc-200">{item.title}</span></nav>
      <div className="mx-auto grid max-w-[1480px] gap-8 xl:grid-cols-[minmax(0,1fr)_25rem]">
        <section className="min-w-0">
          <div className="overflow-hidden rounded-lg border border-white/10 bg-black shadow-[0_18px_48px_rgba(0,0,0,0.26)]">
            <div className="relative aspect-video bg-black">
              {videoSrc ? <NativeVideo key={item.id} src={videoSrc} poster={cover} /> : embedSrc ? (embedPlayId === item.id ? <iframe src={embedSrc} title={`${item.title} video oynatıcı`} allow="autoplay; fullscreen; picture-in-picture; encrypted-media" allowFullScreen referrerPolicy="strict-origin-when-cross-origin" sandbox="allow-scripts allow-same-origin allow-presentation" className="h-full w-full border-0" /> : <button type="button" aria-label="Oynat" onClick={() => setEmbedPlayId(item.id)} className="relative grid h-full w-full place-items-center bg-black"><img src={cover} alt="" className="absolute inset-0 h-full w-full object-contain" /><span className="relative grid h-14 w-14 place-items-center rounded-full bg-black/65 text-white ring-1 ring-white/25"><Play className="h-6 w-6 fill-current" /></span></button>) : <div className="grid h-full place-items-center text-sm text-white/60">Yayın kaynağı henüz eklenmedi.</div>}
            </div>
          </div>

          <div className="mt-5 border-b border-white/10 pb-5">
            <h1 className="text-xl font-extrabold leading-tight md:text-2xl">{item.title}</h1>
            <div className="mt-3 flex flex-wrap items-center gap-3 text-sm text-muted-foreground">
              <AddedDate item={item} label/>
              {displayVideoDuration(item.duration) && <span>{displayVideoDuration(item.duration)}</span>}
              <span>{item.rating || "18+"}</span>
              <ReportVideoLink videoId={item.id} className="ml-auto border border-white/10" />
            </div>
          </div>

          <section className="mt-4 rounded-xl border border-white/10 bg-white/[.025] p-4"><h2 className="text-sm font-bold text-white">Video hakkında</h2><p className="mt-2 text-sm leading-6 text-zinc-400">{seoDescription}</p><p className="mt-2 text-xs leading-5 text-zinc-500">Başlık ve etiketler üçüncü taraf kaynaktan alınabilir; video içeriğinin dili yalnızca bu etiketlerle doğrulanamaz.</p><div className="mt-4 flex flex-wrap gap-2">{[{to:"/turkce",label:"Türkçe videolar"},{to:"/amator",label:"Amatör"},{to:"/trend",label:"Öne çıkanlar"},{to:"/yeni",label:"Yeni videolar"}].map(link => <Link key={link.to} to={link.to} className="rounded-full border border-white/10 bg-black/25 px-3 py-2 text-xs font-semibold text-zinc-300 hover:border-primary/40 hover:text-white">{link.label}</Link>)}</div></section>
          <div className="mt-4 flex flex-wrap items-stretch gap-4 border-b border-white/10 pb-5">
            <a
              href="https://www.sosyalbetturkey.com/"
              target="_blank"
              rel="noopener noreferrer sponsored"
              className="relative flex min-h-16 basis-full items-center justify-center overflow-hidden rounded-md border border-dashed border-white/10 bg-[radial-gradient(circle_at_center,rgba(121,83,185,0.14),rgba(255,255,255,0.024)_42%,rgba(255,255,255,0.012))] px-4 shadow-[inset_0_0_28px_rgba(121,83,185,0.06)] transition hover:border-primary/30 hover:bg-white/[0.035] md:min-w-[18rem] md:flex-1 md:basis-0"
              aria-label="Reklam alanını aç"
            >
              <div className="absolute inset-x-8 top-1/2 h-px -translate-y-1/2 bg-primary/30 blur-sm" />
              <div className="relative flex flex-col items-center">
                <span className="text-sm font-bold uppercase tracking-[0.18em] text-white/60">
                  Reklam Alanı
                </span>
              </div>
            </a>

          </div>
        </section>

        {related.length > 0 && <aside className="min-w-0">
          <h2 className="mb-4 text-lg font-extrabold">Benzer videolar</h2>
          <div className="space-y-4">
            {related.map((title) => (
              <RelatedCard key={title.id} item={title} />
            ))}
          </div>
        </aside>}
      </div>
    </main>
  );
}

