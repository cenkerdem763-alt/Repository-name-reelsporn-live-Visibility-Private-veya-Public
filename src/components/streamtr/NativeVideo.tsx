import { useRef, useState } from "react";
import { usePlaybackSession } from "@/hooks/usePlaybackSession";
import { PlaybackFeedback } from "./PlaybackFeedback";

export function NativeVideo({ src, poster }: { src: string; poster?: string }) {
  const video = useRef<HTMLVideoElement>(null);
  const [revision, setRevision] = useState(0);
  const status = usePlaybackSession(video, src, true, revision);
  return (
    <>
      <video ref={video} poster={poster} controls playsInline preload="metadata" className="h-full w-full bg-black" />
      <PlaybackFeedback status={status} onRetry={() => setRevision(value => value + 1)} />
    </>
  );
}
