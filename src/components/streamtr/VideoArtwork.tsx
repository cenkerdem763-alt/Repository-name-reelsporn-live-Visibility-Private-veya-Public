import { useState } from "react";
import { Film } from "lucide-react";
import type { Title } from "@/data/content";

export function VideoArtwork({ item, className = "", eager = false }: { item: Title; className?: string; eager?: boolean }) {
  const [failed, setFailed] = useState<string[]>([]);
  const src = [item.backdrop, item.poster].find(value => value && !/\/placeholder\.svg(?:[?#]|$)/i.test(value) && !failed.includes(value));
  return (
    <div className={`relative h-full w-full overflow-hidden bg-[radial-gradient(ellipse_at_50%_10%,#30212c_0%,#1e1b24_50%,#141319_100%)] ${className}`}>
      <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 text-zinc-400">
        <div className="grid h-12 w-12 place-items-center rounded-2xl border border-white/10 bg-white/[.045] text-zinc-300 sm:h-16 sm:w-16"><Film className="h-6 w-6 sm:h-8 sm:w-8" aria-hidden="true" /></div>
        <span className="text-[10px] font-medium text-zinc-400 sm:text-xs">Kapak görseli yok</span>
      </div>
      {src && <img key={src} src={src} alt="" loading={eager ? "eager" : "lazy"} decoding="async" onError={()=>setFailed(previous=>[...previous,src])} className="absolute inset-0 h-full w-full object-cover" />}
    </div>
  );
}
