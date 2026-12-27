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

const STATIC_PAGES = [
  { path: "/", priority: "1.0", changefreq: "daily" },
  { path: "/turkce", priority: "0.9", changefreq: "daily" },
  { path: "/yeni", priority: "0.9", changefreq: "daily" },
  { path: "/trend", priority: "0.8", changefreq: "daily" },
  { path: "/amator", priority: "0.8", changefreq: "daily" },
];

const urlBlock = (loc, lastmod, priority, image) =>
  `  <url>\n    <loc>${escapeXml(loc)}</loc>\n    <lastmod>${escapeXml(lastmod)}</lastmod>\n    <changefreq>daily</changefreq>\n    <priority>${priority}</priority>${
    image ? `\n    <image:image><image:loc>${escapeXml(image)}</image:loc></image:image>` : ""
  }\n  </url>`;

export default async function handler(req, res) {
  if (req.method !== "GET") return res.status(405).json({ error: "Method not allowed" });
  const today = new Date().toISOString().slice(0, 10);
  const entries = STATIC_PAGES.map((page) => urlBlock(SITE_URL + page.path, today, page.priority));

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
        entries.push(urlBlock(`${SITE_URL}/icerik/${encodeURIComponent(item.id)}`, today, "0.7", item.poster || item.backdrop || item.thumbnail));
      }
    }
  } catch (error) {
    console.error("Sitemap catalogue fetch:", error.message);
  }

  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">\n${entries.join("\n")}\n</urlset>\n`;
  res.setHeader("Content-Type", "application/xml; charset=utf-8");
  res.setHeader("Cache-Control", "public, s-maxage=300, stale-while-revalidate=600");
  return res.status(200).send(xml);
}
