import { useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Check, ChevronDown, Volume2, BookOpen, AlertCircle } from "lucide-react";
import { audioManager } from "@/lib/audio-manager";
import {
  buildVerifiedUnderstandingCheckpoint,
  buildWordMeaningQuestions,
  getCanonicalWords,
  splitTafsirParagraphs,
} from "@/lib/learning-engine";
import { RecitationPlayer } from "@/components/recitation-player";
import { QuranText } from "@/components/quran-text";
import { ArchFrame } from "@/components/ornament";
import type { Ayah, QuranWord } from "@/types/learning";
import { cn } from "@/lib/utils";

/* ---------------- A. Listen & Read ---------------- */

export function ListenAndReadActivity({
  ayah,
  onListen,
}: {
  ayah: Ayah;
  onListen?: () => void;
}) {
  return (
    <div className="space-y-5" data-testid="activity-listen-read">
      <ArchFrame>
        <QuranText
          className="text-center text-[34px] sm:text-[40px]"
          testId="text-ayah-uthmani"
        >
          {ayah.textUthmani}
        </QuranText>
      </ArchFrame>

      <div className="rounded-[24px] border border-card-border bg-card p-4 shadow-sm">
        <RecitationPlayer
          src={ayah.recitation?.audioUrl ?? null}
          reciter={ayah.recitation?.reciterName}
          onPlay={onListen}
          showSpeedControls
        />
      </div>
    </div>
  );
}

/* ---------------- B. Translation ---------------- */

export function TranslationActivity({ ayah }: { ayah: Ayah }) {
  return (
    <div className="space-y-5" data-testid="activity-translation">
      <ArchFrame>
        <QuranText className="text-center text-[30px] sm:text-[36px]">
          {ayah.textUthmani}
        </QuranText>
      </ArchFrame>

      <div className="rounded-[26px] border border-card-border bg-card p-6 shadow-sm">
        {ayah.translation ? (
          <>
            <p className="text-[10.5px] font-semibold uppercase tracking-[0.2em] text-emerald">
              Verified English Translation
            </p>
            <p
              className="mt-3 font-display text-[21px] leading-relaxed text-forest"
              data-testid="text-translation"
            >
              {ayah.translation.text}
            </p>
            <p
              className="mt-4 border-t border-border pt-3 text-xs text-muted-foreground"
              data-testid="text-translation-source"
            >
              Source: {ayah.translation.resourceName}
              {ayah.translation.authorName &&
              ayah.translation.authorName !== ayah.translation.resourceName
                ? ` (${ayah.translation.authorName})`
                : ""}
            </p>
          </>
        ) : (
          <p className="text-sm text-muted-foreground">
            Verified translation is currently unavailable for this ayah.
          </p>
        )}
      </div>
    </div>
  );
}

/* ---------------- C. Word Meanings ---------------- */

export function WordMeaningsActivity({ ayah }: { ayah: Ayah }) {
  const words = useMemo(() => getCanonicalWords(ayah), [ayah]);
  const [selected, setSelected] = useState<QuranWord | null>(words[0] ?? null);
  const [revealedIds, setRevealedIds] = useState<Set<number>>(
    () => new Set(words[0] ? [words[0].id] : []),
  );

  const handleTapWord = (word: QuranWord) => {
    setSelected(word);
    setRevealedIds((prev) => {
      const next = new Set(prev);
      next.add(word.id);
      return next;
    });
    if (word.audioUrl) {
      void audioManager.play(word.audioUrl, { repeatMode: "once" });
    }
  };

  return (
    <div className="space-y-5" data-testid="activity-word-meanings">
      <p className="text-center text-sm text-muted-foreground">
        Tap each Arabic word in order to reveal its verified meaning and hear its pronunciation.
      </p>

      <div
        dir="rtl"
        lang="ar"
        translate="no"
        className="flex flex-wrap justify-center gap-2.5 rounded-[26px] border border-card-border bg-card p-5 shadow-sm"
        data-testid="list-words"
      >
        {words.map((word) => {
          const isSelected = selected?.id === word.id;
          const isRevealed = revealedIds.has(word.id);
          return (
            <button
              key={word.id}
              type="button"
              onClick={() => handleTapWord(word)}
              data-testid={`word-chip-${word.position}`}
              aria-pressed={isSelected}
              className={cn(
                "rounded-2xl border px-4 py-2.5 text-center transition-all active:scale-95",
                isSelected
                  ? "border-forest bg-forest text-ivory shadow-md"
                  : isRevealed
                    ? "border-emerald/40 bg-emerald/10 text-forest"
                    : "border-border bg-ivory text-forest hover:border-gold",
              )}
            >
              <span className="block font-arabic text-[26px] leading-[1.8]">
                {word.textUthmani}
              </span>
            </button>
          );
        })}
      </div>

      <AnimatePresence mode="wait">
        {selected && (
          <motion.div
            key={selected.id}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.2 }}
            className="flex items-center justify-between gap-4 rounded-[24px] border border-gold/40 bg-parchment/60 px-5 py-4"
            data-testid="word-detail-card"
          >
            <div className="min-w-0">
              <p className="text-[10.5px] uppercase tracking-[0.18em] text-emerald">
                Word {selected.position} of {words.length}
              </p>
              <p
                className="mt-1 font-display text-xl text-forest"
                data-testid="text-selected-word-meaning"
              >
                {selected.meaningEnglish ?? "Meaning unavailable"}
              </p>
            </div>
            <div className="flex items-center gap-3">
              <QuranText as="span" className="text-3xl !leading-[1.6] text-forest">
                {selected.textUthmani}
              </QuranText>
              {selected.audioUrl && (
                <button
                  type="button"
                  onClick={() =>
                    void audioManager.play(selected.audioUrl!, {
                      repeatMode: "once",
                    })
                  }
                  aria-label={`Play pronunciation for word ${selected.position}`}
                  data-testid="button-play-word"
                  className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-forest text-ivory shadow-sm active:scale-90"
                >
                  <Volume2 className="h-4 w-4" />
                </button>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <p className="text-center text-xs text-muted-foreground">
        {revealedIds.size} of {words.length} words explored
      </p>
    </div>
  );
}

/* ---------------- D. Tafsir ---------------- */

export function TafsirActivity({ ayah }: { ayah: Ayah }) {
  const [expanded, setExpanded] = useState(false);
  const paragraphs = useMemo(
    () => splitTafsirParagraphs(ayah.tafsir?.text),
    [ayah.tafsir?.text],
  );

  const previewCount = 2;
  const visible = expanded ? paragraphs : paragraphs.slice(0, previewCount);
  const hasMore = paragraphs.length > previewCount;

  return (
    <div className="space-y-4" data-testid="activity-tafsir">
      <div className="rounded-[24px] border border-card-border bg-card px-5 py-4 shadow-sm">
        <QuranText className="text-center text-2xl sm:text-3xl">
          {ayah.textUthmani}
        </QuranText>
      </div>

      <div className="rounded-[26px] border border-card-border bg-card p-5 shadow-sm">
        {ayah.tafsir && paragraphs.length > 0 ? (
          <>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-emerald">
                <BookOpen className="h-4 w-4" />
                <span className="text-[11px] font-semibold uppercase tracking-[0.18em]">
                  {ayah.tafsir.resourceName}
                </span>
              </div>
              {ayah.tafsir.isGrouped && ayah.tafsir.groupedVerseRange && (
                <span
                  className="rounded-full bg-parchment px-2.5 py-0.5 text-[11px] text-ink"
                  data-testid="badge-grouped-tafsir"
                >
                  Grouped commentary ({ayah.tafsir.groupedVerseRange})
                </span>
              )}
            </div>

            <div className="mt-4 space-y-3.5 text-[14.5px] leading-relaxed text-ink/85">
              {visible.map((para, idx) => (
                <p key={idx}>{para}</p>
              ))}
            </div>

            {hasMore && (
              <button
                type="button"
                onClick={() => setExpanded((v) => !v)}
                data-testid="button-expand-tafsir"
                className="mt-4 inline-flex items-center gap-1.5 rounded-full border border-emerald/40 px-4 py-2 text-xs font-medium text-emerald hover:bg-emerald/5"
              >
                <span>
                  {expanded
                    ? "Show summary paragraphs"
                    : `Read full tafsir (${paragraphs.length - previewCount} more paragraphs)`}
                </span>
                <ChevronDown
                  className={cn(
                    "h-3.5 w-3.5 transition-transform",
                    expanded && "rotate-180",
                  )}
                />
              </button>
            )}

            <p className="mt-4 border-t border-border pt-3 text-xs text-muted-foreground">
              Source: {ayah.tafsir.resourceName}
              {ayah.tafsir.authorName ? ` — ${ayah.tafsir.authorName}` : ""} via
              Quran Foundation. Original commentary preserved without AI alteration.
            </p>
          </>
        ) : (
          <p className="text-sm text-muted-foreground">
            Verified tafsir commentary is currently unavailable for this ayah.
          </p>
        )}
      </div>
    </div>
  );
}

/* ---------------- E. Word Meaning Practice ---------------- */

export function WordMeaningPracticeActivity({
  ayah,
  allAyahs,
  onComplete,
}: {
  ayah: Ayah;
  allAyahs: Ayah[];
  onComplete: () => void;
}) {
  const questions = useMemo(
    () => buildWordMeaningQuestions(ayah, allAyahs),
    [ayah, allAyahs],
  );
  const [index, setIndex] = useState(0);
  const [wrongOption, setWrongOption] = useState<string | null>(null);
  const [solved, setSolved] = useState(false);

  if (questions.length === 0) {
    return (
      <div className="rounded-[26px] border border-card-border bg-card p-6 text-center">
        <p className="text-sm text-muted-foreground">
          Word meaning practice is unavailable because verified word meanings were not returned.
        </p>
        <button
          type="button"
          onClick={onComplete}
          className="mt-4 rounded-full bg-forest px-5 py-2.5 text-sm text-ivory"
        >
          Mark step reviewed
        </button>
      </div>
    );
  }

  const q = questions[index];
  const isLast = index >= questions.length - 1;

  const handleChoose = (option: string) => {
    if (solved) return;
    if (option === q.correctMeaning) {
      setWrongOption(null);
      setSolved(true);
      if (isLast) {
        onComplete();
      } else {
        setTimeout(() => {
          setIndex((i) => i + 1);
          setSolved(false);
        }, 550);
      }
    } else {
      setWrongOption(option);
    }
  };

  return (
    <div className="space-y-5" data-testid="activity-word-practice">
      <div className="flex items-center justify-between text-xs text-muted-foreground">
        <span>Word meaning practice</span>
        <span className="tabular-nums">
          {index + 1} / {questions.length}
        </span>
      </div>

      <div className="rounded-[26px] border border-card-border bg-card p-6 text-center shadow-sm">
        <p className="text-xs text-muted-foreground">
          Choose the verified English meaning
        </p>
        <div className="mt-4 flex items-center justify-center gap-3">
          <QuranText as="span" className="text-4xl !leading-[1.8] text-forest">
            {q.arabicWord}
          </QuranText>
          {q.audioUrl && (
            <button
              type="button"
              onClick={() =>
                void audioManager.play(q.audioUrl!, { repeatMode: "once" })
              }
              aria-label="Hear word pronunciation"
              className="grid h-10 w-10 place-items-center rounded-full border border-border text-forest hover:border-gold"
            >
              <Volume2 className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>

      <div className="space-y-2.5" role="group" aria-label="Meaning choices">
        {q.options.map((option) => {
          const isCorrectSolved = solved && option === q.correctMeaning;
          const isWrong = wrongOption === option;
          return (
            <button
              key={option}
              type="button"
              onClick={() => handleChoose(option)}
              data-testid={`mcq-option-${option}`}
              className={cn(
                "flex w-full items-center justify-between rounded-2xl border px-5 py-4 text-left text-[15px] transition-all active:scale-[0.99]",
                isCorrectSolved
                  ? "border-emerald bg-emerald/15 font-medium text-forest"
                  : isWrong
                    ? "border-amber-500/70 bg-amber-50 text-amber-900"
                    : "border-card-border bg-card text-ink hover:border-gold",
              )}
            >
              <span>{option}</span>
              {isCorrectSolved && <Check className="h-4 w-4 text-emerald" />}
              {isWrong && <AlertCircle className="h-4 w-4 text-amber-600" />}
            </button>
          );
        })}
      </div>

      {wrongOption && (
        <p
          className="rounded-xl bg-amber-50 px-4 py-2.5 text-center text-xs text-amber-900"
          data-testid="feedback-amber"
        >
          Not quite — try another meaning right away.
        </p>
      )}
    </div>
  );
}

/* ---------------- F. Understanding Checkpoint ---------------- */

export function UnderstandingCheckpointActivity({
  ayah,
  allAyahs,
  onComplete,
}: {
  ayah: Ayah;
  allAyahs: Ayah[];
  onComplete: () => void;
}) {
  const question = useMemo(
    () => buildVerifiedUnderstandingCheckpoint(ayah, allAyahs),
    [ayah, allAyahs],
  );
  const [wrongOption, setWrongOption] = useState<string | null>(null);
  const [solved, setSolved] = useState(false);

  if (!question) {
    return (
      <div className="rounded-[26px] border border-card-border bg-card p-6 text-center">
        <p className="text-sm text-muted-foreground">
          Checkpoint question unavailable for this ayah.
        </p>
        <button
          type="button"
          onClick={onComplete}
          className="mt-4 rounded-full bg-forest px-5 py-2.5 text-sm text-ivory"
        >
          Complete Understanding
        </button>
      </div>
    );
  }

  const handleChoose = (option: string) => {
    if (solved) return;
    if (option === question.correctAnswer) {
      setWrongOption(null);
      setSolved(true);
      onComplete();
    } else {
      setWrongOption(option);
    }
  };

  return (
    <div className="space-y-5" data-testid="activity-understanding-checkpoint">
      <div className="rounded-[26px] border border-card-border bg-card p-5 text-center shadow-sm">
        <p className="text-[10.5px] font-semibold uppercase tracking-[0.2em] text-emerald">
          Understanding Checkpoint
        </p>
        <QuranText className="mt-3 text-center text-2xl sm:text-3xl">
          {ayah.textUthmani}
        </QuranText>
        <p className="mt-3 text-sm text-muted-foreground">{question.prompt}</p>
      </div>

      <div className="space-y-2.5">
        {question.options.map((option, i) => {
          const isCorrect = solved && option === question.correctAnswer;
          const isWrong = wrongOption === option;
          return (
            <button
              key={i}
              type="button"
              onClick={() => handleChoose(option)}
              data-testid={`checkpoint-option-${i}`}
              className={cn(
                "flex w-full items-start justify-between gap-3 rounded-2xl border p-4 text-left text-[14.5px] leading-relaxed transition-all active:scale-[0.99]",
                isCorrect
                  ? "border-emerald bg-emerald/15 font-medium text-forest"
                  : isWrong
                    ? "border-amber-500/70 bg-amber-50 text-amber-900"
                    : "border-card-border bg-card text-ink hover:border-gold",
              )}
            >
              <span>{option}</span>
              {isCorrect && <Check className="mt-1 h-4 w-4 shrink-0 text-emerald" />}
              {isWrong && (
                <AlertCircle className="mt-1 h-4 w-4 shrink-0 text-amber-600" />
              )}
            </button>
          );
        })}
      </div>

      {wrongOption && (
        <p
          className="rounded-xl bg-amber-50 px-4 py-2.5 text-center text-xs text-amber-900"
          data-testid="feedback-amber"
        >
          Not quite — compare with the Arabic ayah and try again immediately.
        </p>
      )}

      <p className="text-center text-[11px] text-muted-foreground">
        Grounded directly in {question.sourceLabel}. Additional authored tafsir
        questions are paused pending scholarly review.
      </p>
    </div>
  );
}
