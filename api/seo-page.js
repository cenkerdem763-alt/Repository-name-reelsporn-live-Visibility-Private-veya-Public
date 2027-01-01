import {hasSection,sections,tagHeading,inSection,itemTagSlugs,tagSlug,tagLabelFromSlug,tagDescription,videoSummary,oldTags} from "../src/lib/catalogSeo.js";
import {videoPath, internalId, publicId} from "../src/lib/videoUrl.js";
// Server-rendered meta tags & JSON-LD for shareable /video/:id, /etiket/:slug and /arsivler pages.
// Crawlers and social previews receive real per-page metadata without executing JS.
const SITE_URL = "https://www.reelsporn.live";
const CATALOG_URL = "https://reels-liveadmin.xyz/api/catalog";
const ARCHIVES_URL = "https://reels-liveadmin.xyz/api/archives/public";

const escapeHtml = (value) =>
  String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");

const absoluteUrl = (value) => {
  if (!value) return undefined;
  return /^https?:\/\//i.test(value) ? value : `${SITE_URL}${value.startsWith("/") ? value : `/${value}`}`;
};

let archivesCache = { at: 0, data: [] };
let templateCache = { at: 0, html: "" };

async function getCatalog() {
  
  const response = await fetch(CATALOG_URL, {
    headers: { Origin: SITE_URL, Accept: "application/json" },
    signal: AbortSignal.timeout(6000),
  });
  if (!response.ok) throw new Error(`Catalogue HTTP ${response.status}`);
  const data = await response.json();
  if (!Array.isArray(data)) throw Error("Invalid catalogue");
  return data;
}

async function getArchives() {
  if (Date.now() - archivesCache.at < 10000) return archivesCache.data;
  const response = await fetch(ARCHIVES_URL, {
    headers: { Origin: SITE_URL, Accept: "application/json" },
    signal: AbortSignal.timeout(6000),
  });
  if (!response.ok) throw new Error(`Archives HTTP ${response.status}`);
  const data = await response.json();
  archivesCache = { at: Date.now(), data: Array.isArray(data) ? data : [] };
  return archivesCache.data;
}

async function getTemplate() {
  if (Date.now() - templateCache.at < 30000 && templateCache.html) return templateCache.html;
  const origins = [SITE_URL, process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : null].filter(Boolean);
  for (const origin of origins) {
    try {
      const response = await fetch(`${origin}/app-shell.html`, { signal: AbortSignal.timeout(6000) });
      if (response.ok) {
        const html = await response.text();
        if (html.includes("</head>")) {
          templateCache = { at: Date.now(), html };
          return html;
        }
      }
    } catch (error) {
      console.error("Template fetch failed:", origin, error.message);
    }
  }
  return null;
}

function replaceTag(html, regex, tag) {
  return regex.test(html) ? html.replace(regex, tag) : html.replace("</head>", `    ${tag}\n  </head>`);
}

function setMeta(html, attribute, key, content) {
  const pattern = new RegExp(`<meta\\s+${attribute}="${key}"\\s+content="[^"]*"\\s*/?>`, "i");
  return replaceTag(html, pattern, `<meta ${attribute}="${key}" content="${escapeHtml(content)}" />`);
}

function injectSeo(html, seo) {
  let out = html;
  out = replaceTag(out, /<title>[\s\S]*?<\/title>/i, `<title>${escapeHtml(seo.title)}</title>`);
  out = replaceTag(out, /<link\s+rel="canonical"\s+href="[^"]*"\s*\/?>/i, `<link rel="canonical" href="${escapeHtml(seo.path)}" />`);
  out = setMeta(out, "name", "description", seo.description);
  out = setMeta(out, "name", "robots", seo.robots || "index,follow");
  if (seo.keywords) out = setMeta(out, "name", "keywords", seo.keywords);
  out = setMeta(out, "property", "og:title", seo.title);
  out = setMeta(out, "property", "og:description", seo.description);
  out = setMeta(out, "property", "og:type", seo.type || "website");
  out = setMeta(out, "property", "og:url", seo.path);
  out = setMeta(out, "property", "og:image", seo.image);
  out = setMeta(out, "property", "og:site_name", "ReelsPorn");
  out = setMeta(out, "property", "og:locale", "tr_TR");
  out = setMeta(out, "name", "twitter:card", "summary_large_image");
  out = setMeta(out, "name", "twitter:title", seo.title);
  out = setMeta(out, "name", "twitter:description", seo.description);
  out = setMeta(out, "name", "twitter:image", seo.image);

  const json = JSON.stringify(seo.jsonLd).replace(/</g, "\\u003c");
  const script = `<script id="reelsporn-seo-jsonld" type="application/ld+json">${json}</script>`;
  out = out.replace(/<script id="reelsporn-seo-jsonld"[\s\S]*?<\/script>/i, script);
  if (!out.includes('id="reelsporn-seo-jsonld"')) out = out.replace("</head>", `    ${script}\n  </head>`);
  return out;
}

function breadcrumb(name, path) {
  return {
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Ana sayfa", item: SITE_URL },
      { "@type": "ListItem", position: 2, name, item: path },
    ],
  };
}

function buildVideoSeo(item) {
  const path = `${SITE_URL}${videoPath(item)}`;
  const cover = absoluteUrl(item.poster || item.backdrop || item.thumbnail || "/content/hero-1.jpg");
  const tags = [...new Set((Array.isArray(item.categories) ? item.categories : []).map((t) => String(t || "").trim()).filter(Boolean))].slice(0, 12);
  const keywords = [item.title, ...tags, "Türkçe reels video", "ReelsPorn"].join(", ");
  const description = videoSummary(item);
  const uploadDate = item.createdAt || (item.year ? `${item.year}-01-01` : undefined);
  const duration = /^(\d+):(\d{1,2})(?::(\d{1,2}))?$/.exec(String(item.duration || ""))
    ? `PT${Number(RegExp.$1) || 0}M${Number(RegExp.$2) || 0}S`
    : undefined;

  return {
    title: `${item.title} izle - ReelsPorn`,
    description,
    keywords,
    path,
    image: cover,
    type: "video.other",
    jsonLd: {
      "@context": "https://schema.org",
      "@graph": [
        {
          "@type": "VideoObject",
          name: item.title,
          description,
          keywords,
          thumbnailUrl: [cover],
          ...(item.videoUrl ? { contentUrl: absoluteUrl(item.videoUrl) } : {}),
          ...(uploadDate ? { uploadDate } : {}),
          ...(duration ? { duration } : {}),
          isFamilyFriendly: false,
          publisher: { "@type": "Organization", name: "ReelsPorn", url: SITE_URL },
        },
        breadcrumb(item.title, path),
      ],
    },
  };
}

function buildTagSeo(slug, items) {
  const label=tagLabelFromSlug(slug);
  const path = `${SITE_URL}/etiket/${encodeURIComponent(slug)}`;
  const cover = absoluteUrl(items[0]?.poster || items[0]?.backdrop || "/content/hero-1.jpg");
  const title = tagHeading(slug,items);
  const description=tagDescription(slug,items);
  const keywords = [label, `${label} videoları`, "Türkçe reels video", "ReelsPorn"].join(", ");
  return {
    title,
    description,
    keywords,
    path,
    image: cover,
    type: "website",
    robots: items.length ? "index,follow" : "noindex,follow",
    jsonLd: {
      "@context": "https://schema.org",
      "@graph": [
        {
          "@type": "CollectionPage",
          name: title,
          description,
          url: path,
          mainEntity: {
            "@type": "ItemList",
            numberOfItems: items.length,
            itemListElement: items.slice(0, 24).map((item, index) => ({
              "@type": "ListItem",
              position: index + 1,
              url: `${SITE_URL}${videoPath(item)}`,
              name: item.title,
            })),
          },
        },
        breadcrumb(`#${label} videoları`, path),
      ],
    },
  };
}

function buildArchivesSeo(archives) {
  const path = `${SITE_URL}/arsivler`;
  const title = "Arşivler | ReelsPorn";
  const description = `ReelsPorn'da yayınlanan fotoğraf ve video arşivlerini kapaklarıyla incele, GoFile klasöründen aç.${archives.length ? ` Şu an ${archives.length} arşiv yayında.` : ""}`;
  const keywords = [ "Türkçe video arşivi", "fotoğraf arşivi", "GoFile arşiv", "ReelsPorn" ].join(", ");
  const image = absoluteUrl(archives.find((item) => item?.cover)?.cover || "/content/hero-1.jpg");
  return {
    title,
    description,
    keywords,
    path,
    image,
    type: "website",
    robots: archives.length ? "index,follow" : "noindex,follow",
    jsonLd: {
      "@context": "https://schema.org",
      "@graph": [
        {
          "@type": "CollectionPage",
          name: title,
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
        breadcrumb("Arşivler", path),
      ],
    },
  };
}

export default async function handler(req, res) {
  if (!["GET","HEAD"].includes(req.method)) return res.status(405).json({ error: "Method not allowed" });
  const type = ["tag","section","archives"].includes(req.query.type) ? req.query.type : "video";
  const identifier = String(type === "tag" ? req.query.slug || "" : req.query.id || "").trim();
  const template = await getTemplate();
  if (!template) return res.status(503).send("Template unavailable");

  let seo, cards=[], labels=[], catalog=[];
  if (type === "archives") {
    try {
      cards = (await getArchives()).slice(0, 24);
    } catch (error) {
      console.error("Archives fetch:", error.message);
    }
    seo = buildArchivesSeo(cards);
  } else {
    try {
      catalog = await getCatalog();
      if (type === "section") {
        if(!Object.hasOwn(sections,identifier))return res.status(404).send("Sayfa bulunamadı.");
        const [title,description]=sections[identifier];
        const path=SITE_URL+"/"+(identifier==="home"?"":identifier);
        cards=catalog.filter(v=>inSection(identifier,v)).slice(0,36);
        if(identifier!=="yasal-uyari")labels=[...new Set(cards.flatMap(itemTagSlugs))].slice(0,12);
        seo={title,description,path,image:SITE_URL+"/content/hero-1.jpg",
          jsonLd:{"@context":"https://schema.org","@type":identifier==="yasal-uyari"?"WebPage":"CollectionPage",name:title,description,url:path}};
      } else if (type === "video") {
        const item = catalog.find(entry => entry && String(entry.id) === internalId(identifier))
          || catalog.find(entry => entry && String(entry.id) === identifier);
        if (!item) return res.status(404).send("Video bulunamadı.");
        if (req.query.type === "legacy" || identifier !== publicId(item)) {
          res.setHeader("Cache-Control", "no-store");
          res.setHeader("Location", req.query.type === "watch" ? "/izle/" + encodeURIComponent(publicId(item)) : videoPath(item));
          return res.status(301).end();
        }
        seo = buildVideoSeo(item);
        labels=itemTagSlugs(item);
        cards=catalog.filter(v=>v.id!==item.id).slice(0,10);
      } else {
        const slug = tagSlug(identifier);
        if(slug==="po")return res.status(410).send("Etiket kaldırıldı.");
        if(oldTags.has(slug)){
          res.setHeader("Location","/etiket/"+oldTags.get(slug));
          return res.status(301).end();
        }
        if (!slug) return res.status(404).send("Etiket bulunamadı.");
        {
          const items = catalog.filter((entry) => entry && itemTagSlugs(entry).includes(slug));
          if(!items.length)return res.status(404).send("Etiket bulunamadı.");
          cards=items.slice(0,36);
          labels=[...new Set(catalog.flatMap(itemTagSlugs))].filter(t=>t!==slug).slice(0,12);
          seo = buildTagSeo(slug, items);
        }
      }
    } catch (error) {
      return res.status(503).send("Katalog geçici olarak kullanılamıyor.");
    }
  }

  res.setHeader("Content-Type", "text/html; charset=utf-8");
  res.setHeader("Cache-Control", "public, s-maxage=30, must-revalidate");
  const link=(url,name)=>'<a style="color:inherit" href="'+escapeHtml(url)+'">'+escapeHtml(name)+'</a>';
  const nav=[...Object.entries(sections).filter(([k])=>hasSection(k,catalog)).map(([k,[title]])=>link(k==="home"?"/":"/"+k,title.split(/ - | [|] /)[0])), link("/arsivler","Arşivler")];
  const tags=labels.map(t=>link("/etiket/"+t,"#"+tagLabelFromSlug(t)));
  const list=cards.map(v=>"<li>"+link(type==="archives"?v.url:videoPath(v),v.title)+"</li>").join("");
  const body='<main style="background:#0c0912;color:#eee;padding:24px;min-height:100vh"><nav>'+nav.join(" · ")+'</nav><h1>'+escapeHtml(seo.title)+'</h1><p>'+escapeHtml(seo.description)+'</p>'+tags.join(" · ")+'<ul>'+list+'</ul></main>';
  const html=injectSeo(template,seo).replace('<div id="root"></div>',()=>'<div id="root">'+body+'</div>');
  return res.status(200).send(html);
}
