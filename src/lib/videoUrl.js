function videoSlug(value) {
 return String(value || "").toLocaleLowerCase("tr-TR").normalize("NFKD")
  .replace(/[\u0300-\u036f]/g,"").replace(/ı/g,"i").replace(/[^a-z0-9]+/g,"-")
  .slice(0,80).replace(/^-+|-+$/g,"") || "video";
}
export function publicId(item) {
 const match = /^liveadmin-([1-9]\d*)$/.exec(item.id);
 return match ? videoSlug(item.slug || item.title) + "-" + match[1] : item.id;
}
export function videoPath(item) {
 return "/video/" + encodeURIComponent(publicId(item));
}
export function internalId(value) {
 const match = /^[a-z0-9-]+-([1-9]\d*)$/.exec(value);
 return match ? "liveadmin-" + match[1] : value;
}
