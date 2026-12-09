import { useEffect, useMemo, useRef, useState } from "react";
import { motion } from "framer-motion";
import {
  AlertCircle,
  Check,
  Eye,
  EyeOff,
  Lightbulb,
  Mic,
  RotateCcw,
  Square,
  Volume2,
} from "lucide-react";
import {
  buildMissingWordsPuzzle,
  buildShuffledWordBank,
  getCanonicalWords,
  isCorrectNextWord,
} from "@/lib/learning-engine";
import { RecitationPlayer } from "@/components/recitation-player";
import { QuranText } from "@/components/quran-text";
import { ArchFrame } from "@/components/ornament";
import type { Ayah, QuranWord } from "@/types/learning";
import { cn } from "@/lib/utils";

/* ---------------- A. Listen & Repeat ---------------- */

export function ListenAndRepeatActivity({
  ayah,
  onListen,
}: {
  ayah: Ayah;
  onListen?: () => void;
}) {
  const [showText, setShowText] = useState(true);

  return (
    <div className="space-y-5" data-testid="activity-listen-repeat">
      <div className="flex items-center justify-between">
        <p className="text-xs text-muted-foreground">
          Listen and repeat aloud at your own pace
        </p>
        <button
          type="button"
          onClick={() => setShowText((v) => !v)}
          data-testid="button-toggle-ayah-visibility"
          className="inline-flex items-center gap-1.5 rounded-full border border-border bg-card px-3 py-1.5 text-xs text-forest hover:border-gold"
        >
          {showText ? (
            <>
              <EyeOff className="h-3.5 w-3.5" /> Hide ayah
            </>
          ) : (
            <>
              <Eye className="h-3.5 w-3.5" /> Show ayah
            </>
          )}
        </button>
      </div>

      <ArchFrame>
        {showText ? (
          <QuranText className="text-center text-[32px] sm:text-[38px]">
            {ayah.textUthmani}
          </QuranText>
        ) : (
          <div className="py-6 text-center">
            <p className="font-display text-lg text-forest">Ayah hidden</p>
            <p className="mt-1 text-xs text-muted-foreground">
              Listen to the recitation and repeat from memory.
            </p>
          </div>
        )}
      </ArchFrame>

      <div className="rounded-[24px] border border-card-border bg-card p-4 shadow-sm">
        <RecitationPlayer
          src={ayah.recitation?.audioUrl ?? null}
          reciter={ayah.recitation?.reciterName}
          onPlay={onListen}
          showRepeatControls
          showSpeedControls
        />
      </div>
    </div>
  );
}

/* ---------------- B. Word Ordering ---------------- */

export function WordOrderingActivity({
  ayah,
  onComplete,
}: {
  ayah: Ayah;
  onComplete: () => void;
}) {
  const canonical = useMemo(() => getCanonicalWords(ayah), [ayah]);
  const [bank, setBank] = useState<QuranWord[]>(() =>
    buildShuffledWordBank(canonical),
  );
  const [placed, setPlaced] = useState<QuranWord[]>([]);
  const [wrongId, setWrongId] = useState<number | null>(null);

  useEffect(() => {
    setBank(buildShuffledWordBank(canonical));
    setPlaced([]);
    setWrongId(null);
  }, [canonical]);

  const placedIds = useMemo(() => new Set(placed.map((w) => w.id)), [placed]);
  const completed = placed.length === canonical.length && canonical.length > 0;

  const handleTap = (word: QuranWord) => {
    if (completed || placedIds.has(word.id)) return;
    if (isCorrectNextWord(canonical, placed.length, word)) {
      setWrongId(null);
      const nextPlaced = [...placed, word];
      setPlaced(nextPlaced);
      if (nextPlaced.length === canonical.length) {
        onComplete();
      }
    } else {
      setWrongId(word.id);
      setTimeout(() => setWrongId((curr) => (curr === word.id ? null : curr)), 650);
    }
  };

  return (
    <div className="space-y-5" data-testid="activity-word-ordering">
      <p className="text-center text-sm text-muted-foreground">
        Tap the words in their exact Quranic order (right to left).
      </p>

      <div
        dir="rtl"
        lang="ar"
        translate="no"
        className="min-h-[104px] rounded-[26px] border border-gold/50 bg-card p-5 shadow-sm"
        data-testid="word-ordering-answer"
      >
        {placed.length === 0 ? (
          <p dir="ltr" className="py-4 text-center text-xs text-muted-foreground">
            Your assembled ayah will appear here from right to left.
          </p>
        ) : (
          <div className="flex flex-wrap justify-start gap-2">
            {placed.map((w) => (
              <motion.span
                key={w.id}
                initial={{ opacity: 0, scale: 0.85 }}
                animate={{ opacity: 1, scale: 1 }}
                className="rounded-xl bg-emerald/15 px-3 py-1.5 font-arabic text-2xl leading-[1.8] text-forest"
              >
                {w.textUthmani}
              </motion.span>
            ))}
          </div>
        )}
      </div>

      <div
        dir="rtl"
        lang="ar"
        translate="no"
        className="flex flex-wrap justify-center gap-2.5"
        data-testid="word-ordering-bank"
      >
        {bank.map((word) => {
          const used = placedIds.has(word.id);
          const isWrong = wrongId === word.id;
          return (
            <button
              key={word.id}
              type="button"
              disabled={used}
              onClick={() => handleTap(word)}
              data-testid={`order-word-${word.position}`}
              className={cn(
                "rounded-2xl border px-4 py-2 font-arabic text-2xl leading-[1.8] transition-all active:scale-95",
                used
                  ? "border-transparent bg-parchment/40 text-transparent"
                  : isWrong
                    ? "border-amber-500 bg-amber-50 text-amber-900"
                    : "border-card-border bg-card text-forest shadow-sm hover:border-gold",
              )}
            >
              {word.textUthmani}
            </button>
          );
        })}
      </div>

      {wrongId !== null && (
        <p
          className="rounded-xl bg-amber-50 px-4 py-2 text-center text-xs text-amber-900"
          data-testid="feedback-amber"
        >
          Not the next word — tap another immediately.
        </p>
      )}
    </div>
  );
}

/* ---------------- C. Missing Words ---------------- */

export function MissingWordsActivity({
  ayah,
  allAyahs,
  onComplete,
}: {
  ayah: Ayah;
  allAyahs: Ayah[];
  onComplete: () => void;
}) {
  const [round, setRound] = useState<1 | 2>(1);
  const puzzle = useMemo(
    () => buildMissingWordsPuzzle(ayah, allAyahs, round),
    [ayah, allAyahs, round],
  );
  const [filledMap, setFilledMap] = useState<Record<number, QuranWord>>({});
  const [wrongId, setWrongId] = useState<number | null>(null);

  useEffect(() => {
    setFilledMap({});
    setWrongId(null);
  }, [puzzle]);

  const nextMissingPosition = puzzle.hiddenPositions.find(
    (pos) => !filledMap[pos],
  );
  const roundComplete = nextMissingPosition === undefined;

  const handlePick = (word: QuranWord) => {
    if (roundComplete || nextMissingPosition === undefined) return;
    const expected = puzzle.canonicalWords.find(
      (w) => w.position === nextMissingPosition,
    );
    if (!expected) return;

    if (
      word.position === expected.position ||
      word.textUthmani === expected.textUthmani
    ) {
      setWrongId(null);
      const nextMap = { ...filledMap, [nextMissingPosition]: expected };
      setFilledMap(nextMap);

      const allFilled = puzzle.hiddenPositions.every((pos) => Boolean(nextMap[pos]));
      if (allFilled) {
        if (round === 1 && puzzle.canonicalWords.length >= 4) {
          setTimeout(() => setRound(2), 550);
        } else {
          onComplete();
        }
      }
    } else {
      setWrongId(word.id);
      setTimeout(() => setWrongId((curr) => (curr === word.id ? null : curr)), 650);
    }
  };

  return (
    <div className="space-y-5" data-testid="activity-missing-words">
      <div className="flex items-center justify-between text-xs text-muted-foreground">
        <span>Fill in the missing Quranic words</span>
        <span className="rounded-full bg-parchment px-2.5 py-0.5 text-forest">
          Round {round} of {puzzle.canonicalWords.length >= 4 ? 2 : 1}
        </span>
      </div>

      <div
        dir="rtl"
        lang="ar"
        translate="no"
        className="flex flex-wrap justify-center gap-2.5 rounded-[26px] border border-card-border bg-card p-6 shadow-sm"
      >
        {puzzle.canonicalWords.map((word) => {
          const isHidden = puzzle.hiddenPositions.includes(word.position);
          const filled = filledMap[word.position];
          const isActiveBlank = nextMissingPosition === word.position;

          if (!isHidden) {
            return (
              <span
                key={word.id}
                className="px-1 font-arabic text-[30px] leading-[1.9] text-forest"
              >
                {word.textUthmani}
              </span>
            );
          }

          return (
            <span
              key={word.id}
              className={cn(
                "min-w-[76px] rounded-xl border-2 border-dashed px-3 py-1 text-center font-arabic text-[28px] leading-[1.8] transition-colors",
                filled
                  ? "border-solid border-emerald bg-emerald/15 text-forest"
                  : isActiveBlank
                    ? "border-gold bg-gold/15 text-transparent"
                    : "border-border bg-parchment/50 text-transparent",
              )}
            >
              {filled ? filled.textUthmani : "ــــ"}
            </span>
          );
        })}
      </div>

      <div
        dir="rtl"
        lang="ar"
        translate="no"
        className="flex flex-wrap justify-center gap-2.5"
      >
        {puzzle.choiceBank.map((word) => {
          const isWrong = wrongId === word.id;
          return (
            <button
              key={`${round}-${word.id}`}
              type="button"
              onClick={() => handlePick(word)}
              data-testid={`missing-choice-${word.position}`}
              className={cn(
                "rounded-2xl border px-4 py-2 font-arabic text-2xl leading-[1.8] transition-all active:scale-95",
                isWrong
                  ? "border-amber-500 bg-amber-50 text-amber-900"
                  : "border-card-border bg-card text-forest shadow-sm hover:border-gold",
              )}
            >
              {word.textUthmani}
            </button>
          );
        })}
      </div>

      {wrongId !== null && (
        <p
          className="rounded-xl bg-amber-50 px-4 py-2 text-center text-xs text-amber-900"
          data-testid="feedback-amber"
        >
          Not that word — choose another immediately.
        </p>
      )}
    </div>
  );
}

/* ---------------- D. Independent Recall ---------------- */

export function IndependentRecallActivity({
  ayah,
  onComplete,
}: {
  ayah: Ayah;
  onComplete: (result: { assisted: boolean; hintsUsed: number }) => void;
}) {
  const canonical = useMemo(() => getCanonicalWords(ayah), [ayah]);
  const [bank, setBank] = useState<QuranWord[]>(() =>
    buildShuffledWordBank(canonical),
  );
  const [placed, setPlaced] = useState<QuranWord[]>([]);
  const [wrongId, setWrongId] = useState<number | null>(null);
  const [hintsUsed, setHintsUsed] = useState(0);
  const [completed, setCompleted] = useState(false);

  const resetAttempt = () => {
    setBank(buildShuffledWordBank(canonical));
    setPlaced([]);
    setWrongId(null);
    setHintsUsed(0);
    setCompleted(false);
  };

  useEffect(() => {
    resetAttempt();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [canonical]);

  const placedIds = useMemo(() => new Set(placed.map((w) => w.id)), [placed]);

  const handleTap = (word: QuranWord) => {
    if (completed || placedIds.has(word.id)) return;
    if (isCorrectNextWord(canonical, placed.length, word)) {
      setWrongId(null);
      const nextPlaced = [...placed, word];
      setPlaced(nextPlaced);
      if (nextPlaced.length === canonical.length) {
        setCompleted(true);
        onComplete({ assisted: hintsUsed > 0, hintsUsed });
      }
    } else {
      setWrongId(word.id);
      setTimeout(() => setWrongId((curr) => (curr === word.id ? null : curr)), 650);
    }
  };

  const handleHint = () => {
    if (completed) return;
    const expected = canonical[placed.length];
    if (!expected) return;
    const nextHintCount = hintsUsed + 1;
    setHintsUsed(nextHintCount);
    const nextPlaced = [...placed, expected];
    setPlaced(nextPlaced);
    if (nextPlaced.length === canonical.length) {
      setCompleted(true);
      onComplete({ assisted: true, hintsUsed: nextHintCount });
    }
  };

  return (
    <div className="space-y-5" data-testid="activity-independent-recall">
      <div className="flex items-center justify-between gap-2">
        <div>
          <p className="text-[10.5px] font-semibold uppercase tracking-[0.18em] text-gold">
            Independent Recall
          </p>
          <p className="text-xs text-muted-foreground">
            Reconstruct Ayah {ayah.verseNumber} with no visible reference
          </p>
        </div>

        {!completed && (
          <button
            type="button"
            onClick={handleHint}
            data-testid="button-recall-hint"
            className="inline-flex items-center gap-1.5 rounded-full border border-gold/60 bg-gold/10 px-3 py-1.5 text-xs text-forest hover:bg-gold/20"
          >
            <Lightbulb className="h-3.5 w-3.5 text-gold" />
            <span>Hint ({hintsUsed})</span>
          </button>
        )}
      </div>

      {hintsUsed > 0 && (
        <div
          className="flex items-center justify-between gap-3 rounded-2xl border border-amber-300 bg-amber-50 px-4 py-2.5 text-xs text-amber-900"
          data-testid="banner-assisted-attempt"
        >
          <span>
            Assisted attempt ({hintsUsed} hint{hintsUsed === 1 ? "" : "s"}).
            Complete without hints to earn independent mastery.
          </span>
          <button
            type="button"
            onClick={resetAttempt}
            data-testid="button-retry-independent"
            className="inline-flex shrink-0 items-center gap-1 rounded-full bg-amber-900 px-3 py-1 text-[11px] font-medium text-ivory"
          >
            <RotateCcw className="h-3 w-3" /> Try solo
          </button>
        </div>
      )}

      <div
        dir="rtl"
        lang="ar"
        translate="no"
        className="min-h-[108px] rounded-[26px] border border-gold/60 bg-card p-5 shadow-sm"
      >
        {placed.length === 0 ? (
          <p dir="ltr" className="py-4 text-center text-xs text-muted-foreground">
            No reference text is shown. Tap the first word to begin recalling.
          </p>
        ) : (
          <div className="flex flex-wrap justify-start gap-2">
            {placed.map((w) => (
              <span
                key={w.id}
                className="rounded-xl bg-forest px-3 py-1.5 font-arabic text-2xl leading-[1.8] text-ivory"
              >
                {w.textUthmani}
              </span>
            ))}
          </div>
        )}
      </div>

      <div
        dir="rtl"
        lang="ar"
        translate="no"
        className="flex flex-wrap justify-center gap-2.5"
      >
        {bank.map((word) => {
          const used = placedIds.has(word.id);
          const isWrong = wrongId === word.id;
          return (
            <button
              key={word.id}
              type="button"
              disabled={used}
              onClick={() => handleTap(word)}
              data-testid={`recall-word-${word.position}`}
              className={cn(
                "rounded-2xl border px-4 py-2 font-arabic text-2xl leading-[1.8] transition-all active:scale-95",
                used
                  ? "border-transparent bg-parchment/40 text-transparent"
                  : isWrong
                    ? "border-amber-500 bg-amber-50 text-amber-900"
                    : "border-card-border bg-card text-forest shadow-sm hover:border-gold",
              )}
            >
              {word.textUthmani}
            </button>
          );
        })}
      </div>

      {wrongId !== null && (
        <p
          className="rounded-xl bg-amber-50 px-4 py-2 text-center text-xs text-amber-900"
          data-testid="feedback-amber"
        >
          Not quite — keep recalling and tap another word.
        </p>
      )}

      {completed && (
        <div
          className={cn(
            "rounded-2xl border p-4 text-center text-sm",
            hintsUsed === 0
              ? "border-emerald/40 bg-emerald/10 text-forest"
              : "border-amber-300 bg-amber-50 text-amber-900",
          )}
          data-testid="recall-result"
        >
          {hintsUsed === 0 ? (
            <p className="font-medium">
              Independent recall complete with zero hints.
            </p>
          ) : (
            <div className="space-y-2">
              <p>
                Completed with {hintsUsed} hint{hintsUsed === 1 ? "" : "s"} —
                recorded as an assisted attempt.
              </p>
              <button
                type="button"
                onClick={resetAttempt}
                className="inline-flex items-center gap-1.5 rounded-full bg-forest px-4 py-2 text-xs text-ivory"
              >
                <RotateCcw className="h-3.5 w-3.5" /> Try again without hints for
                independent mastery
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

/* ---------------- E. Recite & Self-Check ---------------- */

export function ReciteAndSelfCheckActivity({
  ayah,
  wasIndependentRecall,
  onSelfChecked,
}: {
  ayah: Ayah;
  wasIndependentRecall: boolean;
  onSelfChecked: (checked: boolean) => void;
}) {
  const [revealed, setRevealed] = useState(false);
  const [confirmed, setConfirmed] = useState(false);
  const [recording, setRecording] = useState(false);
  const [recordingUrl, setRecordingUrl] = useState<string | null>(null);
  const [micError, setMicError] = useState<string | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);

  useEffect(() => {
    return () => {
      if (recordingUrl) URL.revokeObjectURL(recordingUrl);
      mediaRecorderRef.current?.stream.getTracks().forEach((t) => t.stop());
    };
  }, [recordingUrl]);

  const startRecording = async () => {
    setMicError(null);
    if (
      typeof navigator === "undefined" ||
      !navigator.mediaDevices?.getUserMedia ||
      typeof MediaRecorder === "undefined"
    ) {
      setMicError("Local microphone recording is not supported in this browser.");
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      chunksRef.current = [];
      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data);
      };
      recorder.onstop = () => {
        stream.getTracks().forEach((t) => t.stop());
        const blob = new Blob(chunksRef.current, { type: "audio/webm" });
        const url = URL.createObjectURL(blob);
        setRecordingUrl((prev) => {
          if (prev) URL.revokeObjectURL(prev);
          return url;
        });
      };
      mediaRecorderRef.current = recorder;
      recorder.start();
      setRecording(true);
    } catch {
      setMicError(
        "Microphone permission was declined. You can still recite aloud and self-check below.",
      );
    }
  };

  const stopRecording = () => {
    mediaRecorderRef.current?.stop();
    setRecording(false);
  };

  const handleToggleConfirm = () => {
    const next = !confirmed;
    setConfirmed(next);
    onSelfChecked(next);
  };

  return (
    <div className="space-y-5" data-testid="activity-recite-self-check">
      <div className="rounded-[26px] border border-card-border bg-card p-6 text-center shadow-sm">
        <p className="text-[10.5px] font-semibold uppercase tracking-[0.2em] text-gold">
          Recite Aloud · Self-Assessment
        </p>
        <p className="mt-2 text-sm text-muted-foreground">
          Recite Ayah {ayah.verseNumber} aloud from memory, then reveal the
          canonical Uthmani text to check yourself.
        </p>

        <div className="mt-4 flex flex-wrap items-center justify-center gap-2.5">
          <button
            type="button"
            onClick={recording ? stopRecording : () => void startRecording()}
            data-testid="button-mic-record"
            className={cn(
              "inline-flex items-center gap-2 rounded-full border px-4 py-2 text-xs font-medium transition-colors",
              recording
                ? "border-destructive bg-destructive/10 text-destructive"
                : "border-border bg-ivory text-forest hover:border-gold",
            )}
          >
            {recording ? (
              <>
                <Square className="h-3.5 w-3.5 fill-current" /> Stop recording
              </>
            ) : (
              <>
                <Mic className="h-3.5 w-3.5" /> Record locally (optional)
              </>
            )}
          </button>

          <button
            type="button"
            onClick={() => setRevealed((v) => !v)}
            data-testid="button-reveal-canonical"
            className="inline-flex items-center gap-2 rounded-full bg-forest px-4 py-2 text-xs font-medium text-ivory"
          >
            {revealed ? (
              <>
                <EyeOff className="h-3.5 w-3.5" /> Hide canonical ayah
              </>
            ) : (
              <>
                <Eye className="h-3.5 w-3.5" /> Reveal canonical ayah
              </>
            )}
          </button>
        </div>

        {micError && (
          <p className="mt-3 text-xs text-muted-foreground">{micError}</p>
        )}

        {recordingUrl && (
          <div className="mt-4 flex items-center justify-center gap-2 rounded-2xl bg-parchment/70 px-4 py-2.5">
            <Volume2 className="h-4 w-4 text-forest" />
            <audio
              controls
              src={recordingUrl}
              className="h-8 max-w-full"
              aria-label="Your local recitation recording"
            />
          </div>
        )}
      </div>

      {revealed && (
        <ArchFrame>
          <QuranText className="text-center text-[32px] sm:text-[38px]">
            {ayah.textUthmani}
          </QuranText>
        </ArchFrame>
      )}

      <div className="rounded-[24px] border border-card-border bg-card p-4 shadow-sm">
        <RecitationPlayer
          src={ayah.recitation?.audioUrl ?? null}
          reciter={`Compare with ${ayah.recitation?.reciterName ?? "recitation"}`}
          compact
        />
      </div>

      <button
        type="button"
        onClick={handleToggleConfirm}
        data-testid="button-self-check-confirm"
        aria-pressed={confirmed}
        className={cn(
          "flex w-full items-center justify-between rounded-2xl border p-4 text-left transition-colors",
          confirmed
            ? "border-emerald bg-emerald/15 text-forest"
            : "border-card-border bg-card text-ink hover:border-gold",
        )}
      >
        <div>
          <p className="text-sm font-medium">
            I recited Ayah {ayah.verseNumber} aloud and checked it against the text
          </p>
          <p className="mt-0.5 text-xs text-muted-foreground">
            Self-assessment only — no AI or automated Tajwid evaluation.
            {!wasIndependentRecall &&
              " Independent recall without hints is still required for mastery."}
          </p>
        </div>
        <span
          className={cn(
            "grid h-7 w-7 shrink-0 place-items-center rounded-full border",
            confirmed
              ? "border-emerald bg-emerald text-ivory"
              : "border-border bg-ivory text-transparent",
          )}
        >
          <Check className="h-4 w-4" />
        </span>
      </button>
    </div>
  );
}
