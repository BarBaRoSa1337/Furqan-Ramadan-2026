import { useCallback, useEffect, useSyncExternalStore } from "react";
import { audioManager, type AudioStatus } from "@/lib/audio-manager";

export function useAyahAudio(src: string | null) {
  const snap = useSyncExternalStore(audioManager.subscribe, audioManager.getSnapshot, audioManager.getSnapshot);
  const mine = !!src && snap.src === src;
  const status: AudioStatus = mine ? snap.status : "idle";

  // Stop playback whenever this screen unmounts or the source changes.
  useEffect(() => () => audioManager.stop(), [src]);

  const toggle = useCallback(() => { if (src) audioManager.toggle(src); }, [src]);
  const replay = useCallback(() => { if (src) audioManager.replay(src); }, [src]);
  const stop = useCallback(() => audioManager.stop(), []);

  return {
    status,
    error: mine ? snap.error : null,
    currentTime: mine ? snap.currentTime : 0,
    duration: mine ? snap.duration : 0,
    isPlaying: status === "playing",
    isLoading: status === "loading",
    available: !!src,
    toggle,
    replay,
    stop,
  };
}
