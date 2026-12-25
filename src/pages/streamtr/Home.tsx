import { useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { Eye, Heart, MoreVertical, Play, Search as SearchIcon, ThumbsUp } from "lucide-react";
import { ReelsFeed } from "@/components/streamtr/ReelsFeed";
import { useApp } from "@/contexts/AppContext";
import { Seo } from "@/components/streamtr/Seo";
import { ShareMenu } from "@/components/streamtr/ShareMenu";
import { VideoHoverPreview } from "@/components/streamtr/VideoHoverPreview";
import { useAllTitles } from "@/hooks/useContent";
import type { Title } from "@/data/content";
import { displayVideoTitle, displayVideoGenre } from "@/lib/videoLocale";
import { formatCompactCount, getLikeCount, getViewCount } from "@/lib/engagement";

const WEEKLY_BEST_CHIP = "Haftanın En İyileri";
const categoryChips = [WEEKLY_BEST_CHIP, "Türkçe Reels", "Amatör", "Trend Reels", "Yeni", "Popüler"];
const categoryDescriptions: Record<string, string> = {
  [WEEKLY_BEST_CHIP]: "Türkçe yetişkin video kataloğunda öne çıkan içerikleri keşfedin. İzlenme ve beğeni bilgilerine göre sıralanan videoları inceleyebilir, beğendiklerinizi listenize ekleyebilirsiniz.",
  "Türkçe Reels": "Türkçe olarak etiketlenmiş kısa video ve reels içeriklerini bir arada inceleyin. Mobil uyumlu oynatıcı ve video detay sayfalarıyla kataloğu keşfedin.",
  "Amatör": "Amatör olarak etiketlenen Türkçe yetişkin videolarını bu bölümde bulabilirsiniz. Başlıklara, video sürelerine ve içerik etiketlerine göz atın.",
  "Trend Reels": "Türkçe video kataloğundaki öne çıkan reels içeriklerini keşfedin. Popüler başlıkları inceleyip ilginizi çeken videolara geçebilirsiniz.",
  "Yeni": "Katalogda listelenen Türkçe yetişkin videolarını keşfedin. Yeni içerikler kaynak sağlayıcıdan geldikçe liste güncellenir.",
  "Popüler": "İzlenme verileriyle öne çıkan Türkçe yetişkin videolarını tek bir bölümde inceleyin. Beğendiğiniz içeriklere kolayca ulaşın.",
  "HD": "HD olarak etiketlenen içerikleri ve yüksek çözünürlüklü video seçeneklerini keşfedin. Görüntü kalitesi kaynak videoya ve oynatıcıya bağlıdır.",
  "Kısa Video": "Kısa videoları ve Türkçe reels içeriklerini keşfedin. Süre bilgilerini kontrol ederek izlemek istediğiniz videoyu seçin.",
  "Model": "Model etiketiyle ilişkili Türkçe yetişkin video başlıklarını bir arada inceleyin. Video detayları ve kategoriler arasında gezinin.",
  "Koleksiyon": "Türkçe yetişkin videoları farklı başlıklar ve etiketler üzerinden keşfedin. Favorilerinizi kaydedip koleksiyonunuzu oluşturun.",
};

const PAGE_SIZE = 24;

function normalizeChip(value: string) {
  return value.toLocaleLowerCase("tr");
}

function getItemsForChip(titles: Title[], chip: string) {
  const normalized = normalizeChip(chip);

  if (chip === WEEKLY_BEST_CHIP) {
    return [...titles].sort((a, b) => getViewCount(b) - getViewCount(a) || getLikeCount(b) - getLikeCount(a));
  }
  if (chip === "Yeni") return [...titles].sort((a, b) => b.year - a.year);
  if (chip === "Popüler") return [...titles].sort((a, b) => getViewCount(b) - getViewCount(a));
  if (chip === "Trend Reels") return [...titles].sort((a, b) => getViewCount(b) - getViewCount(a) || getLikeCount(b) - getLikeCount(a));

  const filtered = titles.filter((item) =>
    item.genres.some((genre) => normalizeChip(genre).includes(normalized)) ||
    normalizeChip(item.rating).includes(normalized) ||
    normalizeChip(item.title).includes(normalized)
  );

  return filtered;
}

function VideoTile({ item, onArtworkError }: { item: Title; onArtworkError: (id: string) => void }) {
  const { favorites, likedTitles, toggleFavorite, toggleLike } = useApp();
  const image = item.backdrop || item.poster || "/placeholder.svg";
  const hasImage = image !== "/placeholder.svg";
  const [previewing, setPreviewing] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const fav = favorites.includes(item.id);
  const liked = likedTitles.includes(item.id);
  const shareUrl = typeof window === "undefined" ? `/icerik/${item.id}` : `${window.location.origin}/icerik/${item.id}`;
  const duration = item.duration && item.duration !== "Video" ? item.duration : undefined;
  const primaryGenre = item.genres.find(Boolean) || "Video";

  return (
    <article
      className="group relative min-w-0 rounded-2xl border border-white/[0.07] bg-[#111115] p-1.5 shadow-[0_6px_26px_rgba(0,0,0,0.18)] transition-all duration-300 hover:-translate-y-1 hover:border-white/[0.17] hover:bg-[#18181e] hover:shadow-[0_16px_36px_rgba(0,0,0,.34)] focus-within:border-primary/50 sm:p-2"
      onMouseEnter={() => setPreviewing(true)}
      onMouseLeave={() => setPreviewing(false)}
      onFocus={() => setPreviewing(true)}
      onBlur={() => setPreviewing(false)}
    >
      <Link to={`/icerik/${item.id}`} className="block rounded-xl outline-offset-4 focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary" aria-label={`${item.title} videosunu aç`}>
        <div className="relative aspect-video overflow-hidden rounded-xl bg-[#09090c]">
          {hasImage ? (
            <img src={image} alt={item.title} loading="lazy" decoding="async" onError={() => onArtworkError(item.id)} className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.055]" />
          ) : (
            <div className="absolute inset-0 grid place-items-center bg-[radial-gradient(ellipse_at_50%_20%,rgba(244,23,77,.16),transparent_65%),#09090c]">
              <Play className="h-10 w-10 text-white/30" />
            </div>
          )}
          <VideoHoverPreview item={item} active={previewing} />
          <div className="pointer-events-none absolute inset-0 z-20 bg-gradient-to-t from-black/75 via-transparent to-black/30" />
          <div className="pointer-events-none absolute left-2.5 top-2.5 z-30 flex items-center gap-1.5">
            <span className="rounded-md border border-white/15 bg-black/70 px-2 py-1 text-[10px] font-extrabold tracking-[0.08em] text-white backdrop-blur-md">18+</span>
          </div>
          {duration && <span className="pointer-events-none absolute bottom-2.5 right-2.5 z-30 rounded-md bg-black/85 px-2 py-1 text-[11px] font-bold tabular-nums text-white shadow-sm">{duration}</span>}
          <div className="pointer-events-none absolute inset-0 z-30 grid place-items-center">
            <span className="grid h-12 w-12 translate-y-1 place-items-center rounded-full border border-white/25 bg-black/45 text-white opacity-0 shadow-[0_12px_34px_rgba(0,0,0,.3)] backdrop-blur-md transition-all duration-200 group-hover:translate-y-0 group-hover:scale-110 group-hover:bg-primary group-hover:opacity-100 group-focus-within:translate-y-0 group-focus-within:opacity-100">
              <Play className="ml-0.5 h-5 w-5 fill-current" />
            </span>
          </div>
        </div>
      </Link>
      <div className="px-1.5 pb-2 pt-3 sm:px-2">
        <div className="flex min-w-0 items-start gap-2">
          <div className="min-w-0 flex-1">
            <Link to={`/icerik/${item.id}`} className="line-clamp-2 min-h-[2.65rem] text-[14px] font-semibold leading-[1.35rem] tracking-[-.01em] text-zinc-100 transition-colors hover:text-white focus-visible:text-primary" title={displayVideoTitle(item)}>
              {displayVideoTitle(item)}
            </Link>
            <div className="mt-2 flex min-w-0 items-center gap-2 text-[11px] font-medium text-zinc-400">
              <span className="max-w-[45%] truncate rounded-md bg-white/[.065] px-2 py-1 text-zinc-300">{displayVideoGenre(primaryGenre)}</span>
              <span className="ml-auto inline-flex shrink-0 items-center gap-1"><Eye className="h-3.5 w-3.5" />{formatCompactCount(getViewCount(item))}</span>
              <span className="inline-flex shrink-0 items-center gap-1"><ThumbsUp className="h-3.5 w-3.5" />{formatCompactCount(getLikeCount(item, liked))}</span>
            </div>
          </div>
          <div className="relative shrink-0">
            <button type="button" onClick={() => setMenuOpen(open => !open)} aria-label="Video seçenekleri" aria-expanded={menuOpen} className="grid h-9 w-9 place-items-center rounded-lg text-zinc-400 transition-colors hover:bg-white/10 hover:text-white">
              <MoreVertical className="h-[18px] w-[18px]" />
            </button>
            {menuOpen && (
              <div className="absolute right-0 top-10 z-50 w-48 overflow-hidden rounded-xl border border-white/15 bg-[#202026] p-1.5 text-sm shadow-[0_18px_46px_rgba(0,0,0,.6)]">
                <Link to={`/izle/${item.id}`} onClick={() => setMenuOpen(false)} className="flex items-center gap-2 rounded-lg px-3 py-2.5 text-zinc-100 hover:bg-white/10"><Play className="h-4 w-4" />İzle</Link>
                <button type="button" onClick={() => { toggleFavorite(item.id); setMenuOpen(false); }} className="flex w-full items-center gap-2 rounded-lg px-3 py-2.5 text-left text-zinc-100 hover:bg-white/10"><Heart className={`h-4 w-4 ${fav ? "fill-primary text-primary" : ""}`} />{fav ? "Favoriden çıkar" : "Favoriye ekle"}</button>
                <button type="button" onClick={() => { toggleLike(item.id); setMenuOpen(false); }} className="flex w-full items-center gap-2 rounded-lg px-3 py-2.5 text-left text-zinc-100 hover:bg-white/10"><ThumbsUp className={`h-4 w-4 ${liked ? "fill-primary text-primary" : ""}`} />{liked ? "Beğeniyi kaldır" : "Beğen"}</button>
                <ShareMenu title={displayVideoTitle(item)} url={shareUrl} variant="menu-item" onShared={() => setMenuOpen(false)} />
              </div>
            )}
          </div>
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
  const [apiPages, setApiPages] = useState(1);
  const { data: titles = [], isFetching: loadingMore, isError: catalogueError } = useAllTitles({ apiPages });
  const [searchParams, setSearchParams] = useSearchParams();
  const [selectedChip, setSelectedChip] = useState(categoryChips[0]);
  const [failedArtworkIds, setFailedArtworkIds] = useState<Set<string>>(() => new Set());
  const visibleTitles = titles.filter((title) => !failedArtworkIds.has(title.id));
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

  const hideBrokenArtwork = (id: string) => {
    setFailedArtworkIds((current) => {
      if (current.has(id)) return current;
      const next = new Set(current);
      next.add(id);
      return next;
    });
  };

  return (
    <>
      <Seo
        title="ReelsPorn | 18+ İçerik Kataloğu"
        description="ReelsPorn'un 18+ içerik kataloğu, yayın ilkeleri, gizlilik ve içerik kaldırma bilgileri."
        path="/"
      />
      <ReelsFeed items={visibleTitles} canLoadMore={apiPages < 40} loadingMore={loadingMore} onLoadMore={() => setApiPages(p => Math.min(40, p + 1))} />
      <main className="hidden min-h-screen bg-[linear-gradient(180deg,#080808_0%,#050505_44%,#020202_100%)] pb-20 md:block">
      <section className="border-b border-white/[.08] bg-[radial-gradient(ellipse_at_52%_-15%,rgba(244,33,78,.13),transparent_65%),#08080a] px-4 pb-5 pt-24 md:px-8">
        <div className="mx-auto max-w-[1480px]">
          <div className="mb-6 flex items-end justify-between gap-4">
            <div className="min-w-0">
              <p className="mb-2 text-[11px] font-extrabold uppercase tracking-[.2em] text-primary">ReelsPorn • 18+</p>
              <h1 className="text-[32px] font-black leading-tight tracking-tight text-white md:text-[42px]">18+ İçerik Kataloğu</h1>
              <p className="mt-2 text-sm leading-6 text-zinc-400">Türkçe etiketli yetişkin video kataloğunu keşfet.</p>
            </div>
            <Link to="/yasal-uyari" className="hidden shrink-0 text-xs font-semibold text-zinc-500 transition hover:text-white lg:block">Yasal uyarı</Link>
          </div>
          <form onSubmit={(event) => { event.preventDefault(); navigate(query.trim() ? `/ara?q=${encodeURIComponent(query.trim())}` : "/ara"); }} role="search" className="relative max-w-[1050px]">
            <SearchIcon aria-hidden="true" className="pointer-events-none absolute left-5 top-1/2 h-5 w-5 -translate-y-1/2 text-zinc-500" />
            <input type="search" value={query} onChange={event => setQuery(event.target.value)} aria-label="Videolarda ara" placeholder="Video, kategori veya başlık ara..." className="h-14 w-full rounded-2xl border border-white/15 bg-[#17171c] pl-14 pr-24 text-[15px] text-white shadow-[0_14px_38px_rgba(0,0,0,.20)] outline-none transition placeholder:text-zinc-500 focus:border-primary/70 focus:ring-2 focus:ring-primary/15" />
            <button type="submit" className="absolute right-1.5 top-1/2 h-11 -translate-y-1/2 rounded-xl bg-primary px-5 text-sm font-extrabold text-white transition hover:brightness-110">Ara</button>
          </form>
          <nav aria-label="Video filtreleri" className="mt-5 flex max-w-full gap-2 overflow-x-auto pb-1 scrollbar-hide">
            {categoryChips.map(chip => (
              <button key={chip} type="button" aria-pressed={selectedChip === chip} onClick={() => { setSelectedChip(chip); setSearchParams({}); }} className={`h-10 shrink-0 rounded-xl border px-4 text-xs font-bold transition md:text-sm ${selectedChip === chip ? "border-primary bg-primary text-white shadow-[0_8px_22px_rgba(244,33,78,.2)]" : "border-white/10 bg-white/[.055] text-zinc-300 hover:border-white/25 hover:bg-white/10 hover:text-white"}`}>{chip}</button>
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
            <VideoTile key={item.id} item={item} onArtworkError={hideBrokenArtwork} />
          ))}
        </section>

        {!pageItems.length && (
          <section className="flex min-h-44 items-center justify-center rounded-lg border border-white/10 bg-white/[0.025] px-5 text-center">
            <p className="text-sm text-white/60">Bu kategoride henüz video yok.</p>
          </section>
        )}

        {apiPages < 40 && (
          <div className="mt-8 flex flex-col items-center gap-3">
            <button
              type="button"
              disabled={loadingMore}
              onClick={() => setApiPages(pages => pages + 1)}
              className="rounded-xl bg-primary px-7 py-3.5 text-sm font-extrabold text-white shadow-[0_10px_28px_rgba(244,33,78,.16)] transition hover:brightness-110 disabled:opacity-60"
            >
              {loadingMore ? "Yeni videolar yükleniyor..." : "Daha fazla video yükle"}
            </button>
            {catalogueError && <p className="text-sm text-red-400">Yeni videolar alınamadı. Tekrar deneyin.</p>}
          </div>
        )}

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
                        ? "bg-primary/90 text-primary-foreground shadow-[0_12px_32px_rgba(255,23,77,0.18)]"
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
        <section aria-labelledby="turk-ifsa-bilgi" className="mt-5 rounded-2xl border border-white/10 bg-[#111115] p-5 md:p-7">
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
      </main>
    </>
  );
}
