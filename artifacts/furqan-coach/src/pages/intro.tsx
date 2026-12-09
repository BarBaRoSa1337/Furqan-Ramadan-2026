import { useState } from "react";
import { useLocation, useParams } from "wouter";
import {
  BookOpen,
  Brain,
  ChevronDown,
  Feather,
  Headphones,
  ListOrdered,
  MapPin,
} from "lucide-react";
import { useSurahBundle } from "@/hooks/use-surah-bundle";
import { useSurahProgress } from "@/hooks/use-progress";
import { completeIntro, progressStore } from "@/lib/progress-store";
import { splitTafsirParagraphs } from "@/lib/learning-engine";
import {
  ActivityCard,
  ContinueButton,
  LearningShell,
} from "@/components/learning-shell";
import { QuranText } from "@/components/quran-text";
import { ArchFrame, OrnamentRule } from "@/components/ornament";
import {
  ErrorState,
  NonQuranicPlaceholder,
  SkeletonBlock,
  UnsupportedSurah,
} from "@/components/content-states";
import { PageFrame } from "@/components/page-frame";
import type { LearningActivity } from "@/types/learning";
import { cn } from "@/lib/utils";

const ACTIVITIES: LearningActivity[] = [
  { id: "intro-meta", kind: "intro", title: "Meet the surah" },
  { id: "intro-context", kind: "intro", title: "Surah context" },
  { id: "intro-path", kind: "intro", title: "How each ayah unfolds" },
];

export default function Intro() {
  const params = useParams<{ chapterNumber: string }>();
  const chapter = Number(params.chapterNumber);
  const [, setLocation] = useLocation();
  const { query, bundle, ready, placeholder, catalog, versesCount } =
    useSurahBundle(chapter);
  const { nodes } = useSurahProgress(chapter, versesCount);
  const [showFullInfo, setShowFullInfo] = useState(false);

  if (!catalog) {
    return (
      <PageFrame backHref="/" backLabel="Home">
        <UnsupportedSurah chapter={params.chapterNumber} />
      </PageFrame>
    );
  }

  const roadmap = `/surah/${chapter}`;
  const surah = bundle?.surah;
  const infoParagraphs = splitTafsirParagraphs(bundle?.chapterInfo?.text);

  const onContinue = () => {
    progressStore.set((s) => completeIntro(s, chapter));
    setLocation(`/surah/${chapter}/ayah/1`);
  };

  return (
    <LearningShell
      closeHref={roadmap}
      stepLabel={`1/${nodes.length}`}
      progress={0.5 / nodes.length}
      footer={
        <ContinueButton onClick={onContinue}>Continue to Ayah 1</ContinueButton>
      }
    >
      <div className="mb-6 mt-2 text-center">
        <p className="text-[11px] uppercase tracking-[0.24em] text-emerald">
          Introduction
        </p>
        <h1 className="mt-2 font-display text-[32px] leading-tight text-forest">
          Before the first ayah
        </h1>
      </div>

      <div className="space-y-4">
        <ActivityCard
          activity={ACTIVITIES[0]}
          index={0}
          className="!p-0 border-none bg-transparent shadow-none"
        >
          {query.isLoading ? (
            <SkeletonBlock />
          ) : query.isError ? (
            <ErrorState onRetry={() => query.refetch()} />
          ) : (
            <ArchFrame>
              <div className="text-center">
                {ready && surah ? (
                  <QuranText
                    as="h2"
                    className="text-5xl !leading-[1.7] text-forest"
                    testId="text-intro-arabic-name"
                  >
                    {surah.nameArabic}
                  </QuranText>
                ) : (
                  <NonQuranicPlaceholder
                    compact
                    title="Arabic surah name appears once content is connected"
                  />
                )}
                <p
                  className="mt-3 font-display text-2xl text-forest"
                  data-testid="text-intro-name"
                >
                  {surah?.nameSimple ?? catalog.nameSimple}
                </p>
                <p className="text-sm text-muted-foreground">
                  {surah?.translatedName ?? catalog.translatedName}
                </p>
                <OrnamentRule className="my-5" />
                <dl className="grid grid-cols-3 gap-2 text-center">
                  <div>
                    <dt className="flex justify-center text-gold">
                      <ListOrdered className="h-4 w-4" />
                    </dt>
                    <dd className="mt-1 font-display text-lg text-forest">
                      {chapter}
                    </dd>
                    <p className="text-[10px] uppercase tracking-wider text-muted-foreground">
                      Chapter
                    </p>
                  </div>
                  <div>
                    <dt className="flex justify-center text-gold">
                      <Feather className="h-4 w-4" />
                    </dt>
                    <dd className="mt-1 font-display text-lg text-forest">
                      {versesCount}
                    </dd>
                    <p className="text-[10px] uppercase tracking-wider text-muted-foreground">
                      Ayahs
                    </p>
                  </div>
                  <div>
                    <dt className="flex justify-center text-gold">
                      <MapPin className="h-4 w-4" />
                    </dt>
                    <dd
                      className="mt-1 font-display text-lg capitalize text-forest"
                      data-testid="text-revelation-place"
                    >
                      {surah?.revelationPlace ?? "—"}
                    </dd>
                    <p className="text-[10px] uppercase tracking-wider text-muted-foreground">
                      Revealed
                    </p>
                  </div>
                </dl>
              </div>
            </ArchFrame>
          )}
          {placeholder && (
            <div className="mt-4">
              <NonQuranicPlaceholder message={bundle?.message} />
            </div>
          )}
        </ActivityCard>

        {ready && bundle?.chapterInfo && infoParagraphs.length > 0 && (
          <ActivityCard
            activity={ACTIVITIES[1]}
            index={1}
            aside={
              <span className="text-[10.5px] text-muted-foreground">
                {bundle.chapterInfo.source}
              </span>
            }
          >
            <div className="space-y-3 text-sm leading-relaxed text-ink/85">
              {(showFullInfo
                ? infoParagraphs
                : infoParagraphs.slice(0, 2)
              ).map((p, idx) => (
                <p key={idx}>{p}</p>
              ))}
            </div>
            {infoParagraphs.length > 2 && (
              <button
                type="button"
                onClick={() => setShowFullInfo((v) => !v)}
                className="mt-3 inline-flex items-center gap-1 text-xs font-medium text-emerald"
              >
                <span>{showFullInfo ? "Show less" : "Read more context"}</span>
                <ChevronDown
                  className={cn(
                    "h-3.5 w-3.5 transition-transform",
                    showFullInfo && "rotate-180",
                  )}
                />
              </button>
            )}
          </ActivityCard>
        )}

        <ActivityCard activity={ACTIVITIES[2]} index={2}>
          <ul className="space-y-3.5">
            {[
              {
                icon: <Headphones className="h-4 w-4" />,
                t: "Listen & Read",
                d: "Hear verified recitation and tap any word for its meaning and pronunciation.",
              },
              {
                icon: <BookOpen className="h-4 w-4" />,
                t: "Understand",
                d: "Complete Understanding on an ayah to unlock the next ayah on your path.",
              },
              {
                icon: <Brain className="h-4 w-4" />,
                t: "Memorize independently",
                d: "Practice ordering, missing words, and solo recall without hints to earn mastery.",
              },
            ].map((s) => (
              <li key={s.t} className="flex gap-3">
                <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-parchment text-forest">
                  {s.icon}
                </span>
                <div>
                  <p className="text-sm font-medium text-ink">{s.t}</p>
                  <p className="text-[13px] text-muted-foreground">{s.d}</p>
                </div>
              </li>
            ))}
          </ul>
        </ActivityCard>
      </div>
    </LearningShell>
  );
}
