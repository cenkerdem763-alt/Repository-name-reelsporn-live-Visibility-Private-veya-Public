import {videoPath} from "../src/lib/videoUrl.js";
// Dynamic search-engine sitemap fed by the LiveAdmin public catalogue.
const SITE_URL = "https://www.reelsporn.live";
const CATALOG_URL = "https://reels-liveadmin.xyz/api/catalog";

const escapeXml = (value) =>
  String(value || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");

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

const STATIC_PAGES = [
  { path: "/", priority: "1.0", changefreq: "daily" },
  { path: "/turkce", priority: "0.9", changefreq: "daily" },
  { path: "/yeni", priority: "0.9", changefreq: "daily" },
  { path: "/trend", priority: "0.8", changefreq: "daily" },
  { path: "/amator", priority: "0.8", changefreq: "daily" },
  { path: "/yasal-uyari", priority: "0.3", changefreq: "monthly" },
];

const urlBlock = (loc, lastmod, priority, changefreq, image, title) =>
  `  <url>\n    <loc>${escapeXml(loc)}</loc>\n    <lastmod>${escapeXml(lastmod)}</lastmod>\n    <changefreq>${changefreq}</changefreq>\n    <priority>${priority}</priority>${
    image
      ? `\n    <image:image><image:loc>${escapeXml(image)}</image:loc>${title ? `<image:title>${escapeXml(title)}</image:title>` : ""}</image:image>`
      : ""
  }\n  </url>`;

export default async function handler(req, res) {
  if (!["GET","HEAD"].includes(req.method)) return res.status(405).json({ error: "Method not allowed" });
  const today = new Date().toISOString().slice(0, 10);
  const entries = STATIC_PAGES.map((page) => urlBlock(SITE_URL + page.path, today, page.priority, page.changefreq));
  const tagDates = new Map();

  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 8000);
    const response = await fetch(CATALOG_URL, {
      headers: { Origin: SITE_URL, Accept: "application/json" },
      signal: controller.signal,
    });
    clearTimeout(timeout);
    if (response.ok) {
      const catalog = await response.json();
      for (const item of Array.isArray(catalog) ? catalog : []) {
        if (!item?.id) continue;
        const lastmod = String(item.createdAt || "").slice(0, 10) || today;
        const image = item.poster || item.backdrop || item.thumbnail;
        entries.push(urlBlock(`${SITE_URL}${videoPath(item)}`, lastmod, "0.7", "weekly", image, item.title));
        for (const slug of itemTagSlugs(item)) {
          const previous = tagDates.get(slug);
          if (!previous || previous < lastmod) tagDates.set(slug, lastmod);
        }
      }
      for (const [slug, lastmod] of tagDates) {
        entries.push(urlBlock(`${SITE_URL}/etiket/${encodeURIComponent(slug)}`, lastmod, "0.6", "daily"));
      }
    }
  } catch (error) {
    console.error("Sitemap catalogue fetch:", error.message);
  }

  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">\n${entries.join("\n")}\n</urlset>\n`;
  res.setHeader("Content-Type", "application/xml; charset=utf-8");
  res.setHeader("Cache-Control", "public, s-maxage=30, must-revalidate");
  return res.status(200).send(xml);
}
