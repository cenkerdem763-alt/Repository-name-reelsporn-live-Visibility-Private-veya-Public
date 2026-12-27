import { AlertCircle, LoaderCircle } from "lucide-react";
import type { PlaybackStatus } from "@/hooks/usePlaybackSession";

export function PlaybackFeedback({ status, onRetry }: { status: PlaybackStatus; onRetry?: () => void }) {
  if (status === "error" && onRetry) {
    return (
      <div className="absolute inset-0 z-40 grid place-items-center bg-black/90 px-5 text-center text-white">
        <div>
          <AlertCircle aria-hidden="true" className="mx-auto mb-3 h-7 w-7 text-rose-400" />
          <p role="alert" className="text-sm font-semibold">Video oynatılamıyor</p>
          <p className="mt-2 text-xs text-white/65">Bağlantıyı kontrol edip yeniden deneyin.</p>
          <button type="button" onClick={onRetry} className="mt-4 min-h-11 rounded-xl border border-white/20 bg-white/10 px-5 text-sm font-semibold">Yeniden dene</button>
        </div>
      </div>
    );
  }
  if (status !== "buffering" && status !== "loading") return null;
  return (
    <div role="status" className="pointer-events-none absolute inset-0 z-[21] grid place-items-center text-white">
      <span className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-black/75 px-3 py-2 text-xs font-medium">
        <LoaderCircle aria-hidden="true" className="h-4 w-4 motion-safe:animate-spin" />
        {status === "buffering" ? "Bağlantı bekleniyor" : "Video hazırlanıyor"}
      </span>
    </div>
  );
}
