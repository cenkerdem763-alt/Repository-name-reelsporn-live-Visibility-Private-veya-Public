import {videoPath, internalId, publicId} from "../src/lib/videoUrl.js";
// Server-rendered meta tags & JSON-LD for shareable /video/:id and /etiket/:slug pages.
// Crawlers and social previews receive real per-page metadata without executing JS.
const SITE_URL = "https://www.reelsporn.live";
const CATALOG_URL = "https://reels-liveadmin.xyz/api/catalog";

const escapeHtml = (value) =>
  String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");

const tagSlug = (value) =>
  String(value ?? "")
    .trim()
    .replace(/^#+/, "")
    .toLocaleLowerCase("tr-TR")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/ı/g, "i")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "")
    .slice(0, 60);

const itemTagSlugs = (item) => {
  const slugs = new Set();
  for (const genre of Array.isArray(item.categories) ? item.categories : []) {
    const clean = String(genre || "").trim();
    if (!clean) continue;
    if (tagSlug(clean)) slugs.add(tagSlug(clean));
    for (const token of clean.split(/[\s,#]+/)) if (tagSlug(token)) slugs.add(tagSlug(token));
  }
  return [...slugs];
};

const absoluteUrl = (value) => {
  if (!value) return undefined;
  return /^https?:\/\//i.test(value) ? value : `${SITE_URL}${value.startsWith("/") ? value : `/${value}`}`;
};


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

async function getTemplate() {
  if (Date.now() - templateCache.at < 30000 && templateCache.html) return templateCache.html;
  const origins = [SITE_URL, process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : null].filter(Boolean);
  for (const origin of origins) {
    try {
      const response = await fetch(`${origin}/index.html`, { signal: AbortSignal.timeout(6000) });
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
  const description = String(item.description || "").trim() || `${item.title} videosunu ReelsPorn'da hızlı ve kesintisiz izle.${tags.length ? ` ${tags.slice(0, 4).join(", ")} etiketli içerikleri keşfet.` : ""}`;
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
  const label = slug.replace(/-/g, " ").replace(/\b\w/g, (c) => c.toLocaleUpperCase("tr-TR"));
  const path = `${SITE_URL}/etiket/${encodeURIComponent(slug)}`;
  const cover = absoluteUrl(items[0]?.poster || items[0]?.backdrop || "/content/hero-1.jpg");
  const title = `#${label} videoları izle - ReelsPorn`;
  const description = `#${label} etiketli Türkçe 18+ videolarını kapaklarıyla birlikte ReelsPorn'da keşfet. Güncel ${label} içeriklerini hızlı izle.`;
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

export default async function handler(req, res) {
  if (!["GET","HEAD"].includes(req.method)) return res.status(405).json({ error: "Method not allowed" });
  const type = req.query.type === "tag" ? "tag" : "video";
  const identifier = String(type === "tag" ? req.query.slug || "" : req.query.id || "").trim();
  const template = await getTemplate();
  if (!template) return res.status(503).send("Template unavailable");

  let seo = {
    title: "ReelsPorn - Türkçe Reels Porno ve 18+ Video",
    description: "ReelsPorn ile Türkçe reels porno, amatör videolar ve trend 18+ içerikleri hızlı keşfet.",
    path: `${SITE_URL}/`,
    image: `${SITE_URL}/content/hero-1.jpg`,
    robots: "noindex,follow",
  };

  try {
    const catalog = await getCatalog();
    if (type === "video") {
      const item = catalog.find(entry => entry && String(entry.id) === internalId(identifier))
        || catalog.find(entry => entry && String(entry.id) === identifier);
      if (!item) return res.status(404).send("Video bulunamadı.");
      if (req.query.type === "legacy" || identifier !== publicId(item)) {
        res.setHeader("Cache-Control", "no-store");
        res.setHeader("Location", req.query.type === "watch" ? "/izle/" + encodeURIComponent(publicId(item)) : videoPath(item));
        return res.status(301).end();
      }
      seo = buildVideoSeo(item);
    } else {
      const slug = tagSlug(identifier);
      if (slug) {
        const items = catalog.filter((entry) => entry && itemTagSlugs(entry).includes(slug));
        seo = buildTagSeo(slug, items);
      }
    }
  } catch (error) {
    return res.status(503).send("Katalog geçici olarak kullanılamıyor.");
  }

  res.setHeader("Content-Type", "text/html; charset=utf-8");
  res.setHeader("Cache-Control", "public, s-maxage=30, must-revalidate");
  return res.status(200).send(injectSeo(template, seo));
}
