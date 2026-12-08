// Vercel serverless proxy for Eporner's documented v2 API.
// No video files are stored or rehosted. Provider embeds are the only playback source.
const BASE = "https://www.eporner.com/api/v2";
const send = (res,status,data) => res.status(status).json(data);
const safeId = (value) => typeof value === "string" && /^[a-zA-Z0-9_-]{5,40}$/.test(value);
async function upstream(path, params) {
  const url = new URL(BASE + path);
  for (const [key,value] of Object.entries(params)) url.searchParams.set(key,String(value));
  const reply = await fetch(url, { headers: { Accept:"application/json", "User-Agent":"ReelsPornCatalog/1.0" }, signal:AbortSignal.timeout(12000) });
  if (!reply.ok) throw new Error("Eporner upstream status " + reply.status);
  return reply.json();
}
function mapVideo(v) {
  if (!safeId(v?.id) || !v?.title || !v?.embed || !v?.url) return null;
  const embed = "https://www.eporner.com/embed/" + encodeURIComponent(v.id) + "/";
  const poster = v.default_thumb?.src || "";
  return {
    id: "eporner-" + v.id, title: String(v.title), category:"Eporner",
    categories: ["Eporner", ...(typeof v.keywords === "string" ? v.keywords.split(",").map(s=>s.trim()).filter(Boolean).slice(0,3) : [])],
    thumbnail:poster, poster, backdrop:poster,
    duration:String(v.length_min || "Video"), rating:"18+",
    year:Number(String(v.added || "").slice(0,4)) || new Date().getUTCFullYear(),
    description:"Eporner kaynaklı video. Resmi oynatıcı ile sunulur.",
    videoUrl:embed, featured:false, type:"film"
  };
}
export default async function handler(req,res) {
  if (req.method !== "GET") return send(res,405,{error:"Method not allowed"});
  res.setHeader("Cache-Control","public, s-maxage=300, stale-while-revalidate=60");
  try {
    const id = req.query.id;
    if (id !== undefined && !safeId(id)) return send(res,400,{error:"Invalid video id"});
    const page = Math.max(1,Math.min(1000,Number.parseInt(String(req.query.page || "1"),10) || 1));
    const query = typeof req.query.q === "string" ? req.query.q.slice(0,100) : "all";
    const order = ["latest","most-popular","top-weekly","top-monthly","top-rated"].includes(req.query.order) ? req.query.order : "top-weekly";
    const result = id
      ? await upstream("/video/id/",{id,thumbs:"default"})
      : await upstream("/video/search/",{query,per_page:96,page,order,thumbs:"default"});
    const raw = id ? [result.video || result] : (Array.isArray(result.videos) ? result.videos : []);
    // The status endpoint removes deleted/unavailable videos before exposing the catalogue.
    const ids = raw.map(v=>v?.id).filter(safeId);
    if (!ids.length) return send(res,200,[]);
    const statuses = await upstream("/video/status/",{id:ids.join(",")});
    const active = new Set((statuses.videos || []).filter(v=>v.status === "active").map(v=>v.id));
    return send(res,200,raw.filter(v=>active.has(v.id)).map(mapVideo).filter(Boolean));
  } catch (error) {
    console.error("Eporner API error:",error);
    res.setHeader("Cache-Control","no-store");
    return send(res,502,{error:"Video sağlayıcısına şu anda ulaşılamıyor"});
  }
}