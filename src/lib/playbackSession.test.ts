import { describe, expect, it, vi } from "vitest";
import { bindPlaybackSession, type PlaybackStatus } from "./playbackSession";

function fixture() {
  const target = new EventTarget() as EventTarget & { paused: boolean; readyState: number; play: () => void; pause: () => void };
  target.paused = true;
  target.readyState = 0;
  target.play = vi.fn();
  target.pause = vi.fn();
  const states: PlaybackStatus[] = [];
  let fail = () => {};
  const detach = vi.fn();
  const cleanup = bindPlaybackSession(target as unknown as HTMLVideoElement, "/sample.mp4", status => states.push(status), (_video, _source, onError) => {
    fail = onError;
    return detach;
  });
  return { target, states, fail: () => fail(), cleanup, detach };
}

describe("shared playback lifecycle", () => {
  it("does not play on attachment or metadata load", () => {
    const f = fixture();
    f.target.dispatchEvent(new Event("loadedmetadata"));
    expect(f.states).toEqual(["loading", "ready"]);
    expect(f.target.play).not.toHaveBeenCalled();
    f.cleanup();
  });
  it("reports buffering, playing, pause and sticky failure", () => {
    const f = fixture();
    f.target.paused = false;
    f.target.dispatchEvent(new Event("waiting"));
    f.target.dispatchEvent(new Event("playing"));
    f.target.paused = true;
    f.target.dispatchEvent(new Event("pause"));
    f.fail();
    f.target.dispatchEvent(new Event("canplay"));
    expect(f.states).toEqual(["loading", "buffering", "playing", "ready", "error"]);
    f.cleanup();
  });
  it("releases the media and ignores stale callbacks", () => {
    const f = fixture();
    f.cleanup();
    f.fail();
    f.target.dispatchEvent(new Event("playing"));
    expect(f.detach).toHaveBeenCalledOnce();
    expect(f.states).toEqual(["loading"]);
  });
});
