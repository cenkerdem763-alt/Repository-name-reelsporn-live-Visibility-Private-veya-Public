import { internalId, publicId, videoPath } from "@/lib/videoUrl";
import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import { Clock3, Play, Tag } from "lucide-react";
import { NativeVideo } from "@/components/streamtr/NativeVideo";
import { ReportVideoLink } from "@/components/streamtr/ReportVideoLink";
import { Seo } from "@/components/streamtr/Seo";
import { VideoHoverPreview } from "@/components/streamtr/VideoHoverPreview";
import { useTitle, useAllTitles } from "@/hooks/useContent";
import type { Title } from "@/data/content";
import { AddedDate } from "@/components/streamtr/AddedDate";
import { isCatalogueDiscoverable } from "@/lib/catalogueMetadata";
import { itemTagSlugs, tagLabelFromSlug } from "@/lib/tagSlug";
import { getDirectPlaybackSource, getEmbedPlaybackSource } from "@/lib/playbackSource";
import { displayVideoDuration, displayVideoGenre, isDisplayVideoGenre } from "@/lib/videoLocale";

const SITE_URL = (import.meta.env.VITE_SITE_URL || "https://www.reelsporn.live").replace(/\/$/, "");

function absoluteUrl(value: string) {
  if (/^https?:\/\//i.test(value)) return value;
  return `${SITE_URL}${value.startsWith("/") ? value : `/${value}`}`;
}

function RelatedCard({ item }: { item: Title }) {
  const image = item.backdrop || item.poster || "/placeholder.svg";
  const to = videoPath(item);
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
  const { id: routeId = "" } = useParams();
  const id = internalId(routeId);
  const [embedPlayId, setEmbedPlayId] = useState<string | null>(null);
  const { data: item, isLoading } = useTitle(id);
  const { data: titles = [] } = useAllTitles();

  if (isLoading) return <div className="pt-32 px-10 text-muted-foreground">Yükleniyor...</div>;
  if (!item) return <div className="pt-32 px-10">İçerik bulunamadı.</div>;

  const videoSrc = getDirectPlaybackSource(item);
  const embedSrc = getEmbedPlaybackSource(item);
  const cover = item.backdrop || item.poster || "/placeholder.svg";
  const related = titles.filter((title) => title.id !== item.id && isCatalogueDiscoverable(title)).sort((a, b) => Number(b.genres.some(g => item.genres.includes(g))) - Number(a.genres.some(g => item.genres.includes(g)))).slice(0, 10);
  const tags = itemTagSlugs(item).slice(0, 12);
  const tagLabels = (item.genres || []).filter(isDisplayVideoGenre).map((g) => displayVideoGenre(g.trim())).filter(Boolean);
  const keywords = [item.title, ...tags.map(tagLabelFromSlug), "Türkçe reels video", "ReelsPorn"].join(", ");
  const seoDescription = item.description?.trim() || `${item.title} videosunu ReelsPorn'da hızlı ve kesintisiz izle.${tagLabels.length ? ` ${tagLabels.slice(0, 4).join(", ")} etiketli içerikleri keşfet.` : ""}`;
  const seoPath = videoPath(item);
  const duration = displayVideoDuration(item.duration);
  const isoDuration = /^(\d+):(\d{1,2})(?::(\d{1,2}))?$/.exec(duration || "")
    ? `PT${Number(RegExp.$1) || 0}M${Number(RegExp.$2) || 0}S`
    : undefined;
  const uploadDate = item.createdAt || (item.year ? `${item.year}-01-01` : undefined);
  const videoSchema = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "VideoObject",
        name: item.title,
        description: seoDescription,
        keywords,
        thumbnailUrl: [absoluteUrl(cover)],
        ...(videoSrc || item.videoUrl ? { contentUrl: absoluteUrl(videoSrc || item.videoUrl) } : {}),
        ...(embedSrc ? { embedUrl: embedSrc } : {}),
        ...(uploadDate ? { uploadDate } : {}),
        ...(isoDuration ? { duration: isoDuration } : {}),
        isFamilyFriendly: false,
        publisher: { "@type": "Organization", name: "ReelsPorn", url: SITE_URL },
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Ana sayfa", item: SITE_URL },
          { "@type": "ListItem", position: 2, name: "Türkçe videolar", item: `${SITE_URL}/turkce` },
          { "@type": "ListItem", position: 3, name: item.title, item: `${SITE_URL}${seoPath}` },
        ],
      },
    ],
  };

  return (
    <main className="min-h-screen bg-[linear-gradient(180deg,hsl(var(--background)),hsl(256_23%_9%))] px-4 pb-16 pt-20 md:px-8">
      <Seo
        title={`${item.title} izle - ReelsPorn`}
        description={seoDescription}
        keywords={keywords}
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
              <ReportVideoLink videoId={publicId(item)} className="ml-auto border border-white/10" />
            </div>
          </div>

          <section className="mt-4 rounded-xl border border-white/10 bg-white/[.025] p-5">
            <h2 className="text-base font-extrabold text-white">Video hakkında</h2>
            <p className="mt-2 text-sm leading-7 text-zinc-300">{seoDescription}</p>
            <div className="mt-4 flex flex-wrap gap-x-5 gap-y-2 border-y border-white/10 py-3 text-xs text-zinc-400">
              {duration && <span className="flex items-center gap-1.5"><Clock3 className="h-3.5 w-3.5 text-primary" /> {duration}</span>}
              <AddedDate item={item} label />
              <span>{item.year} · {item.rating || "18+"}</span>
            </div>
            {tags.length > 0 && (
              <div className="mt-4">
                <h3 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-zinc-400"><Tag className="h-3.5 w-3.5 text-primary" /> Etiketler ve konular</h3>
                <div className="mt-2.5 flex flex-wrap gap-2">
                  {tags.map((tag) => (
                    <Link key={tag} to={`/etiket/${tag}`} className="rounded-full border border-white/10 bg-black/30 px-3 py-1.5 text-xs font-semibold text-zinc-200 transition hover:border-primary/50 hover:text-primary">#{tagLabelFromSlug(tag)}</Link>
                  ))}
                </div>
              </div>
            )}
            <div className="mt-5 flex flex-wrap gap-2">
              {[{to:"/turkce",label:"Türkçe videolar"},{to:"/amator",label:"Amatör"},{to:"/trend",label:"Öne çıkanlar"},{to:"/yeni",label:"Yeni videolar"},{to:"/ara",label:"Tüm videoları ara"}].map(link => (
                <Link key={link.to} to={link.to} className="rounded-full border border-white/10 bg-black/25 px-3 py-2 text-xs font-semibold text-zinc-300 transition hover:border-primary/40 hover:text-white">{link.label}</Link>
              ))}
            </div>
            <p className="mt-4 text-[11px] leading-5 text-zinc-500">Başlık ve etiketler üçüncü taraf kaynaktan alınabilir; video içeriğinin dili yalnızca bu etiketlerle doğrulanamaz.</p>
          </section>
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

          {related.length > 0 && (
            <section className="mt-6">
              <div className="mb-3 flex items-center justify-between">
                <h2 className="text-base font-extrabold text-white">Benzer videolar</h2>
                <Link to="/ara" className="text-xs font-semibold text-primary hover:underline">Tümünü keşfet</Link>
              </div>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                {related.slice(0, 6).map((similar) => (
                  <Link key={similar.id} to={videoPath(similar)} className="group overflow-hidden rounded-lg border border-white/10 bg-white/[0.025] transition hover:border-primary/40">
                    <div className="relative aspect-video overflow-hidden bg-black">
                      <img src={similar.backdrop || similar.poster || "/placeholder.svg"} alt={similar.title} loading="lazy" className="h-full w-full object-cover transition group-hover:scale-[1.04]" />
                      {displayVideoDuration(similar.duration) && <span className="absolute bottom-1.5 right-1.5 rounded bg-black/70 px-1.5 py-0.5 text-[10px] font-bold text-white">{displayVideoDuration(similar.duration)}</span>}
                      <span className="absolute left-1.5 top-1.5 grid h-6 w-6 place-items-center rounded bg-primary/90 text-white opacity-0 transition group-hover:opacity-100"><Play className="h-3.5 w-3.5 fill-current" /></span>
                    </div>
                    <div className="p-2.5">
                      <h3 className="line-clamp-2 text-xs font-semibold leading-5 text-zinc-100 group-hover:text-primary">{similar.title}</h3>
                      <div className="mt-1 text-[11px] text-zinc-400"><AddedDate item={similar} /></div>
                    </div>
                  </Link>
                ))}
              </div>
            </section>
          )}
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

