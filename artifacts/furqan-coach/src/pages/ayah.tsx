import { useEffect, useMemo, useState } from "react";
import { Link, useLocation, useParams } from "wouter";
import { ArrowRight, BookOpen, Brain, Check, Lock, Sparkles, X } from "lucide-react";
import { useSurahBundle } from "@/hooks/use-surah-bundle";
import { useSurahProgress } from "@/hooks/use-progress";
import {
  getAyahProgress,
  progressStore,
  recordMemorizationAttempt,
  setActiveSession,
  setAyahDimension,
  touchAyahDimension,
} from "@/lib/progress-store";
import { audioManager } from "@/lib/audio-manager";
import { ContinueButton, LearningShell } from "@/components/learning-shell";
import {
  ErrorState,
  NonQuranicPlaceholder,
  SkeletonBlock,
  UnsupportedSurah,
} from "@/components/content-states";
import { PageFrame } from "@/components/page-frame";
import { QuranText } from "@/components/quran-text";
import {
  ListenAndReadActivity,
  TafsirActivity,
  TranslationActivity,
  UnderstandingCheckpointActivity,
  WordMeaningPracticeActivity,
  WordMeaningsActivity,
} from "@/components/activities/understanding-activities";
import {
  IndependentRecallActivity,
  ListenAndRepeatActivity,
  MissingWordsActivity,
  ReciteAndSelfCheckActivity,
  WordOrderingActivity,
} from "@/components/activities/memorization-activities";
import type {
  MemorizationStepId,
  TrackKind,
  UnderstandingStepId,
} from "@/types/learning";

const UNDERSTANDING_STEPS: { id: UnderstandingStepId; label: string }[] = [
  { id: "listen_read", label: "Listen & Read" },
  { id: "translation", label: "Translation" },
  { id: "word_meanings", label: "Word Meanings" },
  { id: "tafsir", label: "Tafsir" },
  { id: "word_practice", label: "Word Practice" },
  { id: "checkpoint", label: "Checkpoint" },
];

const MEMORIZATION_STEPS: { id: MemorizationStepId; label: string }[] = [
  { id: "listen_repeat", label: "Listen & Repeat" },
  { id: "word_ordering", label: "Word Ordering" },
  { id: "missing_words", label: "Missing Words" },
  { id: "independent_recall", label: "Independent Recall" },
  { id: "recite_self_check", label: "Recite & Self-Check" },
];

type ScreenMode =
  | "entry"
  | "understanding_session"
  | "understanding_complete"
  | "memorization_session"
  | "memorization_complete";

export default function AyahPage() {
  const params = useParams<{ chapterNumber: string; verseNumber: string }>();
  const chapter = Number(params.chapterNumber);
  const verse = Number(params.verseNumber);
  const [, setLocation] = useLocation();
  const { query, bundle, ready, placeholder, catalog, versesCount } =
    useSurahBundle(chapter);
  const { nodes, state } = useSurahProgress(chapter, versesCount);

  const node = nodes.find((n) => n.kind === "ayah" && n.verseNumber === verse);
  const ayah = useMemo(
    () => bundle?.ayahs.find((a) => a.verseNumber === verse) ?? null,
    [bundle, verse],
  );
  const ap = getAyahProgress(state, chapter, verse);
  const locked = node?.state === "locked";

  const [mode, setMode] = useState<ScreenMode>("entry");
  const [stepIdx, setStepIdx] = useState(0);
  const [stepCompleted, setStepCompleted] = useState(false);
  const [recallOutcome, setRecallOutcome] = useState<{
    assisted: boolean;
    hintsUsed: number;
  } | null>(null);
  const [selfChecked, setSelfChecked] = useState(false);

  // Reset local session UI when navigating to another verse
  useEffect(() => {
    audioManager.stop();
    setMode("entry");
    setStepIdx(0);
    setStepCompleted(false);
    setRecallOutcome(null);
    setSelfChecked(false);
  }, [chapter, verse]);

  if (!catalog) {
    return (
      <PageFrame backHref="/" backLabel="Home">
        <UnsupportedSurah chapter={params.chapterNumber} />
      </PageFrame>
    );
  }

  const roadmap = `/surah/${chapter}`;

  if (!node) {
    return (
      <PageFrame backHref={roadmap} backLabel="Path">
        <div className="rounded-3xl border bg-card p-7 text-center">
          <p className="font-display text-xl text-forest">
            There is no Ayah {params.verseNumber} in this surah.
          </p>
        </div>
      </PageFrame>
    );
  }

  if (locked) {
    return (
      <PageFrame backHref={roadmap} backLabel="Path">
        <div
          className="rounded-[28px] border border-card-border bg-card p-8 text-center shadow-sm"
          data-testid="state-locked"
        >
          <div className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-parchment text-muted-foreground">
            <Lock className="h-6 w-6" />
          </div>
          <p className="mt-4 font-display text-2xl text-forest">
            Ayah {verse} is still resting
          </p>
          <p className="mt-1 text-sm text-muted-foreground">
            Complete Understanding on the previous step to open this ayah.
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

  const startTrack = (track: TrackKind) => {
    audioManager.stop();
    setStepIdx(0);
    setStepCompleted(false);
    setRecallOutcome(null);
    setSelfChecked(false);
    progressStore.set((s) => {
      let next = touchAyahDimension(s, chapter, verse, track);
      next = setActiveSession(next, chapter, {
        ayah: verse,
        track,
        activity:
          track === "understanding"
            ? UNDERSTANDING_STEPS[0].id
            : MEMORIZATION_STEPS[0].id,
        route: `/surah/${chapter}/ayah/${verse}`,
      });
      return next;
    });
    setMode(
      track === "understanding"
        ? "understanding_session"
        : "memorization_session",
    );
  };

  const isLastAyah = verse >= versesCount;
  const nextHref = isLastAyah
    ? `${roadmap}/mastery`
    : `${roadmap}/ayah/${verse + 1}`;
  const isFirstTimeEntry =
    ap.understanding !== "completed" && ap.memorization !== "completed";

  /* ---------------- 1. Entry Screen ---------------- */
  if (mode === "entry") {
    return (
      <PageFrame backHref={roadmap} backLabel="Path">
        <div className="space-y-6" data-testid="ayah-entry">
          <div className="text-center">
            <p className="text-[11px] uppercase tracking-[0.24em] text-emerald">
              {bundle?.surah?.nameSimple ?? catalog.nameSimple} · {chapter}:{verse}
            </p>
            <h1
              className="mt-2 font-display text-4xl text-forest"
              data-testid="text-ayah-title"
            >
              Ayah {verse}
            </h1>
            {ready && ayah && (
              <QuranText className="mt-4 text-center text-3xl text-forest">
                {ayah.textUthmani}
              </QuranText>
            )}
          </div>

          {query.isLoading && <SkeletonBlock lines={3} />}
          {query.isError && <ErrorState onRetry={() => query.refetch()} />}
          {placeholder && <NonQuranicPlaceholder message={bundle?.message} />}

          {!query.isLoading && !query.isError && (
            <div className="space-y-3">
              {isFirstTimeEntry ? (
                <div className="rounded-[28px] border border-card-border bg-card p-6 text-center shadow-sm">
                  <p className="text-sm text-muted-foreground">
                    Begin with Understanding — listen to the recitation, explore
                    each word, read Ibn Kathir, and verify your comprehension.
                  </p>
                  <button
                    type="button"
                    onClick={() => startTrack("understanding")}
                    disabled={!ready || !ayah}
                    data-testid="button-start-understanding"
                    className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-full bg-forest py-4 text-[15px] font-medium text-ivory shadow-md disabled:opacity-40"
                  >
                    <span>Start Understanding</span>
                    <ArrowRight className="h-4 w-4" />
                  </button>
                </div>
              ) : (
                <div className="space-y-3" data-testid="track-choice-separate">
                  <p className="text-center text-xs text-muted-foreground">
                    Choose a track to practice separately
                  </p>

                  <button
                    type="button"
                    onClick={() => startTrack("understanding")}
                    disabled={!ready || !ayah}
                    data-testid="button-choose-understanding"
                    className="flex w-full items-center justify-between rounded-[24px] border border-card-border bg-card p-5 text-left shadow-sm transition-colors hover:border-emerald disabled:opacity-40"
                  >
                    <div className="flex items-center gap-3.5">
                      <span className="grid h-11 w-11 place-items-center rounded-full bg-emerald/15 text-emerald">
                        <BookOpen className="h-5 w-5" />
                      </span>
                      <div>
                        <p className="font-display text-lg text-forest">
                          Understanding
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {ap.understanding === "completed"
                            ? "Completed · review anytime"
                            : "Listen, translation, word meanings & tafsir"}
                        </p>
                      </div>
                    </div>
                    {ap.understanding === "completed" ? (
                      <Check className="h-5 w-5 text-emerald" />
                    ) : (
                      <ArrowRight className="h-4 w-4 text-muted-foreground" />
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => startTrack("memorization")}
                    disabled={!ready || !ayah}
                    data-testid="button-choose-memorization"
                    className="flex w-full items-center justify-between rounded-[24px] border border-card-border bg-card p-5 text-left shadow-sm transition-colors hover:border-gold disabled:opacity-40"
                  >
                    <div className="flex items-center gap-3.5">
                      <span className="grid h-11 w-11 place-items-center rounded-full bg-gold/20 text-forest">
                        <Brain className="h-5 w-5" />
                      </span>
                      <div>
                        <p className="font-display text-lg text-forest">
                          Memorization
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {ap.memorization === "completed" &&
                          ap.memorizationAttempt.independentCompleted
                            ? "Mastered independently · practice again"
                            : ap.memorizationAttempt.assistedAttempts > 0
                              ? "Practiced with hints · complete solo to master"
                              : "Repeat, word order, missing words & solo recall"}
                        </p>
                      </div>
                    </div>
                    {ap.memorization === "completed" &&
                    ap.memorizationAttempt.independentCompleted ? (
                      <Check className="h-5 w-5 text-gold" />
                    ) : (
                      <ArrowRight className="h-4 w-4 text-muted-foreground" />
                    )}
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </PageFrame>
    );
  }

  /* ---------------- 2. Understanding Session ---------------- */
  if (mode === "understanding_session" && ayah && bundle) {
    const currentStep = UNDERSTANDING_STEPS[stepIdx];
    const requiresInteractivePass =
      currentStep.id === "word_practice" || currentStep.id === "checkpoint";
    const canContinue = !requiresInteractivePass || stepCompleted;

    const handleNext = () => {
      audioManager.stop();
      if (stepIdx < UNDERSTANDING_STEPS.length - 1) {
        const nextIdx = stepIdx + 1;
        setStepIdx(nextIdx);
        setStepCompleted(false);
        progressStore.set((s) =>
          setActiveSession(s, chapter, {
            ayah: verse,
            track: "understanding",
            activity: UNDERSTANDING_STEPS[nextIdx].id,
          }),
        );
      } else {
        // Understanding complete -> unlocks next ayah immediately!
        progressStore.set((s) =>
          setAyahDimension(s, chapter, verse, "understanding", "completed"),
        );
        setMode("understanding_complete");
      }
    };

    return (
      <LearningShell
        closeHref={roadmap}
        onClose={() => audioManager.stop()}
        stepLabel={`${stepIdx + 1}/${UNDERSTANDING_STEPS.length}`}
        progress={(stepIdx + (canContinue ? 1 : 0.4)) / UNDERSTANDING_STEPS.length}
        footer={
          <ContinueButton
            onClick={handleNext}
            disabled={!canContinue}
            hint={
              canContinue
                ? undefined
                : "Complete this practice step to continue"
            }
          >
            {stepIdx < UNDERSTANDING_STEPS.length - 1
              ? "Continue"
              : "Complete Understanding"}
          </ContinueButton>
        }
      >
        <div className="mb-5 flex items-end justify-between">
          <div>
            <p className="text-[11px] uppercase tracking-[0.22em] text-emerald">
              Understanding · Ayah {verse}
            </p>
            <h1 className="font-display text-[28px] leading-tight text-forest">
              {currentStep.label}
            </h1>
          </div>
          <span className="rounded-full border border-gold/60 px-3 py-1 font-mono text-xs text-ink">
            {ayah.verseKey}
          </span>
        </div>

        {currentStep.id === "listen_read" && (
          <ListenAndReadActivity ayah={ayah} />
        )}
        {currentStep.id === "translation" && <TranslationActivity ayah={ayah} />}
        {currentStep.id === "word_meanings" && (
          <WordMeaningsActivity ayah={ayah} />
        )}
        {currentStep.id === "tafsir" && <TafsirActivity ayah={ayah} />}
        {currentStep.id === "word_practice" && (
          <WordMeaningPracticeActivity
            ayah={ayah}
            allAyahs={bundle.ayahs}
            onComplete={() => setStepCompleted(true)}
          />
        )}
        {currentStep.id === "checkpoint" && (
          <UnderstandingCheckpointActivity
            ayah={ayah}
            allAyahs={bundle.ayahs}
            onComplete={() => setStepCompleted(true)}
          />
        )}
      </LearningShell>
    );
  }

  /* ---------------- 3. Understanding Complete ---------------- */
  if (mode === "understanding_complete") {
    return (
      <div
        className="mx-auto flex min-h-[100dvh] w-full max-w-xl flex-col justify-between px-5 py-8 sm:px-8"
        data-testid="understanding-complete"
      >
        <div className="flex justify-end">
          <Link
            href={roadmap}
            onClick={() => audioManager.stop()}
            data-testid="button-return-roadmap-small"
            className="inline-flex items-center gap-1.5 rounded-full border border-border bg-card px-3.5 py-2 text-xs text-muted-foreground hover:border-gold hover:text-forest"
          >
            <X className="h-3.5 w-3.5" /> Return to roadmap
          </Link>
        </div>

        <div className="my-auto text-center">
          <div className="mx-auto grid h-20 w-20 place-items-center rounded-full bg-emerald text-ivory shadow-lg">
            <BookOpen className="h-8 w-8" />
          </div>
          <p className="mt-6 text-[11px] uppercase tracking-[0.24em] text-emerald">
            Understanding complete
          </p>
          <h1 className="mt-2 font-display text-3xl text-forest">
            Ayah {verse} understood
          </h1>
          <p className="mx-auto mt-2 max-w-xs text-sm text-muted-foreground">
            {isLastAyah
              ? "All five ayahs are now understood. You may continue to Memorization or open the Surah checkpoint."
              : `Ayah ${verse + 1} is now unlocked on your path. Continue to Memorization now or move ahead to the next ayah.`}
          </p>
        </div>

        <div className="space-y-3 pb-[max(0.5rem,env(safe-area-inset-bottom))]">
          <button
            type="button"
            onClick={() => startTrack("memorization")}
            data-testid="button-continue-memorization"
            className="w-full rounded-full bg-forest py-4 text-[15px] font-medium text-ivory shadow-lg"
          >
            Continue to Memorization
          </button>
          <button
            type="button"
            onClick={() => {
              audioManager.stop();
              setLocation(nextHref);
            }}
            data-testid="button-next-ayah"
            className="w-full rounded-full border border-forest/40 bg-card py-3.5 text-sm font-medium text-forest hover:bg-parchment/50"
          >
            {isLastAyah ? "Go to Surah Checkpoint" : `Next Ayah (Ayah ${verse + 1})`}
          </button>
        </div>
      </div>
    );
  }

  /* ---------------- 4. Memorization Session ---------------- */
  if (mode === "memorization_session" && ayah && bundle) {
    const currentStep = MEMORIZATION_STEPS[stepIdx];
    const requiresSolve =
      currentStep.id === "word_ordering" ||
      currentStep.id === "missing_words" ||
      currentStep.id === "independent_recall";
    const canContinue =
      !requiresSolve ||
      stepCompleted ||
      (currentStep.id === "independent_recall" && recallOutcome !== null);

    const handleNext = () => {
      audioManager.stop();
      if (stepIdx < MEMORIZATION_STEPS.length - 1) {
        const nextIdx = stepIdx + 1;
        setStepIdx(nextIdx);
        setStepCompleted(false);
        progressStore.set((s) =>
          setActiveSession(s, chapter, {
            ayah: verse,
            track: "memorization",
            activity: MEMORIZATION_STEPS[nextIdx].id,
          }),
        );
      } else {
        const assisted = recallOutcome?.assisted ?? true;
        const hintsUsed = recallOutcome?.hintsUsed ?? 0;
        progressStore.set((s) =>
          recordMemorizationAttempt(s, chapter, verse, {
            assisted,
            hintsUsed,
            passedRecall: recallOutcome !== null,
            selfChecked,
          }),
        );
        setMode("memorization_complete");
      }
    };

    return (
      <LearningShell
        closeHref={roadmap}
        onClose={() => audioManager.stop()}
        stepLabel={`${stepIdx + 1}/${MEMORIZATION_STEPS.length}`}
        progress={(stepIdx + (canContinue ? 1 : 0.4)) / MEMORIZATION_STEPS.length}
        footer={
          <ContinueButton
            onClick={handleNext}
            disabled={!canContinue}
            hint={
              canContinue
                ? undefined
                : "Complete this recall step to continue"
            }
          >
            {stepIdx < MEMORIZATION_STEPS.length - 1
              ? "Continue"
              : "Finish Memorization"}
          </ContinueButton>
        }
      >
        <div className="mb-5 flex items-end justify-between">
          <div>
            <p className="text-[11px] uppercase tracking-[0.22em] text-gold">
              Memorization · Ayah {verse}
            </p>
            <h1 className="font-display text-[28px] leading-tight text-forest">
              {currentStep.label}
            </h1>
          </div>
          <span className="rounded-full border border-gold/60 px-3 py-1 font-mono text-xs text-ink">
            {ayah.verseKey}
          </span>
        </div>

        {currentStep.id === "listen_repeat" && (
          <ListenAndRepeatActivity ayah={ayah} />
        )}
        {currentStep.id === "word_ordering" && (
          <WordOrderingActivity
            ayah={ayah}
            onComplete={() => setStepCompleted(true)}
          />
        )}
        {currentStep.id === "missing_words" && (
          <MissingWordsActivity
            ayah={ayah}
            allAyahs={bundle.ayahs}
            onComplete={() => setStepCompleted(true)}
          />
        )}
        {currentStep.id === "independent_recall" && (
          <IndependentRecallActivity
            ayah={ayah}
            onComplete={(res) => {
              setRecallOutcome(res);
              setStepCompleted(true);
            }}
          />
        )}
        {currentStep.id === "recite_self_check" && (
          <ReciteAndSelfCheckActivity
            ayah={ayah}
            wasIndependentRecall={Boolean(recallOutcome && !recallOutcome.assisted)}
            onSelfChecked={(checked) => setSelfChecked(checked)}
          />
        )}
      </LearningShell>
    );
  }

  /* ---------------- 5. Memorization Complete ---------------- */
  const earnedIndependent =
    recallOutcome !== null && !recallOutcome.assisted;

  return (
    <div
      className="mx-auto flex min-h-[100dvh] w-full max-w-xl flex-col justify-between px-5 py-8 sm:px-8"
      data-testid="memorization-complete"
    >
      <div className="flex justify-end">
        <Link
          href={roadmap}
          onClick={() => audioManager.stop()}
          className="inline-flex items-center gap-1.5 rounded-full border border-border bg-card px-3.5 py-2 text-xs text-muted-foreground hover:border-gold hover:text-forest"
        >
          <X className="h-3.5 w-3.5" /> Return to roadmap
        </Link>
      </div>

      <div className="my-auto text-center">
        <div
          className={
            "mx-auto grid h-20 w-20 place-items-center rounded-full shadow-lg " +
            (earnedIndependent
              ? "bg-forest text-gold"
              : "bg-amber-100 text-amber-900")
          }
        >
          {earnedIndependent ? (
            <Sparkles className="h-8 w-8" />
          ) : (
            <Brain className="h-8 w-8" />
          )}
        </div>
        <p className="mt-6 text-[11px] uppercase tracking-[0.24em] text-gold">
          {earnedIndependent ? "Independent mastery" : "Assisted practice saved"}
        </p>
        <h1 className="mt-2 font-display text-3xl text-forest">
          {earnedIndependent
            ? `Ayah ${verse} memorized`
            : `Ayah ${verse} practiced with hints`}
        </h1>
        <p className="mx-auto mt-2 max-w-xs text-sm text-muted-foreground">
          {earnedIndependent
            ? "You recalled this ayah independently with zero hints."
            : "Assisted attempts are recorded for practice, but independent recall without hints is required to earn mastery."}
        </p>
      </div>

      <div className="space-y-3 pb-[max(0.5rem,env(safe-area-inset-bottom))]">
        {!earnedIndependent && (
          <button
            type="button"
            onClick={() => startTrack("memorization")}
            className="w-full rounded-full bg-forest py-4 text-[15px] font-medium text-ivory shadow-lg"
          >
            Practice again without hints
          </button>
        )}
        <button
          type="button"
          onClick={() => {
            audioManager.stop();
            setLocation(nextHref);
          }}
          className={
            earnedIndependent
              ? "w-full rounded-full bg-forest py-4 text-[15px] font-medium text-ivory shadow-lg"
              : "w-full rounded-full border border-forest/40 bg-card py-3.5 text-sm font-medium text-forest"
          }
        >
          {isLastAyah ? "Go to Surah Checkpoint" : `Continue to Ayah ${verse + 1}`}
        </button>
      </div>
    </div>
  );
}
