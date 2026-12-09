import { AnimatePresence, motion } from "framer-motion";
import { Loader2, Pause, Play, RotateCcw, VolumeX } from "lucide-react";
import { useAyahAudio } from "@/hooks/use-ayah-audio";

const fmt = (s: number) => {
  if (!Number.isFinite(s) || s <= 0) return "0:00";
  const m = Math.floor(s / 60);
  return `${m}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
};

export function RecitationPlayer({ src, reciter, onPlay }: { src: string | null; reciter?: string | null; onPlay?: () => void }) {
  const audio = useAyahAudio(src);

  if (!src) {
    return (
      <div className="flex items-center gap-3 rounded-2xl bg-parchment/70 p-4" data-testid="audio-unavailable">
        <div className="grid h-11 w-11 place-items-center rounded-full bg-ivory text-muted-foreground"><VolumeX className="h-5 w-5" /></div>
        <div>
          <p className="text-sm font-medium text-ink">Recitation unavailable</p>
          <p className="text-xs text-muted-foreground">Audio plays only from a verified Quran Foundation source.</p>
        </div>
      </div>
    );
  }

  const progress = audio.duration ? audio.currentTime / audio.duration : 0;
  const handleToggle = () => {
    if (!audio.isPlaying) onPlay?.();
    audio.toggle();
  };

  return (
    <div data-testid="audio-player">
      <div className="flex items-center gap-4">
        <motion.button whileTap={{ scale: 0.92 }} onClick={handleToggle} aria-label={audio.isPlaying ? "Pause recitation" : "Play recitation"} data-testid="button-audio-toggle" className="relative grid h-16 w-16 shrink-0 place-items-center rounded-full bg-forest text-ivory shadow-md">
          {audio.isPlaying && <motion.span className="absolute inset-0 rounded-full border border-gold" initial={{ scale: 1, opacity: 0.7 }} animate={{ scale: 1.35, opacity: 0 }} transition={{ duration: 1.8, repeat: Infinity, ease: "easeOut" }} />}
          <AnimatePresence mode="wait" initial={false}>
            <motion.span key={audio.status} initial={{ opacity: 0, scale: 0.7 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.7 }} transition={{ duration: 0.15 }}>
              {audio.isLoading ? <Loader2 className="h-6 w-6 animate-spin" /> : audio.isPlaying ? <Pause className="h-6 w-6" /> : <Play className="ml-0.5 h-6 w-6" />}
            </motion.span>
          </AnimatePresence>
        </motion.button>
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-medium text-ink" data-testid="text-reciter">{reciter ?? "Recitation"}</p>
          <p className="text-xs text-muted-foreground" data-testid="text-audio-status">
            {audio.isLoading ? "Loading recitation..." : audio.isPlaying ? "Reciting" : audio.status === "ended" ? "Finished — listen again" : audio.status === "paused" ? "Paused" : "Tap to listen"}
          </p>
          <div className="mt-2.5 flex items-center gap-2">
            <div className="relative h-1 flex-1 overflow-hidden rounded-full bg-parchment">
              <motion.div className="absolute inset-y-0 left-0 rounded-full bg-gold" animate={{ width: `${progress * 100}%` }} transition={{ duration: 0.25, ease: "linear" }} />
            </div>
            <span className="text-[11px] tabular-nums text-muted-foreground">{fmt(audio.currentTime)}</span>
          </div>
        </div>
        <motion.button whileTap={{ rotate: -120, scale: 0.92 }} onClick={() => { onPlay?.(); audio.replay(); }} aria-label="Replay recitation" data-testid="button-audio-replay" className="grid h-10 w-10 shrink-0 place-items-center rounded-full border border-border text-ink hover:border-gold">
          <RotateCcw className="h-4 w-4" />
        </motion.button>
      </div>
      <AnimatePresence>
        {audio.error && (
          <motion.p initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }} className="mt-3 rounded-xl bg-destructive/10 px-3 py-2 text-xs text-destructive" data-testid="text-audio-error">
            {audio.error}
          </motion.p>
        )}
      </AnimatePresence>
    </div>
  );
}
