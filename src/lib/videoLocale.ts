import type { Title } from "@/data/content";

// Display-only translations. Unknown source metadata is left unchanged rather
// than inventing a Turkish translation of a video we have not verified.
const translations: Record<string, string> = {
  "amateur": "Amatör", "homemade": "Ev çekimi", "solo": "Solo", "couple": "Çift",
  "turkish": "Türkçe", "turkey": "Türkiye", "hd": "HD",
  "mature": "Olgun", "milf": "MILF",
  "brunette": "Esmer", "blonde": "Sarışın", "redhead": "Kızıl saçlı",
  "public": "Kamusal alan", "outdoor": "Açık hava", "indoor": "İç mekân",
  "video": "Video", "videos": "Videolar", "new": "Yeni",
  "compilation": "Derleme", "scene": "Sahne", "short": "Kısa",
  "long": "Uzun", "real": "Gerçek", "natural": "Doğal", "first": "İlk",
  "beautiful": "Güzel", "girl": "Kadın", "girls": "Kadınlar",
  "woman": "Kadın", "women": "Kadınlar", "man": "Erkek", "men": "Erkekler",
  "wife": "Eş", "husband": "Eş", "friend": "Arkadaş",
  "friends": "Arkadaşlar", "private": "Özel", "camera": "Kamera",
  "webcam": "Web kamerası", "model": "Model", "models": "Modeller",
  "uncut": "Kesilmemiş", "full": "Tam", "home": "Ev",
  "party": "Parti", "romantic": "Romantik", "date": "Buluşma",
  "interview": "Röportaj", "massage": "Masaj",
  "cosplay": "Kostümlü", "behind the scenes": "Kamera arkası",
};

function translate(text: string): string {
  return text.replace(/\bbehind the scenes\b|\b[a-z]+\b/gi, word => translations[word.toLowerCase()] ?? word);
}

export function displayVideoTitle(item: Title): string {
  const clean = item.title.replace(/^(?:turkish[\s:|—–-]+)+/i, "").trim();
  return translate(clean || item.title);
}

export function displayVideoGenre(genre: string): string {
  return translate(genre);
}

// Suppress generic length labels in metadata, without changing categories or search.
function normalizeMetadataLabel(value: string): string {
  return value.trim().toLocaleLowerCase("tr-TR").normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/ı/g, "i").replace(/\s+/g, " ");
}

function isShortVideoLabel(value: string): boolean {
  return /^(?:kisa video(?:lar)?|short video(?:s)?)$/.test(normalizeMetadataLabel(value));
}

export function displayVideoDuration(value?: string | null): string | undefined {
  const label = value?.trim();
  return label && normalizeMetadataLabel(label) !== "video" && !isShortVideoLabel(label) ? label : undefined;
}

export function isDisplayVideoGenre(value: string): boolean {
  return Boolean(value.trim()) && !/^HD$/i.test(value.trim()) && !isShortVideoLabel(value);
}
