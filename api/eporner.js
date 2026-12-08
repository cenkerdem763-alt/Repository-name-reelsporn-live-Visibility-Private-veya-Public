// Server-side API gateway. Only public metadata and official embed URLs are exposed.
const BASE = "https://www.eporner.com/api/v2/video/search/";
export default async function handler(req, res) {
  if (req.method !== "GET") return res.status(405).json({ error: "Method not allowed" });
  const page = Math.max(1, Math.min(10, parseInt(String(req.query.page || "1"), 10) || 1));
  const q = typeof req.query.q === "string" ? req.query.q.slice(0, 80) : "amateur";
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 12000);
  try {
    const url = new URL(BASE);
    url.search = new URLSearchParams({ query: q, page: String(page), per_page: "60", thumbsize: "big", order: "latest" }).toString();
    const response = await fetch(url, { headers: { Accept: "application/json" }, signal: controller.signal });
    if (!response.ok) throw new Error("Provider " + response.status);
    const data = await response.json();
    res.setHeader("Cache-Control", "public, s-maxage=300, stale-while-revalidate=600");
    return res.status(200).json(data);
  } catch (error) {
    console.error("Eporner provider:", error);
    return res.status(502).json({ error: "Video provider unavailable" });
  } finally { clearTimeout(timeout); }
}
