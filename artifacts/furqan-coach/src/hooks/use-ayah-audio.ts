import { useCallback, useEffect, useSyncExternalStore } from "react";
import {
  audioManager,
  type AudioStatus,
  type RepeatMode,
} from "@/lib/audio-manager";

export function useAyahAudio(
  src: string | null,
  options?: { stopOnUnmount?: boolean },
) {
  const stopOnUnmount = options?.stopOnUnmount ?? true;
  const snap = useSyncExternalStore(
    audioManager.subscribe,
    audioManager.getSnapshot,
    audioManager.getSnapshot,
  );
  const mine = !!src && snap.src === src;
  const status: AudioStatus = mine ? snap.status : "idle";

  useEffect(() => {
    if (!stopOnUnmount) return;
    return () => {
      if (src && audioManager.getSnapshot().src === src) {
        audioManager.stop();
      }
    };
  }, [src, stopOnUnmount]);

  const toggle = useCallback(() => {
    if (src) audioManager.toggle(src);
  }, [src]);

  const replay = useCallback(() => {
    if (src) audioManager.replay(src);
  }, [src]);

  const stop = useCallback(() => audioManager.stop(), []);

  const seek = useCallback(
    (seconds: number) => {
      if (mine) audioManager.seek(seconds);
    },
    [mine],
  );

  const setPlaybackRate = useCallback((rate: number) => {
    audioManager.setPlaybackRate(rate);
  }, []);

  const setRepeatMode = useCallback((mode: RepeatMode) => {
    audioManager.setRepeatMode(mode);
  }, []);

  return {
    status,
    error: mine ? snap.error : null,
    currentTime: mine ? snap.currentTime : 0,
    duration: mine ? snap.duration : 0,
    playbackRate: snap.playbackRate,
    repeatMode: snap.repeatMode,
    completedRepeats: mine ? snap.completedRepeats : 0,
    targetRepeats: snap.targetRepeats,
    isPlaying: status === "playing",
    isLoading: status === "loading",
    available: !!src,
    toggle,
    replay,
    stop,
    seek,
    setPlaybackRate,
    setRepeatMode,
  };
}
