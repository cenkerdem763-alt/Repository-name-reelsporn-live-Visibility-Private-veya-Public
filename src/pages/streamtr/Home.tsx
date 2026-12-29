import {CatalogLinks} from "@/components/streamtr/CatalogLinks";
import {sections} from "@/lib/catalogSeo";
import { videoPath } from "@/lib/videoUrl";
import { useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { Play, Search as SearchIcon, SlidersHorizontal, X } from "lucide-react";
import { ReelsFeed } from "@/components/streamtr/ReelsFeed";
import { Seo } from "@/components/streamtr/Seo";
import { VideoHoverPreview } from "@/components/streamtr/VideoHoverPreview";
import { VideoArtwork } from "@/components/streamtr/VideoArtwork";
import { useAllTitles } from "@/hooks/useContent";
import type { Title } from "@/data/content";
import { displayVideoTitle, displayVideoGenre, displayVideoDuration, isDisplayVideoGenre } from "@/lib/videoLocale";
import { AddedDate } from "@/components/streamtr/AddedDate";
import { hasPlayableSource } from "@/lib/playbackSource";
import { compareNewest, isCatalogueDiscoverable } from "@/lib/catalogueMetadata";

const WEEKLY_BEST_CHIP = "Tümü";
const categoryChips = [WEEKLY_BEST_CHIP, "Türkçe Reels", "Amatör", "Öne çıkanlar", "Yeni"];
const categoryDescriptions: Record<string, string> = {
  [WEEKLY_BEST_CHIP]: "Türkçe yetişkin video kataloğunda öne çıkan içerikleri keşfedin. Kataloğa eklenen kayıtları tarih bilgileriyle inceleyebilirsiniz.",
  "Türkçe Reels": "Türkçe olarak etiketlenmiş kısa video ve reels içeriklerini bir arada inceleyin. Mobil uyumlu oynatıcı ve video detay sayfalarıyla kataloğu keşfedin.",
  "Amatör": "Amatör olarak etiketlenen Türkçe yetişkin videolarını bu bölümde bulabilirsiniz. Başlıklara, video sürelerine ve içerik etiketlerine göz atın.",
  "Öne çıkanlar": "Türkçe video kataloğundaki öne çıkan reels içeriklerini keşfedin. Kayıtları inceleyip ilginizi çeken videolara geçebilirsiniz.",
  "Yeni": "Katalogda listelenen Türkçe yetişkin videolarını keşfedin. Yeni içerikler kaynak sağlayıcıdan geldikçe liste güncellenir.",
  "HD": "HD olarak etiketlenen içerikleri ve yüksek çözünürlüklü video seçeneklerini keşfedin. Görüntü kalitesi kaynak videoya ve oynatıcıya bağlıdır.",
  "Kısa Video": "Kısa videoları ve Türkçe reels içeriklerini keşfedin. Süre bilgilerini kontrol ederek izlemek istediğiniz videoyu seçin.",
  "Model": "Model etiketiyle ilişkili Türkçe yetişkin video başlıklarını bir arada inceleyin. Video detayları ve kategoriler arasında gezinin.",
  "Koleksiyon": "Türkçe yetişkin videoları farklı başlıklar ve etiketler üzerinden keşfedin. Kataloğa göz atın.",
};

const PAGE_SIZE = 24;

function normalizeChip(value: string) {
  return value.toLocaleLowerCase("tr");
}

function getItemsForChip(titles: Title[], chip: string) {
  const normalized = normalizeChip(chip);

  if (chip === WEEKLY_BEST_CHIP || chip === "Yeni") return [...titles].sort(compareNewest);
  if (chip === "Öne çıkanlar") return titles.filter(item => item.featured).sort(compareNewest);

  const filtered = titles.filter((item) =>
    item.genres.some((genre) => normalizeChip(genre).includes(normalized)) ||
    normalizeChip(item.rating).includes(normalized) ||
    normalizeChip(item.title).includes(normalized)
  );

  return filtered;
}

function VideoTile({ item }: { item: Title }) {
  const [previewing, setPreviewing] = useState(false);
  const duration = displayVideoDuration(item.duration);
  const primaryGenre = item.genres.find(isDisplayVideoGenre);

  return (
    <article
      className="group relative min-w-0 rounded-2xl border border-white/[0.07] bg-[#110e19] p-1.5 shadow-[0_6px_26px_rgba(0,0,0,0.18)] transition-all duration-300 hover:-translate-y-1 hover:border-white/[0.17] hover:bg-[#191422] hover:shadow-[0_16px_36px_rgba(0,0,0,.34)] focus-within:border-primary/50 sm:p-2"
      onMouseEnter={() => setPreviewing(true)}
      onMouseLeave={() => setPreviewing(false)}
      onFocus={() => setPreviewing(true)}
      onBlur={() => setPreviewing(false)}
    >
      <Link to={videoPath(item)} className="block rounded-xl outline-offset-4 focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary" aria-label={`${item.title} videosunu aç`}>
        <div className="relative aspect-square overflow-hidden rounded-xl bg-[#0a080f]">
          <VideoArtwork item={item} />
          <VideoHoverPreview item={item} active={previewing} />
          <div className="pointer-events-none absolute inset-0 z-20 bg-gradient-to-t from-black/75 via-transparent to-black/30" />
          <div className="pointer-events-none absolute inset-0 z-30 grid place-items-center">
            <span className="grid h-12 w-12 translate-y-1 place-items-center rounded-full border border-white/25 bg-black/45 text-white opacity-0 shadow-[0_12px_34px_rgba(0,0,0,.3)] backdrop-blur-md transition-all duration-200 group-hover:translate-y-0 group-hover:scale-110 group-hover:bg-primary group-hover:opacity-100 group-focus-within:translate-y-0 group-focus-within:opacity-100">
              <Play className="ml-0.5 h-5 w-5 fill-current" />
            </span>
          </div>
        </div>
      </Link>
      <div className="min-w-0 px-1.5 pb-2 pt-2.5 sm:px-2">
        <Link to={videoPath(item)} className="line-clamp-2 text-sm font-semibold leading-5 text-zinc-100 hover:text-white" title={displayVideoTitle(item)}>{displayVideoTitle(item)}</Link>
        <div className="mt-1.5 flex min-w-0 flex-wrap items-center gap-x-2.5 gap-y-1 text-[11px] text-zinc-400">
          {primaryGenre && <span className="max-w-[45%] truncate">{displayVideoGenre(primaryGenre)}</span>}
          {duration && <span className="tabular-nums">{duration}</span>}
          <span>{item.rating || "18+"}</span>
          <AddedDate item={item} className="sm:ml-auto" />
        </div>
      </div>
    </article>
  );
}

function getPageNumbers(currentPage: number, totalPages: number) {
  if (totalPages <= 7) return Array.from({ length: totalPages }, (_, index) => index + 1);

  const pages = new Set([1, 2, currentPage - 1, currentPage, currentPage + 1, totalPages]);
  return [...pages]
    .filter((page) => page >= 1 && page <= totalPages)
    .sort((a, b) => a - b);
}

export default function Home() {
  const navigate = useNavigate();
  const [query, setQuery] = useState("");
  const { data: titles = [], isFetching, isError: catalogueError } = useAllTitles();
  const [searchParams, setSearchParams] = useSearchParams();
  const [selectedChip, setSelectedChip] = useState(categoryChips[0]);
  const visibleTitles = titles.filter(item=>isCatalogueDiscoverable(item)&&hasPlayableSource(item));
  const filteredTitles = getItemsForChip(visibleTitles, selectedChip);
  const sectionTitle = selectedChip === WEEKLY_BEST_CHIP ? "Keşfetmeye Başla" : selectedChip;
  const sectionDescription = categoryDescriptions[selectedChip] ?? categoryDescriptions[WEEKLY_BEST_CHIP];
  const totalPages = Math.max(1, Math.ceil(filteredTitles.length / PAGE_SIZE));
  const requestedPage = Number(searchParams.get("page") || "1");
  const currentPage = Math.min(Math.max(Number.isFinite(requestedPage) ? requestedPage : 1, 1), totalPages);
  const pageItems = filteredTitles.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);
  const pageNumbers = getPageNumbers(currentPage, totalPages);

  const goToPage = (page: number) => {
    const nextPage = Math.min(Math.max(page, 1), totalPages);
    setSearchParams(nextPage === 1 ? {} : { page: String(nextPage) });
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  return (
    <>
      <Seo
        title="ReelsPorn | 18+ İçerik Kataloğu"
        description={sections.home[1]}
        path="/"
      />
      <ReelsFeed items={visibleTitles} />
      <main className="hidden min-h-screen bg-[linear-gradient(180deg,#0c0912_0%,#08060d_44%,#060509_100%)] pb-20 md:block">
      <section className="border-b border-white/[.08] bg-[radial-gradient(ellipse_at_52%_-15%,rgba(121,83,185,.13),transparent_65%),#09070e] px-4 pb-5 pt-24 md:px-8">
        <div className="mx-auto max-w-[1480px]">
          <div className="mb-6 flex items-end justify-between gap-4">
            <div className="min-w-0">
              <p className="mb-2 text-[11px] font-extrabold uppercase tracking-[.2em] text-primary">ReelsPorn • 18+</p>
              <h1 className="text-[32px] font-black leading-tight tracking-tight text-white md:text-[42px]">18+ İçerik Kataloğu</h1>
              <p className="mt-2 text-sm leading-6 text-zinc-400">Türkçe etiketli yetişkin video kataloğunu keşfet.</p>
            </div>
            <Link to="/yasal-uyari" className="hidden shrink-0 text-xs font-semibold text-zinc-500 transition hover:text-white lg:block">Yasal uyarı</Link>
          </div>
          <div className="flex max-w-[780px] items-center gap-2">
            <form onSubmit={(event) => { event.preventDefault(); navigate(query.trim() ? `/ara?q=${encodeURIComponent(query.trim())}` : "/ara"); }} role="search" className="flex h-12 min-w-0 flex-1 items-center gap-2 rounded-xl border border-white/15 bg-[#171320] px-3 focus-within:border-[#a387dc]/70 focus-within:ring-2 focus-within:ring-[#a387dc]/15">
              <SearchIcon aria-hidden="true" className="h-5 w-5 shrink-0 text-[#a387dc]" />
              <input type="search" value={query} onChange={event => setQuery(event.target.value)} aria-label="Videolarda ara" placeholder="Video veya kategori ara" className="min-w-0 flex-1 bg-transparent text-[15px] text-white outline-none placeholder:text-muted-foreground [&::-webkit-search-cancel-button]:hidden" />
              {query && <button type="button" onClick={() => setQuery("")} aria-label="Aramayı temizle" className="grid h-9 w-9 shrink-0 place-items-center rounded-lg text-muted-foreground hover:bg-white/10 hover:text-white"><X className="h-4 w-4" /></button>}
              <button type="submit" className="h-9 shrink-0 rounded-lg bg-primary px-4 text-sm font-semibold text-white hover:brightness-110">Ara</button>
            </form>
            <Link to={`/ara?filters=1${query.trim() ? "&q=" + encodeURIComponent(query.trim()) : ""}`} aria-label="Arama filtreleri" title="Arama filtreleri" className="grid h-12 w-12 shrink-0 place-items-center rounded-xl border border-[#a387dc]/30 bg-[#211a30] text-[#c2adee] hover:bg-[#2a2140]"><SlidersHorizontal className="h-5 w-5" /></Link>
          </div>
          <nav aria-label="Video filtreleri" className="mt-3 flex max-w-full gap-2 overflow-x-auto pb-1 scrollbar-hide">
            {categoryChips.map(chip => (
              <button key={chip} type="button" aria-pressed={selectedChip === chip} onClick={() => { setSelectedChip(chip); setSearchParams({}); }} className={`h-9 shrink-0 rounded-full border px-4 text-xs font-semibold transition md:text-sm ${selectedChip === chip ? "border-primary bg-primary text-white shadow-[0_8px_22px_rgba(121,83,185,.2)]" : "border-white/10 bg-white/[.055] text-zinc-300 hover:border-white/25 hover:bg-white/10 hover:text-white"}`}>{chip}</button>
            ))}
          </nav>
        </div>
      </section>
      <div className="mx-auto max-w-[1480px] px-4 pt-6 md:px-8">
        <header className="mb-5 flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="text-2xl font-black tracking-tight text-white">{sectionTitle}</h2>
            <p className="mt-1 text-xs font-medium text-zinc-500">{filteredTitles.length.toLocaleString("tr-TR")} içerik gösteriliyor</p>
          </div>
          <Link to="/turkce" className="text-xs font-bold text-zinc-400 transition hover:text-primary">Tüm kategoriler</Link>
        </header>

        <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:gap-5">
          {pageItems.map((item) => (
            <VideoTile key={item.id} item={item} />
          ))}
        </section>

        {!pageItems.length && (
          <section className="flex min-h-44 items-center justify-center rounded-lg border border-white/10 bg-white/[0.025] px-5 text-center">
            <p className="text-sm text-white/60">{isFetching ? "Videolar yükleniyor..." : "Bu kategoride henüz video yok."}</p>
          </section>
        )}

        {catalogueError && <p className="mt-5 text-sm text-red-400">Katalog alınamadı. Sayfayı yenileyin.</p>}

        {totalPages > 1 && (
          <nav className="mt-12 flex flex-wrap items-center justify-center gap-2" aria-label="Sayfalar">
            <button
              type="button"
              onClick={() => goToPage(currentPage - 1)}
              disabled={currentPage === 1}
              className="h-11 rounded-md border border-white/10 bg-card px-5 text-sm font-semibold text-zinc-300 transition hover:bg-secondary disabled:cursor-not-allowed disabled:text-zinc-600 disabled:opacity-60"
            >
              Önceki
            </button>
            {pageNumbers.map((page, index) => {
              const previousPage = pageNumbers[index - 1];
              const showGap = previousPage && page - previousPage > 1;

              return (
                <div key={page} className="flex items-center gap-2">
                  {showGap && <span className="px-2 text-muted-foreground">...</span>}
                  <button
                    type="button"
                    onClick={() => goToPage(page)}
                    className={`h-11 min-w-11 rounded-md px-4 text-sm font-bold transition ${
                      page === currentPage
                        ? "bg-primary/90 text-primary-foreground shadow-[0_12px_32px_rgba(121,83,185,0.18)]"
                        : "border border-white/10 bg-card text-zinc-200 hover:bg-secondary hover:text-white"
                    }`}
                    aria-current={page === currentPage ? "page" : undefined}
                  >
                    {page}
                  </button>
                </div>
              );
            })}
            <button
              type="button"
              onClick={() => goToPage(currentPage + 1)}
              disabled={currentPage === totalPages}
              className="h-11 rounded-md bg-primary/90 px-5 text-sm font-semibold text-primary-foreground transition hover:bg-primary disabled:cursor-not-allowed disabled:bg-card disabled:text-zinc-600 disabled:opacity-60"
            >
              Sonraki
            </button>
          </nav>
        )}
        <section className="mt-12 border-t border-white/10 pt-7" aria-label="Katalog hakkında">
          <h2 className="text-lg font-bold text-white">Türkçe yetişkin video kataloğu hakkında</h2>
          <p className="mt-3 max-w-4xl text-sm leading-7 text-zinc-400">{sectionDescription}</p>
          <p className="mt-2 max-w-4xl text-sm leading-7 text-zinc-500">Katalog sağlayıcının Türkçe veya Turkish olarak etiketlediği içerikleri listeler; etiketler içeriğin dilini tek başına doğrulamaz.</p>
        </section>
        <section aria-labelledby="turk-ifsa-bilgi" className="mt-5 rounded-2xl border border-white/10 bg-[#110e19] p-5 md:p-7">
          <h2 id="turk-ifsa-bilgi" className="text-lg font-bold text-white md:text-xl">Yayın ilkeleri ve içerik kaldırma</h2>
          <p className="mt-3 max-w-4xl text-sm leading-7 text-zinc-300">
            ReelsPorn, Türkçe ve Turkish etiketi taşıyan yetişkin video bağlantılarını kategorilerine göre keşfetmeye yönelik bir katalogdur.
            Kullanıcılar içerik başlıklarını, süre bilgilerini ve kaynak oynatıcılarını inceleyebilir. Kaynak etiketleri videonun dilini veya çekildiği ülkeyi tek başına doğrulamaz.
          </p>
          <p className="mt-3 max-w-4xl text-sm leading-7 text-zinc-400">
            “Türk ifşa” ifadesi bir arama terimi olarak kullanılır; izinsiz paylaşılan özel görüntüler, mahremiyet ihlalleri veya rıza dışı içerikler bu sitede desteklenmez.
            İçerik hakkı veya kaldırma talepleri için <Link to="/yasal-uyari" className="font-semibold text-primary underline underline-offset-4">yasal uyarı ve içerik kaldırma</Link> sayfasını inceleyebilirsiniz.
          </p>
        </section>

      </div>
        <CatalogLinks items={visibleTitles}/>
      </main>
    </>
  );
}
