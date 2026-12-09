import { useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ChevronDown, Headphones } from "lucide-react";
import { useAyahAudio } from "@/hooks/use-ayah-audio";
import { findActiveWordAtTime } from "@/lib/audio-manager";
import { getCanonicalWords } from "@/lib/learning-engine";
import { RecitationPlayer } from "@/components/recitation-player";
import { QuranText } from "@/components/quran-text";
import type { Ayah, ChapterAudio, ReciterOption } from "@/types/learning";
import { cn } from "@/lib/utils";

interface SurahAudioPlayerProps {
  chapterAudio: ChapterAudio | null;
  ayahs: Ayah[];
  availableReciters: ReciterOption[];
  selectedReciterId: number | null;
  onSelectReciter: (reciterId: number) => void;
}

export function SurahAudioPlayer({
  chapterAudio,
  ayahs,
  availableReciters,
  selectedReciterId,
  onSelectReciter,
}: SurahAudioPlayerProps) {
  const [expanded, setExpanded] = useState(false);
  const src = chapterAudio?.audioUrl ?? null;
  const audio = useAyahAudio(src);

  const hasReliableSegments = useMemo(
    () =>
      Boolean(
        chapterAudio?.timestamps?.some((vt) => vt.segments.length > 0),
      ),
    [chapterAudio],
  );

  const activeWord = useMemo(() => {
    if (!hasReliableSegments || (!audio.isPlaying && audio.status !== "paused")) {
      return null;
    }
    return findActiveWordAtTime(chapterAudio?.timestamps, audio.currentTime);
  }, [hasReliableSegments, audio.isPlaying, audio.status, audio.currentTime, chapterAudio]);

  if (!chapterAudio) return null;

  return (
    <section
      className="rounded-[26px] border border-card-border bg-card p-4 shadow-sm"
      data-testid="surah-audio-player"
    >
      <div className="mb-3 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="grid h-8 w-8 place-items-center rounded-full bg-emerald/10 text-emerald">
            <Headphones className="h-4 w-4" />
          </span>
          <div>
            <p className="text-[10.5px] font-semibold uppercase tracking-[0.18em] text-emerald">
              Full Surah Recitation
            </p>
            <p className="text-xs text-muted-foreground">
              {hasReliableSegments
                ? "Word-synced recitation available"
                : "Continuous chapter recitation"}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setExpanded((v) => !v)}
          data-testid="button-toggle-surah-follow"
          className="inline-flex items-center gap-1 rounded-full border border-border px-3 py-1.5 text-xs text-forest hover:border-gold"
        >
          <span>{expanded ? "Hide text" : "Follow text"}</span>
          <ChevronDown
            className={cn(
              "h-3.5 w-3.5 transition-transform",
              expanded && "rotate-180",
            )}
          />
        </button>
      </div>

      {availableReciters.length > 1 && (
        <div
          className="mb-3 flex flex-wrap gap-1.5"
          role="group"
          aria-label="Choose reciter"
        >
          {availableReciters.map((r) => {
            const active =
              (selectedReciterId ??
                availableReciters.find((x) => x.isDefault)?.id) === r.id;
            return (
              <button
                key={r.id}
                type="button"
                onClick={() => onSelectReciter(r.id)}
                data-testid={`button-reciter-${r.id}`}
                className={cn(
                  "rounded-full border px-3 py-1 text-[11px] transition-colors",
                  active
                    ? "border-forest bg-forest text-ivory"
                    : "border-border bg-ivory text-ink/80 hover:border-gold",
                )}
              >
                {r.name}
              </button>
            );
          })}
        </div>
      )}

      <RecitationPlayer
        src={src}
        reciter={`${chapterAudio.reciterName}${chapterAudio.style ? ` · ${chapterAudio.style}` : ""}`}
        showRepeatControls
        showSpeedControls
        compact
      />

      <AnimatePresence>
        {expanded && ayahs.length > 0 && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            className="mt-4 space-y-2.5 overflow-hidden border-t border-border pt-4"
            data-testid="surah-follow-panel"
          >
            {ayahs.map((ayah) => {
              const isVerseActive = activeWord?.verseKey === ayah.verseKey;
              const words = getCanonicalWords(ayah);
              return (
                <div
                  key={ayah.verseKey}
                  className={cn(
                    "rounded-2xl px-3.5 py-2.5 transition-colors",
                    isVerseActive ? "bg-emerald/10" : "bg-ivory/70",
                  )}
                >
                  <div className="mb-1 flex items-center justify-between">
                    <span className="font-mono text-[10px] text-muted-foreground">
                      {ayah.verseKey}
                    </span>
                  </div>
                  <div
                    dir="rtl"
                    lang="ar"
                    translate="no"
                    className="flex flex-wrap justify-start gap-x-2 gap-y-1 font-arabic text-2xl leading-[2.1] text-forest"
                  >
                    {words.map((word) => {
                      const highlighted =
                        isVerseActive &&
                        activeWord?.wordPosition === word.position;
                      return (
                        <span
                          key={word.id}
                          className={cn(
                            "rounded-lg px-1 transition-colors",
                            highlighted && "bg-gold/35 text-forest",
                          )}
                        >
                          {word.textUthmani}
                        </span>
                      );
                    })}
                  </div>
                </div>
              );
            })}
            {!hasReliableSegments && (
              <p className="text-center text-[11px] text-muted-foreground">
                Live word highlighting is inactive because timing segments were not provided.
              </p>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
