export type AudioStatus = "idle" | "loading" | "playing" | "paused" | "ended" | "error";

export interface AudioSnapshot {
  src: string | null;
  status: AudioStatus;
  error: string | null;
  currentTime: number;
  duration: number;
}

type Listener = () => void;

/** One real HTMLAudioElement for the whole app: only one recitation can ever play at once. */
class AudioManager {
  private el: HTMLAudioElement | null = null;
  private snap: AudioSnapshot = { src: null, status: "idle", error: null, currentTime: 0, duration: 0 };
  private listeners = new Set<Listener>();

  private ensure(): HTMLAudioElement {
    if (this.el) return this.el;
    const el = new Audio();
    el.preload = "none";
    el.addEventListener("waiting", () => this.patch({ status: "loading" }));
    el.addEventListener("loadstart", () => { if (this.snap.status !== "idle") this.patch({ status: "loading" }); });
    el.addEventListener("playing", () => this.patch({ status: "playing", error: null }));
    el.addEventListener("pause", () => { if (this.snap.status === "playing" || this.snap.status === "loading") this.patch({ status: el.ended ? "ended" : "paused" }); });
    el.addEventListener("ended", () => this.patch({ status: "ended" }));
    el.addEventListener("timeupdate", () => this.patch({ currentTime: el.currentTime }));
    el.addEventListener("durationchange", () => this.patch({ duration: Number.isFinite(el.duration) ? el.duration : 0 }));
    el.addEventListener("error", () => {
      if (!this.snap.src) return;
      this.patch({ status: "error", error: "The recitation could not be loaded. Check your connection and try again." });
    });
    this.el = el;
    return el;
  }

  private patch(p: Partial<AudioSnapshot>) {
    this.snap = { ...this.snap, ...p };
    this.listeners.forEach((l) => l());
  }

  getSnapshot = () => this.snap;
  subscribe = (l: Listener) => { this.listeners.add(l); return () => { this.listeners.delete(l); }; };

  async play(src: string) {
    const el = this.ensure();
    if (this.snap.src !== src) {
      el.pause();
      el.src = src;
      this.patch({ src, currentTime: 0, duration: 0 });
    }
    this.patch({ status: "loading", error: null });
    try {
      await el.play();
    } catch (e) {
      if (e instanceof DOMException && e.name === "AbortError") return;
      this.patch({ status: "error", error: "Playback was blocked or failed. Tap play to try again." });
    }
  }

  pause() { this.el?.pause(); }

  toggle(src: string) {
    if (this.snap.src === src && (this.snap.status === "playing" || this.snap.status === "loading")) this.pause();
    else void this.play(src);
  }

  replay(src: string) {
    const el = this.ensure();
    if (this.snap.src === src) el.currentTime = 0;
    void this.play(src);
  }

  stop() {
    if (!this.el) return;
    this.el.pause();
    this.el.removeAttribute("src");
    this.el.load();
    this.snap = { src: null, status: "idle", error: null, currentTime: 0, duration: 0 };
    this.listeners.forEach((l) => l());
  }
}

export const audioManager = new AudioManager();
