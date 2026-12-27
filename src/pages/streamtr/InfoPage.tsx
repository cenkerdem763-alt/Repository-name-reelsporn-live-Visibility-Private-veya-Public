import { Link, useLocation } from "react-router-dom";
import { ArrowLeft, Mail } from "lucide-react";
import { Seo } from "@/components/streamtr/Seo";
import { CONTACT_EMAIL } from "@/lib/contact";

const pages = {
  "reklam-iletisim": {
    title: "Reklam ve İletişim",
    description: "Türkçe reels ve 18+ trafik odaklı reklam iş birlikleri için bize ulaşabilirsin.",
    sections: [
      {
        title: "Reklam Alanları",
        body: "Video detay sayfası, ana sayfa ve kategori akışlarında yetişkin trafik odaklı reklam yerleşimleri hazırlanabilir.",
      },
      {
        title: "İletişim",
        body: "Reklam, iş birliği, teknik destek, şikâyet ve içerik kaldırma talepleriniz için e-posta üzerinden ulaşabilirsiniz.",
      },
    ],
    cta: CONTACT_EMAIL,
  },
  hakkimizda: {
    title: "Hakkımızda",
    description: "ReelsPorn, Türk porno ve Türkçe reels kategorileri için mobil öncelikli 18+ video keşif platformudur; rıza dışı Türk ifşa içeriklerini desteklemez.",
    sections: [
      {
        title: "Platform",
        body: "Amacımız Türkçe 18+ videoları sade, hızlı ve mobil öncelikli bir keşif deneyimiyle sunmak.",
      },
      {
        title: "Deneyim",
        body: "Reels akışı, kategori filtreleri ve detay sayfaları yetişkin kullanıcıların hızlı keşif alışkanlığına göre tasarlanır.",
      },
      {
        title: "İçerik İlkesi",
        body: "Platform yalnızca 18+ ve rızaya dayalı yetişkin içerik anlayışıyla ilerler; rıza dışı veya mahremiyet ihlali içeren içerikler desteklenmez.",
      },
      {
        title: "Türk Porno ve Türkçe Video Kategorileri",
        body: "Türk porno, Türkçe reels ve amatör video aramaları farklı kategori tercihlerine işaret eder. ReelsPorn, yayınlanmasına izin verilen yetişkin içeriklerini Türkçe başlıklar ve anlaşılır kategorilerle sunmayı hedefler.",
      },
      {
        title: "Türk İfşa Aramaları ve Yayın İlkesi",
        body: "Türk ifşa ifadesi internette özel görüntülerin izinsiz paylaşılmasıyla ilişkilendirilebilir. Bir görüntünün internette bulunması yayımlama izni olduğu anlamına gelmez. ReelsPorn, sızdırılmış özel görüntüleri ve rıza dışı paylaşımları kabul etmez; bu tür aramaları izinli yetişkin içeriklerinden ayrı değerlendirir.",
      },
    ],
  },
  gizlilik: {
    title: "Gizlilik",
    description: "18+ video deneyiminde kullanıcı gizliliğini korumak ve siteyi güvenli tutmak için temel veri ilkelerimizi özetliyoruz.",
    sections: [
      {
        title: "Veri Kullanımı",
        body: "Site deneyimini geliştirmek, oturum yönetimi sağlamak ve temel güvenlik kontrollerini yürütmek için gerekli veriler işlenebilir.",
      },
      {
        title: "Üçüncü Taraflar",
        body: "Yayın hizmeti sağlayıcıları ve analiz araçları kendi gizlilik politikalarına göre veri işleyebilir.",
      },
      {
        title: "Özel Görüntüler ve Mahremiyet",
        body: "İzinsiz yayımlanan özel görüntüler, Türk ifşa olarak anılan sızıntılar ve kimliği belirlenebilen kişilerin rızası dışındaki içerikler platformda yer almamalıdır. Hak ve mahremiyet ihlali bildirimleri değerlendirilir.",
      },
    ],
  },
} as const;

type PageKey = keyof typeof pages;

export default function InfoPage() {
  const { pathname } = useLocation();
  const candidate = pathname.split("/").filter(Boolean)[0] || "hakkimizda";
  const slug: PageKey = Object.prototype.hasOwnProperty.call(pages, candidate)
    ? (candidate as PageKey)
    : "hakkimizda";
  const page = pages[slug];

  return (
    <main className="min-h-screen bg-[linear-gradient(180deg,hsl(var(--background)),hsl(256_23%_9%))] px-4 pb-20 pt-24 md:px-10">
      <Seo title={`${page.title} - ReelsPorn`} description={page.description} path={`/${slug}`} />
      <section className="mx-auto max-w-3xl">
        <Link to="/" className="mb-8 inline-flex items-center gap-2 text-sm font-semibold text-muted-foreground transition hover:text-foreground">
          <ArrowLeft className="h-4 w-4" />
          Ana sayfa
        </Link>

        <div className="border-b border-white/10 pb-8">
          <h1 className="text-3xl font-extrabold tracking-normal md:text-5xl">{page.title}</h1>
          <p className="mt-4 max-w-2xl text-base leading-7 text-muted-foreground md:text-lg">
            {page.description}
          </p>
        </div>

        <div className="mt-8 space-y-7">
          {page.sections.map((section) => (
            <section key={section.title}>
              <h2 className="text-lg font-extrabold">{section.title}</h2>
              <p className="mt-2 leading-7 text-muted-foreground">{section.body}</p>
            </section>
          ))}
        </div>

        {"cta" in page && (
          <a
            href={`mailto:${page.cta}`}
            className="mt-10 inline-flex items-center gap-2 rounded-md bg-primary px-5 py-3 text-sm font-bold text-primary-foreground transition hover:bg-primary/90"
          >
            <Mail className="h-4 w-4" />
            {page.cta}
          </a>
        )}
      </section>
    </main>
  );
}
