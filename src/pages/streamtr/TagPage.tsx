import { videoPath } from "@/lib/videoUrl";
import { useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { ContentCard } from "@/components/streamtr/ContentCard";
import { Seo } from "@/components/streamtr/Seo";
import { useAllTitles } from "@/hooks/useContent";
import { compareNewest, isCatalogueDiscoverable } from "@/lib/catalogueMetadata";
import { displayVideoGenre } from "@/lib/videoLocale";
import { itemTagSlugs, tagLabelFromSlug, tagSlug } from "@/lib/tagSlug";

const SITE_URL = (import.meta.env.VITE_SITE_URL || "https://www.reelsporn.live").replace(/\/$/, "");
const PAGE_SIZE = 36;

export default function TagPage() {
  const { slug = "" } = useParams();
  const normalized = tagSlug(decodeURIComponent(slug));
  const { data: catalogue = [] } = useAllTitles();
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);

  const allTitles = useMemo(() => catalogue.filter(isCatalogueDiscoverable), [catalogue]);
  const list = useMemo(
    () => allTitles.filter((item) => itemTagSlugs(item).includes(normalized)).sort(compareNewest),
    [allTitles, normalized],
  );
  const label = useMemo(() => {
    for (const item of allTitles) {
      for (const genre of item.genres || []) {
        if (genre.split(/[\s,#]+/).some((token) => tagSlug(token) === normalized)) return displayVideoGenre(genre.trim());
      }
    }
    return tagLabelFromSlug(normalized);
  }, [allTitles, normalized]);

  const popularTags = useMemo(() => {
    const counts = new Map<string, number>();
    for (const item of allTitles) for (const slug of itemTagSlugs(item)) counts.set(slug, (counts.get(slug) || 0) + 1);
    return [...counts.entries()].filter(([tag]) => tag !== normalized).sort((a, b) => b[1] - a[1]).slice(0, 12);
  }, [allTitles, normalized]);

  const path = `/etiket/${normalized}`;
  const title = `#${label} videoları izle - ReelsPorn`;
  const description = `#${label} etiketli Türkçe 18+ videolarını kapaklarıyla birlikte ReelsPorn'da keşfet. Güncel ${label} içeriklerini hızlı izle.`;
  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "CollectionPage",
        name: title,
        description,
        url: `${SITE_URL}${path}`,
        mainEntity: {
          "@type": "ItemList",
          numberOfItems: list.length,
          itemListElement: list.slice(0, 24).map((item, index) => ({
            "@type": "ListItem",
            position: index + 1,
            url: `${SITE_URL}${videoPath(item)}`,
            name: item.title,
          })),
        },
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Ana sayfa", item: SITE_URL },
          { "@type": "ListItem", position: 2, name: `#${label} videoları`, item: `${SITE_URL}${path}` },
        ],
      },
    ],
  };

  const visibleItems = list.slice(0, visibleCount);

  return (
    <div className="min-h-screen bg-[linear-gradient(180deg,#080808_0%,#050505_42%,#020202_100%)] px-4 pb-20 pt-24 md:px-10">
      <Seo
        title={title}
        description={description}
        keywords={[label, `${label} videoları`, "Türkçe reels video", "ReelsPorn"].join(", ")}
        path={path}
        image={list[0]?.backdrop || list[0]?.poster}
        robots={list.length ? "index,follow" : "noindex,follow"}
        jsonLd={jsonLd}
      />
      <nav aria-label="Sayfa yolu" className="mb-5 flex flex-wrap items-center gap-2 text-xs text-zinc-400">
        <Link to="/" className="hover:text-white">Ana sayfa</Link><span>/</span>
        <Link to="/yeni" className="hover:text-white">Videolar</Link><span>/</span>
        <span className="text-zinc-200">#{label}</span>
      </nav>
      <div className="mb-8 border-b border-primary/20 pb-5">
        <p className="text-xs font-black uppercase text-primary">ReelsPorn etiketi</p>
        <h1 className="mt-1 text-3xl font-black tracking-tight text-white md:text-4xl">#{label} videoları</h1>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-white/60">{description}</p>
        <p className="mt-3 text-xs text-zinc-500">{list.length.toLocaleString("tr-TR")} listelenen video</p>
      </div>

      {visibleItems.length > 0 ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {visibleItems.map((item) => <ContentCard key={item.id} item={item} />)}
        </div>
      ) : (
        <p className="rounded-xl border border-white/10 bg-white/[.03] p-6 text-sm text-zinc-400">
          Bu etikette henüz eşleşen video bulunmuyor. <Link to="/yeni" className="font-semibold text-primary hover:underline">Yeni videolara göz at</Link>.
        </p>
      )}

      {visibleCount < list.length && (
        <div className="mt-10 flex justify-center">
          <Button variant="secondary" onClick={() => setVisibleCount((count) => count + PAGE_SIZE)}>Daha fazla göster</Button>
        </div>
      )}

      <section className="mt-12 max-w-3xl space-y-4 rounded-2xl border border-white/10 bg-[#110e19] p-6">
        <h2 className="text-lg font-bold">#{label} etiketi hakkında</h2>
        <p className="text-sm leading-7 text-zinc-400">
          Bu sayfada #{label} etiketiyle listelenen 18+ videolar yer alır. Etiketler içerik sağlayıcısından veya yükleme sırasında girilen açıklamalardan gelir; videonun içeriğini bağımsız olarak doğrulama garantisi vermez.
        </p>
        <p className="text-sm leading-7 text-zinc-400">
          Rıza dışı özel görüntüler platformda kabul edilmez; kaldırma talepleri için <Link to="/yasal-uyari" className="text-primary hover:underline">yasal uyarı ve iletişim sayfasını</Link> kullanabilirsiniz.
        </p>
        {popularTags.length > 0 && (
          <div className="flex flex-wrap gap-2 border-t border-white/10 pt-4">
            {popularTags.map(([tag, count]) => (
              <Link key={tag} to={`/etiket/${tag}`} className="rounded-full border border-white/10 px-3 py-1.5 text-xs font-semibold text-zinc-300 transition hover:border-primary/50 hover:text-white">
                #{tagLabelFromSlug(tag)} <span className="text-zinc-500">{count}</span>
              </Link>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
