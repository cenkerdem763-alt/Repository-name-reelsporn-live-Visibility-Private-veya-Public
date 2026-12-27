import { useEffect } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { ArrowLeft, Mail, ShieldAlert, ShieldCheck } from "lucide-react";
import { Seo } from "@/components/streamtr/Seo";
import { CONTACT_EMAIL } from "@/lib/contact";

const sections = [
  {
    heading: "1. Genel Bilgiler",
    paragraphs: [
      "ReelsPorn, yalnızca yetişkinlere (18+) yönelik video içeriklerini keşfetmeye ve üçüncü taraf kaynaklardan izlemeye yönelik bir platform olarak tasarlanmıştır. 18 yaşından küçük kişilerin siteyi kullanması yasaktır.",
      "Üçüncü taraf sağlayıcılara ait başlık, görsel, etiket ve oynatıcı bağlantıları görüntülenebilir. Bir içeriğin internette erişilebilir olması, o içeriğin paylaşımı için rıza veya telif izni bulunduğu anlamına gelmez.",
    ],
  },
  {
    heading: "2. İçerik ve Hak Sahipliği",
    paragraphs: [
      "Video ve görseller üzerindeki haklar ilgili hak sahiplerine aittir. Üçüncü taraf içeriklerinin doğruluğu, hukuka uygunluğu, yaş doğrulaması veya paylaşım izni yalnızca bir etiket üzerinden teyit edilemez.",
      "İzinsiz paylaşılan özel görüntüler, gizli çekimler, intikam pornografisi, kişisel verilerin ifşası ve mahremiyet ihlali içeren içerikler kesinlikle kabul edilmez. Reşit olmayan kişileri içeren cinsel içeriklere, sömürüye ve cinsel şiddete yer verilmez.",
      "Kullanıcılardan kişilerin gerçek isimlerini, adreslerini, telefonlarını veya başka özel bilgilerini yayımlamamaları beklenir.",
    ],
  },
  {
    heading: "3. \"İfşa\" İfadesi",
    paragraphs: [
      "Sitedeki \"ifşa\" sözcüğü yalnızca bazı arama ve kategori ifadelerinde kullanılabilir. Bu kullanım, rıza dışı görüntülerin yayımlanmasının kabul edildiği veya meşru olduğu anlamına gelmez.",
      "Mahremiyeti ihlal eden, izin alınmadan yayımlanan ya da kaldırılması talep edilen içerikler hakkında bildirim yapılabilir.",
    ],
  },
  {
    heading: "4. Kullanım ve Üçüncü Taraflar",
    paragraphs: [
      "İçeriklerin bir kısmı üçüncü taraf oynatıcılar üzerinden açılabilir. Bu hizmetlerin kendi kullanım koşulları ve gizlilik politikaları geçerli olabilir.",
      "Yasa dışı içeriklerin yaygınlaştırılması, kişisel verilerin kötüye kullanılması veya başka kişilerin haklarını ihlal eden kullanım yasaktır. Site, her içeriğin kesintisiz erişilebilirliğini taahhüt etmez.",
    ],
  },
  {
    heading: "5. İçerik Kaldırma ve Şikâyet",
    paragraphs: [
      "Hak sahibi, görüntüde yer alan kişi, yasal temsilci veya yetkili makam; telif hakkı, mahremiyet, rıza, kişisel veri veya başka bir hak ihlaline ilişkin bildirimde bulunabilir.",
      "Bildirimde ilgili sayfanın bağlantısının, ihlal gerekçesinin ve dönüş yapılabilecek bir iletişim bilgisinin bulunması incelemeyi kolaylaştırır. Gereksiz kimlik belgeleri veya mahrem görüntüler göndermeyiniz.",
      "Bildirimler öncelikle güvenlik ve hak ihlali riski dikkate alınarak değerlendirilir; gerekli durumlarda ilgili içeriğe erişim kısıtlanır veya kaldırılır ve üçüncü taraf kaynağa bildirim yapılabilir. Acil güvenlik ve çocuk istismarı bildirimlerinde yetkili makamlara başvurulmalıdır.",
    ],
  },
  {
    heading: "6. Ebeveyn Kontrolü",
    paragraphs: [
      "Bu hizmet yetişkinlere yöneliktir. Ebeveyn ve bakım verenlerin yaşa uygun cihaz, tarayıcı ve ağ filtrelerini kullanmaları tavsiye edilir. 18 yaşından küçük kişiler içeriğe erişmemelidir.",
    ],
  },
  {
    heading: "7. Mevzuat",
    paragraphs: [
      "5651 sayılı Kanun dâhil uygulanabilir mevzuat ve yetkili makam kararları dikkate alınır. Sitenin mevzuattaki hizmet sağlayıcı statüsü, somut faaliyetlere göre belirlenir. Bu sayfa herhangi bir hukuki sorumluluktan otomatik muafiyet iddiası içermez.",
      "Bu metin genel bilgilendirme amaçlıdır; hukuki danışmanlık yerine geçmez.",
    ],
  },
];

export default function LegalNotice() {
  const [params] = useSearchParams();
  const video = params.get("video");
  const videoUrl = video && video.length <= 200 ? `https://www.reelsporn.live/icerik/${encodeURIComponent(video)}` : "";
  const body = videoUrl ? `İlgili sayfa: ${videoUrl}\nBildirim gerekçesi: \n\nLütfen mahrem görüntü veya kişisel belge eklemeyin.` : "";
  useEffect(() => {
    if (videoUrl) document.getElementById("bildirim")?.scrollIntoView({ block: "start" });
  }, [videoUrl]);
  return (
    <main className="min-h-screen bg-[linear-gradient(170deg,#151015,#09090b_38%,#050505)] px-4 pb-20 pt-24 text-white md:px-8">
      <Seo title="Yasal Uyarı ve İçerik Kaldırma | ReelsPorn" description="ReelsPorn 18+ kullanım koşulları, içerik politikası, mahremiyet ve telif hakkı bildirimleri ile içerik kaldırma prosedürü." path="/yasal-uyari" />
      <div className="mx-auto max-w-4xl">
        <Link to="/" className="mb-8 inline-flex items-center gap-2 text-sm text-zinc-400 hover:text-white"><ArrowLeft className="h-4 w-4" /> Ana sayfaya dön</Link>
        <div className="rounded-3xl border border-white/10 bg-[#131318] px-6 py-8 shadow-[0_24px_70px_rgba(0,0,0,.3)] md:px-10 md:py-10">
          <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-primary/30 bg-primary/10 px-3 py-1.5 text-xs font-bold tracking-wider text-primary"><ShieldCheck className="h-4 w-4" /> 18+ · İçerik politikası</div>
          <h1 className="text-3xl font-black tracking-tight md:text-5xl">Yasal Uyarı</h1>
          <p className="mt-4 max-w-2xl leading-7 text-zinc-400">Kullanım şartları, içerik ilkeleri ve hak ihlali bildirimleri hakkında bilgilendirme.</p>
          <div className="mt-7 rounded-xl border border-rose-400/20 bg-rose-400/[.06] p-4 text-sm leading-6 text-zinc-200">
            <ShieldAlert className="mr-2 inline-block h-5 w-5 text-rose-400" />
            Rıza dışı özel görüntülere, gizli çekimlere, çocukların cinsel istismarına ve mahremiyet ihlallerine kesinlikle izin verilmez.
          </div>
          <div className="mt-9 space-y-9">
            {sections.map(section => (
              <section key={section.heading} className="border-t border-white/10 pt-7">
                <h2 className="text-lg font-bold text-white md:text-xl">{section.heading}</h2>
                <div className="mt-3 space-y-3">
                  {section.paragraphs.map((paragraph, i) => <p key={i} className="text-sm leading-7 text-zinc-400 md:text-[15px]">{paragraph}</p>)}
                </div>
              </section>
            ))}
          </div>
          <section id="bildirim" className="mt-10 scroll-mt-24 rounded-2xl border border-primary/20 bg-primary/[.055] px-5 py-6">
            <h2 className="text-xl font-black">İletişim ve Kaldırma Talebi</h2>
            <p className="mt-2 text-sm leading-7 text-zinc-300">İçerik bağlantısını ve talebinizin gerekçesini belirterek iletişim kanalı üzerinden başvurabilirsiniz. Kişisel ve mahrem materyalleri e-postaya eklemeyiniz.</p>
            {videoUrl && <p className="mt-3 break-all rounded-lg bg-black/30 p-3 text-xs text-white/80">İlgili sayfa: {videoUrl}</p>}
            <a href={`mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent("İçerik kaldırma talebi")}${body ? `&body=${encodeURIComponent(body)}` : ""}`} className="mt-4 inline-flex items-center gap-2 rounded-xl bg-primary px-5 py-3 text-sm font-bold text-white transition hover:brightness-110"><Mail className="h-4 w-4" /> {CONTACT_EMAIL}</a>
          </section>
        </div>
      </div>
    </main>
  );
}

