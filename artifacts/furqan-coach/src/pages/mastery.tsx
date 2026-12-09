import { useMemo, useState } from "react";
import { Link, useParams } from "wouter";
import {
  AlertCircle,
  ArrowRight,
  BookOpen,
  Brain,
  Check,
  Lock,
  Sparkles,
} from "lucide-react";
import { useSurahBundle } from "@/hooks/use-surah-bundle";
import { useSurahProgress } from "@/hooks/use-progress";
import {
  completeFullSurahRecall,
  completeUnderstandingReview,
  progressStore,
} from "@/lib/progress-store";
import {
  buildShuffledWordBank,
  buildVerifiedUnderstandingCheckpoint,
  getCanonicalWords,
  isCorrectNextWord,
} from "@/lib/learning-engine";
import { ContinueButton, LearningShell } from "@/components/learning-shell";
import { PageFrame } from "@/components/page-frame";
import { QuranText } from "@/components/quran-text";
import { StarMark } from "@/components/ornament";
import {
  NonQuranicPlaceholder,
  UnsupportedSurah,
} from "@/components/content-states";
import type { Ayah, QuranWord } from "@/types/learning";
import { cn } from "@/lib/utils";

type CheckpointMode = "hub" | "understanding_review" | "full_recall";

function CombinedUnderstandingReview({
  ayahs,
  onFinished,
}: {
  ayahs: Ayah[];
  onFinished: () => void;
}) {
  const questions = useMemo(
    () =>
      ayahs
        .map((a) => ({
          ayah: a,
          q: buildVerifiedUnderstandingCheckpoint(a, ayahs),
        }))
        .filter((x) => x.q !== null),
    [ayahs],
  );
  const [idx, setIdx] = useState(0);
  const [wrong, setWrong] = useState<string | null>(null);
  const [solved, setSolved] = useState(false);

  const current = questions[idx];
  if (!current || !current.q) {
    return (
      <div className="rounded-[26px] border bg-card p-6 text-center">
        <p className="text-sm text-muted-foreground">
          Verified translations are required to run the combined review.
        </p>
      </div>
    );
  }

  const handleSelect = (opt: string) => {
    if (solved) return;
    if (opt === current.q!.correctAnswer) {
      setWrong(null);
      setSolved(true);
    } else {
      setWrong(opt);
    }
  };

  const handleNext = () => {
    if (idx < questions.length - 1) {
      setIdx((i) => i + 1);
      setWrong(null);
      setSolved(false);
    } else {
      onFinished();
    }
  };

  return (
    <div className="space-y-5" data-testid="combined-understanding-review">
      <div className="flex items-center justify-between text-xs text-muted-foreground">
        <span>Combined Understanding Review</span>
        <span className="tabular-nums">
          Ayah {idx + 1} / {questions.length}
        </span>
      </div>

      <div className="rounded-[26px] border border-card-border bg-card p-5 text-center shadow-sm">
        <QuranText className="text-center text-2xl sm:text-3xl">
          {current.ayah.textUthmani}
        </QuranText>
        <p className="mt-3 text-sm text-muted-foreground">{current.q.prompt}</p>
      </div>

      <div className="space-y-2.5">
        {current.q.options.map((opt, i) => {
          const isCorrect = solved && opt === current.q!.correctAnswer;
          const isWrong = wrong === opt;
          return (
            <button
              key={i}
              type="button"
              onClick={() => handleSelect(opt)}
              className={cn(
                "flex w-full items-start justify-between gap-3 rounded-2xl border p-4 text-left text-sm leading-relaxed transition-all",
                isCorrect
                  ? "border-emerald bg-emerald/15 font-medium text-forest"
                  : isWrong
                    ? "border-amber-500/70 bg-amber-50 text-amber-900"
                    : "border-card-border bg-card text-ink hover:border-gold",
              )}
            >
              <span>{opt}</span>
              {isCorrect && <Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald" />}
              {isWrong && <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />}
            </button>
          );
        })}
      </div>

      {wrong && (
        <p className="rounded-xl bg-amber-50 px-4 py-2 text-center text-xs text-amber-900">
          Not quite — try another translation right away.
        </p>
      )}

      <ContinueButton onClick={handleNext} disabled={!solved}>
        {idx < questions.length - 1 ? "Next Ayah" : "Complete Understanding Review"}
      </ContinueButton>
    </div>
  );
}

function FullSurahRecallPractice({
  ayahs,
  onFinished,
}: {
  ayahs: Ayah[];
  onFinished: () => void;
}) {
  const [idx, setIdx] = useState(0);
  const ayah = ayahs[idx];
  const canonical = useMemo(
    () => (ayah ? getCanonicalWords(ayah) : []),
    [ayah],
  );
  const bank = useMemo(() => buildShuffledWordBank(canonical), [canonical]);
  const [placed, setPlaced] = useState<QuranWord[]>([]);
  const [wrongId, setWrongId] = useState<number | null>(null);

  const placedIds = useMemo(() => new Set(placed.map((w) => w.id)), [placed]);
  const ayahDone = placed.length === canonical.length && canonical.length > 0;

  const handleTap = (word: QuranWord) => {
    if (ayahDone || placedIds.has(word.id)) return;
    if (isCorrectNextWord(canonical, placed.length, word)) {
      setWrongId(null);
      setPlaced((prev) => [...prev, word]);
    } else {
      setWrongId(word.id);
      setTimeout(() => setWrongId((c) => (c === word.id ? null : c)), 650);
    }
  };

  const handleNext = () => {
    if (idx < ayahs.length - 1) {
      setIdx((i) => i + 1);
      setPlaced([]);
      setWrongId(null);
    } else {
      onFinished();
    }
  };

  if (!ayah) return null;

  return (
    <div className="space-y-5" data-testid="full-surah-recall">
      <div className="flex items-center justify-between text-xs text-muted-foreground">
        <span>Full Surah Recall (No hints)</span>
        <span className="tabular-nums">
          Ayah {idx + 1} / {ayahs.length} ({ayah.verseKey})
        </span>
      </div>

      <div
        dir="rtl"
        lang="ar"
        translate="no"
        className="min-h-[100px] rounded-[26px] border border-gold/60 bg-card p-5 shadow-sm"
      >
        {placed.length === 0 ? (
          <p dir="ltr" className="py-4 text-center text-xs text-muted-foreground">
            Reconstruct Ayah {ayah.verseNumber} from memory.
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
              className={cn(
                "rounded-2xl border px-4 py-2 font-arabic text-2xl leading-[1.8] transition-all",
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
        <p className="rounded-xl bg-amber-50 px-4 py-2 text-center text-xs text-amber-900">
          Not the next word — try another right away.
        </p>
      )}

      <ContinueButton onClick={handleNext} disabled={!ayahDone}>
        {idx < ayahs.length - 1 ? `Continue to Ayah ${idx + 2}` : "Complete Full Surah Recall"}
      </ContinueButton>
    </div>
  );
}

export default function Mastery() {
  const params = useParams<{ chapterNumber: string }>();
  const chapter = Number(params.chapterNumber);
  const { bundle, ready, placeholder, catalog, versesCount } =
    useSurahBundle(chapter);
  const { surah, progress } = useSurahProgress(chapter, versesCount);
  const [mode, setMode] = useState<CheckpointMode>("hub");

  if (!catalog) {
    return (
      <PageFrame backHref="/" backLabel="Home">
        <UnsupportedSurah chapter={params.chapterNumber} />
      </PageFrame>
    );
  }

  const roadmap = `/surah/${chapter}`;
  const name = bundle?.surah?.nameSimple ?? catalog.nameSimple;

  if (!progress.understandingReviewUnlocked) {
    return (
      <PageFrame backHref={roadmap} backLabel="Path">
        <div
          className="rounded-[28px] border border-card-border bg-card p-8 text-center shadow-sm"
          data-testid="state-mastery-locked"
        >
          <div className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-parchment text-muted-foreground">
            <Lock className="h-6 w-6" />
          </div>
          <p className="mt-4 font-display text-2xl text-forest">
            The Surah checkpoint awaits
          </p>
          <p className="mt-1 text-sm text-muted-foreground">
            Complete Understanding on all {versesCount} ayahs ({progress.understoodAyahs}/{versesCount} done) to unlock the Combined Understanding Review.
          </p>
          <Link
            href={roadmap}
            data-testid="link-roadmap"
            className="mt-6 inline-flex rounded-full bg-forest px-6 py-3 text-sm text-ivory"
          >
            Return to the path
          </Link>
        </div>
      </PageFrame>
    );
  }

  if (mode === "understanding_review" && ready && bundle) {
    return (
      <LearningShell
        closeHref={roadmap}
        onClose={() => setMode("hub")}
        stepLabel="Review"
        progress={0.6}
      >
        <CombinedUnderstandingReview
          ayahs={bundle.ayahs}
          onFinished={() => {
            progressStore.set((s) => completeUnderstandingReview(s, chapter));
            setMode("hub");
          }}
        />
      </LearningShell>
    );
  }

  if (mode === "full_recall" && ready && bundle) {
    return (
      <LearningShell
        closeHref={roadmap}
        onClose={() => setMode("hub")}
        stepLabel="Recall"
        progress={0.85}
      >
        <FullSurahRecallPractice
          ayahs={bundle.ayahs}
          onFinished={() => {
            progressStore.set((s) => completeFullSurahRecall(s, chapter));
            setMode("hub");
          }}
        />
      </LearningShell>
    );
  }

  const bothDone =
    surah.understandingReviewCompleted && surah.fullRecallCompleted;

  return (
    <PageFrame backHref={roadmap} backLabel="Path">
      <div className="text-center">
        <div
          className={cn(
            "mx-auto grid h-20 w-20 place-items-center rounded-full shadow-md",
            bothDone ? "bg-forest text-gold" : "bg-parchment text-forest",
          )}
        >
          {bothDone ? (
            <StarMark filled className="h-10 w-10" />
          ) : (
            <Sparkles className="h-8 w-8" />
          )}
        </div>
        <p className="mt-5 text-[11px] uppercase tracking-[0.24em] text-emerald">
          Final Surah Checkpoint
        </p>
        <h1
          className="mt-2 font-display text-3xl text-forest"
          data-testid="text-mastery-title"
        >
          {bothDone ? `Surah ${name}, mastered` : `Surah ${name} Checkpoint`}
        </h1>
        <p className="mx-auto mt-2 max-w-sm text-sm text-muted-foreground">
          Complete both independent checkpoints below to earn Surah mastery.
        </p>
      </div>

      {placeholder && (
        <div className="mt-5">
          <NonQuranicPlaceholder message={bundle?.message} compact />
        </div>
      )}

      <div className="mt-7 space-y-3.5">
        {/* 1. Combined Understanding Review */}
        <div
          className="rounded-[26px] border border-card-border bg-card p-5 shadow-sm"
          data-testid="card-understanding-review"
        >
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-start gap-3">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-emerald/15 text-emerald">
                <BookOpen className="h-5 w-5" />
              </span>
              <div>
                <h2 className="font-display text-lg text-forest">
                  Combined Understanding Review
                </h2>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  Match all {versesCount} ayahs to their verified English translations.
                </p>
              </div>
            </div>
            {surah.understandingReviewCompleted && (
              <span className="rounded-full bg-emerald/15 px-2.5 py-1 text-[11px] font-medium text-emerald">
                Completed
              </span>
            )}
          </div>
          <button
            type="button"
            disabled={!ready}
            onClick={() => setMode("understanding_review")}
            data-testid="button-start-understanding-review"
            className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-full bg-emerald py-3 text-sm font-medium text-ivory disabled:opacity-40"
          >
            <span>
              {surah.understandingReviewCompleted
                ? "Review Understanding Again"
                : "Start Understanding Review"}
            </span>
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>

        {/* 2. Full Surah Recall Practice */}
        <div
          className="rounded-[26px] border border-card-border bg-card p-5 shadow-sm"
          data-testid="card-full-recall"
        >
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-start gap-3">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-gold/20 text-forest">
                {progress.fullRecallUnlocked ? (
                  <Brain className="h-5 w-5" />
                ) : (
                  <Lock className="h-4 w-4 text-muted-foreground" />
                )}
              </span>
              <div>
                <h2 className="font-display text-lg text-forest">
                  Full Surah Recall Practice
                </h2>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  {progress.fullRecallUnlocked
                    ? `Reconstruct all ${versesCount} ayahs independently without hints.`
                    : `Independently memorize all ${versesCount} ayahs (${progress.memorizedAyahs}/${versesCount} done) to unlock full recall.`}
                </p>
              </div>
            </div>
            {surah.fullRecallCompleted && (
              <span className="rounded-full bg-gold/25 px-2.5 py-1 text-[11px] font-medium text-forest">
                Completed
              </span>
            )}
          </div>
          <button
            type="button"
            disabled={!ready || !progress.fullRecallUnlocked}
            onClick={() => setMode("full_recall")}
            data-testid="button-start-full-recall"
            className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-full bg-forest py-3 text-sm font-medium text-ivory disabled:opacity-40"
          >
            <span>
              {surah.fullRecallCompleted
                ? "Practice Full Recall Again"
                : "Start Full Surah Recall"}
            </span>
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </div>
    </PageFrame>
  );
}
