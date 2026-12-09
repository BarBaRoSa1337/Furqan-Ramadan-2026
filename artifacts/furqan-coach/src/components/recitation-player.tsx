import { AnimatePresence, motion } from "framer-motion";
import { Loader2, Pause, Play, Repeat, RotateCcw, VolumeX } from "lucide-react";
import { useAyahAudio } from "@/hooks/use-ayah-audio";
import type { RepeatMode } from "@/lib/audio-manager";
import { cn } from "@/lib/utils";

const SPEEDS = [0.75, 1, 1.25] as const;
const REPEATS: { mode: RepeatMode; label: string }[] = [
  { mode: "once", label: "1x" },
  { mode: "3x", label: "3x" },
  { mode: "5x", label: "5x" },
  { mode: "loop", label: "Loop" },
];

export const fmtAudioTime = (s: number) => {
  if (!Number.isFinite(s) || s <= 0) return "0:00";
  const m = Math.floor(s / 60);
  return `${m}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
};

interface RecitationPlayerProps {
  src: string | null;
  reciter?: string | null;
  onPlay?: () => void;
  showRepeatControls?: boolean;
  showSpeedControls?: boolean;
  compact?: boolean;
}

export function RecitationPlayer({
  src,
  reciter,
  onPlay,
  showRepeatControls = false,
  showSpeedControls = true,
  compact = false,
}: RecitationPlayerProps) {
  const audio = useAyahAudio(src);

  if (!src) {
    return (
      <div
        className="flex items-center gap-3 rounded-2xl bg-parchment/70 p-4"
        data-testid="audio-unavailable"
      >
        <div className="grid h-11 w-11 place-items-center rounded-full bg-ivory text-muted-foreground">
          <VolumeX className="h-5 w-5" />
        </div>
        <div>
          <p className="text-sm font-medium text-ink">Recitation unavailable</p>
          <p className="text-xs text-muted-foreground">
            Audio plays only from a verified Quran Foundation source.
          </p>
        </div>
      </div>
    );
  }

  const handleToggle = () => {
    if (!audio.isPlaying) onPlay?.();
    audio.toggle();
  };

  const repeatStatus =
    audio.repeatMode === "loop"
      ? "Looping"
      : audio.targetRepeats && audio.targetRepeats > 1
        ? `Repeat ${Math.min(audio.completedRepeats + 1, audio.targetRepeats)}/${audio.targetRepeats}`
        : null;

  return (
    <div data-testid="audio-player" className="space-y-3">
      <div className="flex items-center gap-3.5">
        <motion.button
          type="button"
          whileTap={{ scale: 0.92 }}
          onClick={handleToggle}
          aria-label={audio.isPlaying ? "Pause recitation" : "Play recitation"}
          data-testid="button-audio-toggle"
          className={cn(
            "relative grid shrink-0 place-items-center rounded-full bg-forest text-ivory shadow-md",
            compact ? "h-12 w-12" : "h-14 w-14",
          )}
        >
          {audio.isPlaying && (
            <motion.span
              className="absolute inset-0 rounded-full border border-gold"
              initial={{ scale: 1, opacity: 0.7 }}
              animate={{ scale: 1.32, opacity: 0 }}
              transition={{ duration: 1.8, repeat: Infinity, ease: "easeOut" }}
            />
          )}
          <AnimatePresence mode="wait" initial={false}>
            <motion.span
              key={audio.status}
              initial={{ opacity: 0, scale: 0.7 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.7 }}
              transition={{ duration: 0.15 }}
            >
              {audio.isLoading ? (
                <Loader2 className="h-5 w-5 animate-spin" />
              ) : audio.isPlaying ? (
                <Pause className="h-5 w-5" />
              ) : (
                <Play className="ml-0.5 h-5 w-5" />
              )}
            </motion.span>
          </AnimatePresence>
        </motion.button>

        <div className="min-w-0 flex-1">
          <div className="flex items-center justify-between gap-2">
            <p
              className="truncate text-sm font-medium text-ink"
              data-testid="text-reciter"
            >
              {reciter ?? "Recitation"}
            </p>
            {repeatStatus && (
              <span className="shrink-0 rounded-full bg-emerald/10 px-2 py-0.5 text-[10.5px] font-medium text-emerald">
                {repeatStatus}
              </span>
            )}
          </div>

          <p
            className="text-xs text-muted-foreground"
            data-testid="text-audio-status"
          >
            {audio.isLoading
              ? "Loading recitation..."
              : audio.isPlaying
                ? "Reciting"
                : audio.status === "ended"
                  ? "Finished — listen again"
                  : audio.status === "paused"
                    ? "Paused"
                    : "Tap to listen"}
          </p>

          <div className="mt-2 flex items-center gap-2">
            <span className="w-8 text-[11px] tabular-nums text-muted-foreground">
              {fmtAudioTime(audio.currentTime)}
            </span>
            <input
              type="range"
              aria-label="Seek recitation"
              data-testid="slider-audio-seek"
              min={0}
              max={audio.duration || 0}
              step={0.1}
              value={Math.min(audio.currentTime, audio.duration || 0)}
              disabled={!audio.duration}
              onChange={(e) => audio.seek(Number(e.target.value))}
              className="h-1.5 flex-1 cursor-pointer appearance-none rounded-full bg-parchment accent-emerald disabled:cursor-default disabled:opacity-50"
            />
            <span className="w-8 text-right text-[11px] tabular-nums text-muted-foreground">
              {fmtAudioTime(audio.duration)}
            </span>
          </div>
        </div>

        <motion.button
          type="button"
          whileTap={{ rotate: -120, scale: 0.92 }}
          onClick={() => {
            onPlay?.();
            audio.replay();
          }}
          aria-label="Replay recitation"
          data-testid="button-audio-replay"
          className="grid h-10 w-10 shrink-0 place-items-center rounded-full border border-border text-ink hover:border-gold"
        >
          <RotateCcw className="h-4 w-4" />
        </motion.button>
      </div>

      {(showSpeedControls || showRepeatControls) && (
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border/70 pt-2.5">
          {showSpeedControls && (
            <div className="flex items-center gap-1" role="group" aria-label="Playback speed">
              {SPEEDS.map((rate) => (
                <button
                  key={rate}
                  type="button"
                  onClick={() => audio.setPlaybackRate(rate)}
                  data-testid={`button-speed-${rate}`}
                  className={cn(
                    "rounded-full px-2.5 py-1 text-[11px] font-medium transition-colors",
                    audio.playbackRate === rate
                      ? "bg-forest text-ivory"
                      : "bg-parchment/80 text-ink/75 hover:bg-parchment",
                  )}
                >
                  {rate}x
                </button>
              ))}
            </div>
          )}

          {showRepeatControls && (
            <div className="flex items-center gap-1" role="group" aria-label="Repeat mode">
              <Repeat className="mr-0.5 h-3.5 w-3.5 text-muted-foreground" />
              {REPEATS.map((item) => (
                <button
                  key={item.mode}
                  type="button"
                  onClick={() => audio.setRepeatMode(item.mode)}
                  data-testid={`button-repeat-${item.mode}`}
                  className={cn(
                    "rounded-full px-2.5 py-1 text-[11px] font-medium transition-colors",
                    audio.repeatMode === item.mode
                      ? "bg-emerald text-ivory"
                      : "bg-parchment/80 text-ink/75 hover:bg-parchment",
                  )}
                >
                  {item.label}
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      <AnimatePresence>
        {audio.error && (
          <motion.p
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            className="rounded-xl bg-destructive/10 px-3 py-2 text-xs text-destructive"
            data-testid="text-audio-error"
          >
            {audio.error}
          </motion.p>
        )}
      </AnimatePresence>
    </div>
  );
}
