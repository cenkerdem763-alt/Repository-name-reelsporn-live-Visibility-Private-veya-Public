import { useEffect, useState, type RefObject } from "react";
import { attachPlayback } from "@/lib/playerEngine";
import { bindPlaybackSession, type PlaybackStatus } from "@/lib/playbackSession";

export type { PlaybackStatus } from "@/lib/playbackSession";

/** Shared source lifecycle for inline, full-screen and native-control players. */
export function usePlaybackSession(
  videoRef: RefObject<HTMLVideoElement>,
  source: string,
  enabled = true,
  revision = 0,
): PlaybackStatus {
  const [status, setStatus] = useState<PlaybackStatus>("idle");

  useEffect(() => {
    const video = videoRef.current;
    if (!enabled || !video) { setStatus("idle"); return; }
    return bindPlaybackSession(video, source, setStatus, attachPlayback);
  }, [videoRef, source, enabled, revision]);

  return status;
}
