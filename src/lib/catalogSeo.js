export const sections = {
 home:["ReelsPorn | 18+ İçerik Kataloğu","Yeni eklenen videolara göz atın veya bir kategori seçin. Her videonun sayfasında açıklama, etiketler ve benzer kayıtlar yer alır."],
 turkce:["Türkçe Reels - ReelsPorn","Türkçe olarak etiketlenen yetişkin videolarını, süreleri ve kaynak bilgileriyle inceleyin."],
 amator:["Amatör Reels - ReelsPorn","Amatör olarak etiketlenen yetişkin videolarını diğer içeriklerden ayrı inceleyin."],
 trend:["Öne çıkanlar - ReelsPorn","Katalogda öne çıkan olarak işaretlenen kayıtları inceleyin."],
 yeni:["Yeni 18+ Videolar - ReelsPorn","Katalogda yakın zamanda listelenen videoları ve güncel kaynak kayıtlarını keşfedin."],
 "yasal-uyari":["Yasal Uyarı ve İçerik Kaldırma | ReelsPorn","ReelsPorn 18+ kullanım koşulları, içerik politikası, mahremiyet ve telif hakkı bildirimleri ile içerik kaldırma prosedürü."]
};
export function inSection(kind,item){
 const tags = item.categories || item.genres || [];
 const text = tagSlug([item.title,...tags].join(" ").slice(0,800),900);
 if(kind==="turkce")return /(?:^|-)(turk|turkce|turkish|yerli)(?:-|$)/.test(text);
 if(kind==="amator")return /(?:^|-)(amator|amateur)(?:-|$)/.test(text);
 if(kind==="trend")return !!item.featured;
 return kind!=="yasal-uyari";
}
export function tagSlug(value,max=60){
 return String(value||"").toLocaleLowerCase("tr-TR").normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/ı/g,"i").replace(/[^a-z0-9]+/g,"-").slice(0,max).replace(/^-+|-+$/g,"");
}
export const oldTags = new Map([["turk-turkifsa-turkifsa-turkporno-po","turk"],["turkifsa-onlyfans","onlyfans"]]);
export function itemTagSlugs(item){
 const list = new Set();
 for(const raw of item.categories || item.genres || []){
   const parts=String(raw).trim().split(/[,;#]+/);
   for(const part of parts){
     const value=tagSlug(part);
     if(oldTags.has(value)){for(const t of value.split("-"))if(t!=="po")list.add(t)}
     else if(value && value!=="po" && value!=="video")list.add(value);
   }
 }
 return [...list];
}
export function tagLabelFromSlug(s){
 return new Map([["turk","Türk"],["onlyfans","OnlyFans"],["turkifsa","Türk İfşa"],["turkporno","Türk Porno"]]).get(s)||s.replace(/-/g," ").replace(/^./,c=>c.toLocaleUpperCase("tr-TR"));
}
export function tagDescription(slug,items){
 const label=tagLabelFromSlug(slug);
 const lead=new Map([
 ["turk","Türk etiketiyle işaretlenen kayıtlar burada yer alır. Etiket, çekim yerini veya konuşulan dili tek başına doğrulamaz."],
 ["onlyfans","OnlyFans başlığı altında listelenen videoları eklenme tarihine göre inceleyin. İlgili etiketler her kaydın altında bulunur."],
 ["turkifsa","Bu arşivde Türk İfşa etiketi kullanılmıştır. İzinsiz paylaşım bildirimlerini içerik kaldırma formundan iletebilirsiniz."],
 ["turkporno","Türk Porno kategorisindeki kayıtların kapaklarını karşılaştırın. Video ayrıntılarına başlıktan ulaşabilirsiniz."]
 ]).get(slug);
 return lead || (label+" etiketinde "+items.length+" kayıt. "+items.slice(0,2).map(i=>i.title).join(" · ")).slice(0,155);
}
export function videoSummary(item){
 const d=String(item.description||"").trim();
 if(d.length>=45)return d;
 return [d, item.title, "Etiketler ve benzer videolar bu sayfada."].filter(Boolean).join(" · ").slice(0,160);
}

export function tagHeading(slug,items){
 const label=tagLabelFromSlug(slug);
 const count=items.length;
 if(slug==="turk")return "Türk etiketli kayıtlar ("+count+") | ReelsPorn";
 if(slug==="onlyfans")return "OnlyFans arşivi · "+count+" video | ReelsPorn";
 return label+" videoları ("+count+") | ReelsPorn";
}

export function hasSection(kind,items){
 return kind==="home"||kind==="yasal-uyari"||items.some(v=>inSection(kind,v));
}
export function rankedTags(items){
 const counts=new Map();
 for(const item of items)for(const tag of itemTagSlugs(item))counts.set(tag,(counts.get(tag)||0)+1);
 return Array.from(counts.entries()).sort(([a,n],[b,m])=>m-n||a.localeCompare(b,"tr"));
}
