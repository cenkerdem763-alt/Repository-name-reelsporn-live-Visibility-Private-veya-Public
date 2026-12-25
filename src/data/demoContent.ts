import type { Title } from "@/data/content";

// Temporary, CC0 example video; not stored in LiveAdmin or an IPTV catalogue.
// The sample disappears automatically when the real catalogue has content.
export const demoTitle: Title = {
  id: "sample-player-flower",
  title: "Örnek Video · Player Testi",
  description: "Telifsiz çiçek videosu. IPTV yayınları geldiğinde bu test kaydı kalkacak.",
  poster: "/placeholder.svg",
  backdrop: "/placeholder.svg",
  videoUrl: "https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4",
  year: 2026,
  duration: "0:05",
  rating: "Demo",
  genres: ["Demo"],
  match: 100,
  type: "film",
  featured: true,
  publicationStatus: "published",
  playbackStatus: "unchecked",
  artworkStatus: "unchecked",
};

export function withTemporaryDemo(titles: Title[]): Title[] {
  return titles.length ? titles : [demoTitle];
}
