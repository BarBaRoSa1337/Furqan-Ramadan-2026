import type { VerseTiming } from "@/types/learning";

export type AudioStatus =
  | "idle"
  | "loading"
  | "playing"
  | "paused"
  | "ended"
  | "error";

export type RepeatMode = "once" | "3x" | "5x" | "loop";

export interface AudioSnapshot {
  src: string | null;
  status: AudioStatus;
  error: string | null;
  currentTime: number;
  duration: number;
  playbackRate: number;
  repeatMode: RepeatMode;
  completedRepeats: number;
  targetRepeats: number | null;
}

type Listener = () => void;

export function repeatModeTarget(mode: RepeatMode): number | null {
  if (mode === "once") return 1;
  if (mode === "3x") return 3;
  if (mode === "5x") return 5;
  return null; // continuous loop
}

/**
 * Pure helper: resolves the active verse key & 1-based canonical word position
 * for a given playback time (in seconds) using validated millisecond segments.
 * Returns null if no reliable segment matches.
 */
export function findActiveWordAtTime(
  timestamps: VerseTiming[] | null | undefined,
  currentTimeSeconds: number,
): { verseKey: string; wordPosition: number | null } | null {
  if (!timestamps || timestamps.length === 0) return null;
  if (!Number.isFinite(currentTimeSeconds) || currentTimeSeconds < 0) return null;
  const ms = currentTimeSeconds * 1000;

  for (const vt of timestamps) {
    if (ms >= vt.timestampFromMs && ms < vt.timestampToMs) {
      const seg = vt.segments.find((s) => ms >= s.startMs && ms < s.endMs);
      return {
        verseKey: vt.verseKey,
        wordPosition: seg ? seg.wordPosition : null,
      };
    }
  }
  return null;
}

/**
 * Single real HTMLAudioElement for the entire app:
 * guarantees only one audio stream (word, ayah, or surah) can ever play at once.
 */
class AudioManager {
  private el: HTMLAudioElement | null = null;
  private snap: AudioSnapshot = {
    src: null,
    status: "idle",
    error: null,
    currentTime: 0,
    duration: 0,
    playbackRate: 1,
    repeatMode: "once",
    completedRepeats: 0,
    targetRepeats: 1,
  };
  private listeners = new Set<Listener>();

  private ensure(): HTMLAudioElement {
    if (this.el) return this.el;
    const el = new Audio();
    el.preload = "none";
    el.playbackRate = this.snap.playbackRate;

    el.addEventListener("waiting", () => this.patch({ status: "loading" }));
    el.addEventListener("loadstart", () => {
      if (this.snap.status !== "idle") this.patch({ status: "loading" });
    });
    el.addEventListener("playing", () =>
      this.patch({ status: "playing", error: null }),
    );
    el.addEventListener("pause", () => {
      if (this.snap.status === "playing" || this.snap.status === "loading") {
        this.patch({ status: el.ended ? "ended" : "paused" });
      }
    });
    el.addEventListener("ended", () => {
      const nextCount = this.snap.completedRepeats + 1;
      const target = this.snap.targetRepeats;
      if (target === null || nextCount < target) {
        this.patch({ completedRepeats: nextCount });
        el.currentTime = 0;
        void el.play().catch(() => {
          this.patch({
            status: "error",
            error: "Playback could not repeat automatically. Tap play to continue.",
          });
        });
      } else {
        this.patch({ status: "ended", completedRepeats: nextCount });
      }
    });
    el.addEventListener("timeupdate", () =>
      this.patch({ currentTime: el.currentTime }),
    );
    el.addEventListener("durationchange", () =>
      this.patch({
        duration: Number.isFinite(el.duration) ? el.duration : 0,
      }),
    );
    el.addEventListener("loadedmetadata", () =>
      this.patch({
        duration: Number.isFinite(el.duration) ? el.duration : 0,
      }),
    );
    el.addEventListener("error", () => {
      if (!this.snap.src) return;
      this.patch({
        status: "error",
        error:
          "The recitation could not be loaded. Check your connection and try again.",
      });
    });

    this.el = el;
    return el;
  }

  private patch(p: Partial<AudioSnapshot>) {
    this.snap = { ...this.snap, ...p };
    this.listeners.forEach((l) => l());
  }

  getSnapshot = () => this.snap;

  subscribe = (l: Listener) => {
    this.listeners.add(l);
    return () => {
      this.listeners.delete(l);
    };
  };

  setPlaybackRate(rate: number) {
    const safeRate = Math.min(2, Math.max(0.5, rate));
    if (this.el) this.el.playbackRate = safeRate;
    this.patch({ playbackRate: safeRate });
  }

  setRepeatMode(mode: RepeatMode) {
    this.patch({
      repeatMode: mode,
      targetRepeats: repeatModeTarget(mode),
      completedRepeats: 0,
    });
  }

  seek(seconds: number) {
    if (!this.el || !this.snap.src) return;
    const clamped = Math.max(
      0,
      Math.min(this.snap.duration || seconds, seconds),
    );
    this.el.currentTime = clamped;
    this.patch({ currentTime: clamped });
  }

  async play(src: string, options?: { repeatMode?: RepeatMode }) {
    const el = this.ensure();
    const repeatMode = options?.repeatMode ?? this.snap.repeatMode;
    const changingTrack = this.snap.src !== src;

    if (changingTrack) {
      el.pause();
      el.src = src;
      el.playbackRate = this.snap.playbackRate;
      this.patch({
        src,
        currentTime: 0,
        duration: 0,
        repeatMode,
        targetRepeats: repeatModeTarget(repeatMode),
        completedRepeats: 0,
      });
    } else if (this.snap.status === "ended") {
      el.currentTime = 0;
      this.patch({
        completedRepeats: 0,
        repeatMode,
        targetRepeats: repeatModeTarget(repeatMode),
      });
    }

    this.patch({ status: "loading", error: null });
    try {
      await el.play();
    } catch (e) {
      if (e instanceof DOMException && e.name === "AbortError") return;
      this.patch({
        status: "error",
        error: "Playback was blocked or failed. Tap play to try again.",
      });
    }
  }

  pause() {
    this.el?.pause();
  }

  toggle(src: string, options?: { repeatMode?: RepeatMode }) {
    if (
      this.snap.src === src &&
      (this.snap.status === "playing" || this.snap.status === "loading")
    ) {
      this.pause();
    } else {
      void this.play(src, options);
    }
  }

  replay(src: string) {
    const el = this.ensure();
    if (this.snap.src === src) {
      el.currentTime = 0;
      this.patch({ completedRepeats: 0, currentTime: 0 });
    }
    void this.play(src);
  }

  stop() {
    if (!this.el) return;
    this.el.pause();
    this.el.removeAttribute("src");
    this.el.load();
    this.snap = {
      ...this.snap,
      src: null,
      status: "idle",
      error: null,
      currentTime: 0,
      duration: 0,
      completedRepeats: 0,
    };
    this.listeners.forEach((l) => l());
  }
}

export const audioManager = new AudioManager();
