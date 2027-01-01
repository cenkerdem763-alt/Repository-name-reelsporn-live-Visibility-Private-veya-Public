import { ExternalLink, FolderOpen, Image as ImageIcon, Video } from "lucide-react";
import { Seo } from "@/components/streamtr/Seo";
import { useArchives, type ArchiveItem } from "@/hooks/useArchives";

const SITE_URL = "https://www.reelsporn.live";

function ArchiveCard({ item }: { item: ArchiveItem }) {
  const date = item.createdAt
    ? new Date(item.createdAt).toLocaleDateString("tr-TR", { day: "numeric", month: "long", year: "numeric" })
    : "";

  return (
    <article className="group flex min-w-0 flex-col overflow-hidden rounded-2xl border border-white/[0.08] bg-[#110e19] shadow-[0_8px_30px_rgba(0,0,0,0.22)] transition duration-300 hover:-translate-y-1 hover:border-primary/40 hover:bg-[#181324]">
      <div className="relative aspect-[4/3] overflow-hidden bg-[#0a080f]">
        {item.cover ? (
          <img
            src={item.cover}
            alt={item.title}
            loading="lazy"
            className="h-full w-full object-cover transition duration-500 group-hover:scale-[1.03]"
          />
        ) : (
          <div className="grid h-full w-full place-items-center bg-[radial-gradient(circle_at_50%_35%,rgba(121,83,185,.25),transparent_65%)] text-primary/70">
            <FolderOpen className="h-14 w-14" />
          </div>
        )}
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-transparent" />
        <span className="absolute bottom-3 left-3 rounded-full border border-white/20 bg-black/60 px-3 py-1 text-[11px] font-bold text-white backdrop-blur-md">
          Arşiv
        </span>
      </div>
      <div className="flex min-w-0 flex-1 flex-col gap-3 p-4">
        <h2 className="line-clamp-2 text-base font-bold leading-6 text-zinc-100" title={item.title}>
          {item.title}
        </h2>
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-zinc-400">
          <span className="inline-flex items-center gap-1"><ImageIcon className="h-3.5 w-3.5 text-primary" />{item.photos} fotoğraf</span>
          <span className="inline-flex items-center gap-1"><Video className="h-3.5 w-3.5 text-primary" />{item.videos} video</span>
          {date && <span className="ml-auto text-zinc-500">{date}</span>}
        </div>
        <a
          href={item.url}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-auto inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-primary px-4 text-sm font-bold text-white transition hover:brightness-110"
        >
          Arşivi aç <ExternalLink className="h-4 w-4" />
        </a>
      </div>
    </article>
  );
}

export default function Archives() {
  const { data: archives = [], isFetching, isError } = useArchives();
  const cover = archives.find((item) => item.cover)?.cover ?? "/content/hero-1.jpg";
  const path = `${SITE_URL}/arsivler`;
  const description = `ReelsPorn'da yayınlanan ${archives.length || ""} fotoğraf ve video arşivini kapaklarıyla incele, GoFile klasöründen aç.`;
  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "CollectionPage",
        name: "Arşivler | ReelsPorn",
        description,
        url: path,
        mainEntity: {
          "@type": "ItemList",
          numberOfItems: archives.length,
          itemListElement: archives.slice(0, 24).map((item, index) => ({
            "@type": "ListItem",
            position: index + 1,
            name: item.title,
            url: item.url,
          })),
        },
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Ana sayfa", item: SITE_URL },
          { "@type": "ListItem", position: 2, name: "Arşivler", item: path },
        ],
      },
    ],
  };

  return (
    <>
      <Seo
        title="Arşivler | ReelsPorn"
        description={description}
        keywords="Türkçe video arşivi, fotoğraf arşivi, GoFile arşiv, ReelsPorn"
        path="/arsivler"
        image={cover}
        jsonLd={jsonLd}
        robots={archives.length ? "index,follow" : "noindex,follow"}
      />
      <div className="min-h-screen bg-[linear-gradient(180deg,#0c0912_0%,#08060d_55%,#060509_100%)] pb-16 pt-24 md:px-8 md:pt-28">
        <div className="mx-auto max-w-[1480px] px-4 md:px-0">
          <header className="mb-8 border-b border-white/[0.08] pb-6">
            <p className="mb-2 text-[11px] font-extrabold uppercase tracking-[.2em] text-primary">ReelsPorn • 18+</p>
            <h1 className="text-[30px] font-black leading-tight tracking-tight text-white md:text-[40px]">Arşivler</h1>
            <p className="mt-2 max-w-3xl text-sm leading-6 text-zinc-400">
              Yayındaki fotoğraf ve video arşivlerini kapaklarıyla incele; seçtiğin arşivi GoFile klasöründe aç.
            </p>
          </header>

          {isError && <p className="mb-6 rounded-xl border border-red-500/25 bg-red-500/10 px-4 py-3 text-sm text-red-300">Arşivler yüklenemedi. Sayfayı yenileyin.</p>}

          <section className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {archives.map((item) => <ArchiveCard key={item.id} item={item} />)}
          </section>

          {!archives.length && !isFetching && !isError && (
            <section className="grid min-h-44 place-items-center rounded-2xl border border-white/10 bg-white/[0.025] px-5 text-center">
              <p className="text-sm text-zinc-400">Henüz yayınlanmış arşiv yok.</p>
            </section>
          )}

          <section className="mt-12 border-t border-white/10 pt-7" aria-label="Arşivler hakkında">
            <h2 className="text-lg font-bold text-white">Arşiv koleksiyonu hakkında</h2>
            <p className="mt-3 max-w-4xl text-sm leading-7 text-zinc-400">
              Bu sayfada yalnızca yönetim panelinden siteye yayınlanan arşiv kayıtları listelenir. Her kartta arşiv başlığı, kapak görseli, fotoğraf ve video sayısı bulunur; bağlantı ilgili GoFile klasörüne yönlendirir.
            </p>
          </section>
        </div>
      </div>
    </>
  );
}
