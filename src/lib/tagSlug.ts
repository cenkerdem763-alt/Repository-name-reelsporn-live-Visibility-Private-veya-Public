import type { Title } from "@/data/content";

export function tagSlug(value: string): string {
  return value
    .trim()
    .replace(/^#+/, "")
    .toLocaleLowerCase("tr-TR")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/ı/g, "i")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "")
    .slice(0, 60);
}

// Catalog tags sometimes arrive as a single "#etiket1 #etiket2" string.
export function itemTagSlugs(item: Pick<Title, "genres">): string[] {
  const slugs = new Set<string>();
  for (const genre of item.genres || []) {
    const clean = genre.trim();
    if (!clean) continue;
    const whole = tagSlug(clean);
    if (whole) slugs.add(whole);
    for (const token of clean.split(/[\s,#]+/)) {
      const part = tagSlug(token);
      if (part) slugs.add(part);
    }
  }
  return [...slugs];
}

export function tagLabelFromSlug(slug: string): string {
  return slug.replace(/-/g, " ").replace(/\b\w/g, (char) => char.toLocaleUpperCase("tr-TR"));
}
