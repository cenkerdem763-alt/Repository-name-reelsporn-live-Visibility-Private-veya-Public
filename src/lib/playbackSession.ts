export type PlaybackStatus = "idle" | "loading" | "ready" | "playing" | "buffering" | "error";
export type AttachMedia = (video: HTMLVideoElement, source: string, onError: () => void) => () => void;

/** Bind a single media lifecycle. Source attachment never calls play(). */
export function bindPlaybackSession(
  video: HTMLVideoElement,
  source: string,
  updateStatus: (status: PlaybackStatus) => void,
  attach: AttachMedia,
): () => void {
  let live = true;
  let failed = false;
  const update = (next: PlaybackStatus) => { if (live && !failed) updateStatus(next); };
  const fail = () => {
    if (!live || failed) return;
    failed = true;
    video.pause();
    updateStatus("error");
  };
  const ready = () => update(video.paused ? "ready" : "playing");
  const waiting = () => { if (!video.paused) update("buffering"); };
  const listeners: [string, EventListener][] = [
    ["loadedmetadata", ready], ["canplay", ready],
    ["playing", () => update("playing")],
    ["play", () => update(video.readyState < 3 ? "buffering" : "playing")],
    ["pause", () => update("ready")], ["ended", () => update("ready")],
    ["waiting", waiting], ["stalled", waiting], ["error", fail],
  ];
  update("loading");
  listeners.forEach(([event, handler]) => video.addEventListener(event, handler));
  const detach = attach(video, source, fail);
  return () => {
    live = false;
    listeners.forEach(([event, handler]) => video.removeEventListener(event, handler));
    detach();
  };
}
