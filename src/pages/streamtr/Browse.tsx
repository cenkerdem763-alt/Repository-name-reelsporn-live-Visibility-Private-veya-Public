import { useEffect, useMemo, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { ContentCard } from "@/components/streamtr/ContentCard";
import { Seo } from "@/components/streamtr/Seo";
import { useAllTitles } from "@/hooks/useContent";
import { Button } from "@/components/ui/button";
import { getLikeCount, getViewCount } from "@/lib/engagement";

const labels: Record<string, string> = {
  turkce: "Türkçe Reels",
  amator: "Amatör Reels",
  trend: "Trend Reels",
  yeni: "Yeni 18+ Videolar",
  diziler: "Amatör Reels",
  filmler: "Türkçe Reels",
};
const PAGE_SIZE = 36;

const seoCopy: Record<string, { description: string; heading: string; paragraphs: string[] }> = {
  turkce: {
    description: "Türkçe olarak etiketlenen yetişkin videolarını, süreleri ve kaynak bilgileriyle inceleyin.",
    heading: "Türkçe video kataloğu",
    paragraphs: [
      "Bu bölümde Türkçe veya Turkish etiketi taşıyan video kayıtlarını bir araya getiriyoruz. Başlık ve etiketler video sağlayıcısından gelir; bunlar içeriğin dilini veya çekildiği ülkeyi kesin olarak doğrulamaz.",
      "İçerikleri kapak görseli, süre ve video detayları üzerinden karşılaştırabilirsiniz. Kaynakta kaldırılan ya da erişilemeyen videoların görünürlüğü değişebilir."
    ]
  },
  amator: {
    description: "Amatör olarak etiketlenen yetişkin videolarını diğer içeriklerden ayrı inceleyin.",
    heading: "Amatör video kategorisi",
    paragraphs: [
      "Amatör etiketi taşıyan videolar burada listelenir. Etiket sağlayıcı tarafından belirlenir; profesyonel yapım olup olmadığı bağımsız olarak doğrulanmış değildir.",
      "Bir videonun açıklaması yeterli değilse detay sayfasındaki kaynak bilgilerini kontrol edebilirsiniz. Rıza dışı özel görüntüler bu platformda kabul edilmez."
    ]
  },
  trend: {
    description: "Katalogda izlenme bilgileriyle öne çıkan videolara göz atın.",
    heading: "Öne çıkan videolar",
    paragraphs: [
      "Bu sayfa mevcut katalogdaki izlenme ve beğeni göstergelerini kullanarak videoları sıralar. Bu sayılar platform çapında bağımsız ve gerçek zamanlı bir popülerlik ölçümü değildir.",
      "Farklı kategoriler arasında geçiş yapabilir, ilgilendiğiniz videonun oynatıcı ve detay bilgilerine ulaşabilirsiniz."
    ]
  },
  yeni: {
    description: "Katalogda yakın zamanda listelenen videoları ve güncel kaynak kayıtlarını keşfedin.",
    heading: "Yeni listelenen videolar",
    paragraphs: [
      "Yeni videolar bölümü, mevcut kayıtlardaki tarih bilgilerine göre düzenlenir. Kaynak sağlayıcıdan gelen tarihler her zaman çekim tarihini ifade etmeyebilir.",
      "Güncel kayıtları keşfederken video detaylarını ve erişilebilirlik durumunu kontrol edebilirsiniz."
    ]
  }
};

function normalize(value: string) {
  return value.toLocaleLowerCase("tr");
}

function matchesAny(title: { title: string; genres: string[] }, words: string[]) {
  const haystack = normalize([title.title, ...title.genres].join(" "));
  return words.some((word) => haystack.includes(normalize(word)));
}

export default function Browse() {
  const kind = useLocation().pathname.replace("/", "") || "turkce";
  const label = labels[kind] ?? "Keşfet";
  const copy = seoCopy[kind] ?? seoCopy.turkce;
  const { data: titles = [] } = useAllTitles();
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
  const list = useMemo(() => {
    if (kind === "turkce" || kind === "filmler") {
      const filtered = titles.filter((title) => matchesAny(title, ["türkçe", "turkce", "turkish", "yerli"]));
      return filtered;
    }
    if (kind === "amator" || kind === "diziler") {
      const filtered = titles.filter((title) => matchesAny(title, ["amatör", "amator", "amateur"]));
      return filtered;
    }
    if (kind === "trend") return [...titles].sort((a, b) => getViewCount(b) - getViewCount(a) || getLikeCount(b) - getLikeCount(a));
    return [...titles].sort((a, b) => b.year - a.year);
  }, [kind, titles]);
  const visibleItems = list.slice(0, visibleCount);
  const description = copy.description;

  useEffect(() => {
    setVisibleCount(PAGE_SIZE);
  }, [kind]);

  return (
    <div className="min-h-screen bg-[linear-gradient(180deg,#080808_0%,#050505_42%,#020202_100%)] px-4 pb-20 pt-24 md:px-10">
      <Seo title={`${label} - ReelsPorn`} description={description} path={`/${kind}`} />
      <nav aria-label="Sayfa yolu" className="mb-5 flex flex-wrap items-center gap-2 text-xs text-zinc-400"><Link to="/" className="hover:text-white">Ana sayfa</Link><span>/</span><span className="text-zinc-200">{label}</span></nav>
      <div className="mb-8 border-b border-primary/20 pb-5">
        <p className="text-xs font-black uppercase text-primary">ReelsPorn kategori</p>
        <h1 className="mt-1 text-3xl font-black tracking-tight text-white md:text-4xl">{label}</h1>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-white/60">{description}</p>
        <p className="mt-3 text-xs text-zinc-500">{list.length.toLocaleString("tr-TR")} listelenen video</p>
      </div>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {visibleItems.map((t) => <ContentCard key={t.id} item={t} />)}
      </div>
      {list.length === 0 && <p className="rounded-xl border border-white/10 bg-white/[.03] p-6 text-sm text-zinc-400">Bu kategoride henüz eşleşen video bulunmuyor. <Link to="/turkce" className="font-semibold text-primary hover:underline">Türkçe video kataloğunu incele</Link>.</p>}
      <section className="mt-12 max-w-3xl space-y-4 rounded-2xl border border-white/10 bg-[#121216] p-6"><h2 className="text-lg font-bold">{copy.heading} hakkında</h2>{copy.paragraphs.map(p => <p key={p} className="text-sm leading-7 text-zinc-400">{p}</p>)}<div className="flex flex-wrap gap-3 border-t border-white/10 pt-4 text-xs font-semibold">{Object.entries(labels).filter(([key]) => ["turkce","amator","trend","yeni"].includes(key) && key !== kind).map(([key, value]) => <Link key={key} to={`/${key}`} className="rounded-full border border-white/10 px-3 py-2 text-zinc-300 hover:border-primary/40 hover:text-white">{value}</Link>)}</div></section>
      {visibleCount < list.length && (
        <div className="mt-10 flex justify-center">
          <Button variant="secondary" onClick={() => setVisibleCount((count) => count + PAGE_SIZE)}>
            Daha fazla göster
          </Button>
        </div>
      )}

    </div>
  );
}
