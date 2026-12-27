import { useEffect, useRef } from "react";
import { usePlaybackSession } from "@/hooks/usePlaybackSession";
import { PlaybackFeedback } from "./PlaybackFeedback";

export function StreamVideo({ src, poster, active, selected = active, muted = true, paused = true, onError, onPlayBlocked, className = "" }: {
  src: string; poster?: string; active: boolean; selected?: boolean; muted?: boolean; paused?: boolean;
  onError?: () => void; onPlayBlocked?: () => void; className?: string;
}) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const callback = useRef(onError);
  callback.current = onError;
  const blocked = useRef(onPlayBlocked);
  blocked.current = onPlayBlocked;
  const attemptPlay = (video: HTMLVideoElement) => { void video.play().catch(error => { if (error?.name === "NotAllowedError") blocked.current?.(); }); };
  const status = usePlaybackSession(videoRef, src, selected);

  useEffect(() => {
    if (selected && status === "error") callback.current?.();
  }, [status, selected]);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    video.muted = muted;
    if (selected && active && !paused) attemptPlay(video);
    else video.pause();
  }, [active, selected, paused, muted, src]);

  return <>
    <video ref={videoRef} poster={poster} playsInline loop muted={muted}
      preload={selected ? "metadata" : "none"}
      onCanPlay={() => {
        if (selected && active && !paused && videoRef.current) attemptPlay(videoRef.current);
      }} className={className} />
    {selected && !paused && <PlaybackFeedback status={status} />}
  </>;
}
