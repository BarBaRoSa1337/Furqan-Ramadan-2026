import { useLocation, useParams } from "wouter";
import { Feather, MapPin, ListOrdered, Headphones, BookOpen, Brain } from "lucide-react";
import { useSurahBundle } from "@/hooks/use-surah-bundle";
import { useSurahProgress } from "@/hooks/use-progress";
import { completeIntro, progressStore } from "@/lib/progress-store";
import { LearningShell, ActivityCard, ContinueButton } from "@/components/learning-shell";
import { QuranText } from "@/components/quran-text";
import { ArchFrame, OrnamentRule } from "@/components/ornament";
import { NonQuranicPlaceholder, ErrorState, SkeletonBlock, UnsupportedSurah } from "@/components/content-states";
import { PageFrame } from "@/components/page-frame";
import type { LearningActivity } from "@/types/learning";

const ACTIVITIES: LearningActivity[] = [
  { id: "intro-meta", kind: "intro", title: "Meet the surah" },
  { id: "intro-path", kind: "intro", title: "How each ayah unfolds" },
];

export default function Intro() {
  const params = useParams<{ chapterNumber: string }>();
  const chapter = Number(params.chapterNumber);
  const [, setLocation] = useLocation();
  const { query, bundle, ready, placeholder, catalog, versesCount } = useSurahBundle(chapter);
  const { nodes } = useSurahProgress(chapter, versesCount);

  if (!catalog) return <PageFrame backHref="/" backLabel="Home"><UnsupportedSurah chapter={params.chapterNumber} /></PageFrame>;

  const roadmap = `/surah/${chapter}`;
  const surah = bundle?.surah;
  const onContinue = () => {
    progressStore.set((s) => completeIntro(s, chapter));
    setLocation(`/surah/${chapter}/ayah/1`);
  };

  return (
    <LearningShell closeHref={roadmap} stepLabel={`1/${nodes.length}`} progress={0.5 / nodes.length} footer={<ContinueButton onClick={onContinue}>Continue to Ayah 1</ContinueButton>}>
      <div className="mb-6 mt-2 text-center">
        <p className="text-[11px] uppercase tracking-[0.24em] text-emerald">Introduction</p>
        <h1 className="mt-2 font-display text-[32px] leading-tight text-forest">Before the first ayah</h1>
      </div>

      <div className="space-y-4">
        <ActivityCard activity={ACTIVITIES[0]} index={0} className="!p-0 border-none bg-transparent shadow-none">
          {query.isLoading ? <SkeletonBlock /> : query.isError ? <ErrorState onRetry={() => query.refetch()} /> : (
            <ArchFrame>
              <div className="text-center">
                {ready && surah ? (
                  <QuranText as="h2" className="text-5xl !leading-[1.7] text-forest" testId="text-intro-arabic-name">{surah.nameArabic}</QuranText>
                ) : (
                  <NonQuranicPlaceholder compact title="Arabic surah name appears once content is connected" />
                )}
                <p className="mt-3 font-display text-2xl text-forest" data-testid="text-intro-name">{surah?.nameSimple ?? catalog.nameSimple}</p>
                <p className="text-sm text-muted-foreground">{surah?.translatedName ?? catalog.translatedName}</p>
                <OrnamentRule className="my-5" />
                <dl className="grid grid-cols-3 gap-2 text-center">
                  <div><dt className="flex justify-center text-gold"><ListOrdered className="h-4 w-4" /></dt><dd className="mt-1 font-display text-lg text-forest">{chapter}</dd><p className="text-[10px] uppercase tracking-wider text-muted-foreground">Chapter</p></div>
                  <div><dt className="flex justify-center text-gold"><Feather className="h-4 w-4" /></dt><dd className="mt-1 font-display text-lg text-forest">{versesCount}</dd><p className="text-[10px] uppercase tracking-wider text-muted-foreground">Ayahs</p></div>
                  <div><dt className="flex justify-center text-gold"><MapPin className="h-4 w-4" /></dt><dd className="mt-1 font-display text-lg capitalize text-forest" data-testid="text-revelation-place">{surah?.revelationPlace ?? "—"}</dd><p className="text-[10px] uppercase tracking-wider text-muted-foreground">Revealed</p></div>
                </dl>
              </div>
            </ArchFrame>
          )}
          {placeholder && <div className="mt-4"><NonQuranicPlaceholder message={bundle?.message} /></div>}
        </ActivityCard>

        <ActivityCard activity={ACTIVITIES[1]} index={1}>
          <ul className="space-y-3.5">
            {[
              { icon: <Headphones className="h-4 w-4" />, t: "Listen", d: "Hear a verified recitation, as many times as you like." },
              { icon: <BookOpen className="h-4 w-4" />, t: "Understand", d: "Read the Uthmani text with its verified English translation." },
              { icon: <Brain className="h-4 w-4" />, t: "Memorize", d: "Mark it once it lives in your memory. Both marks open the next ayah." },
            ].map((s) => (
              <li key={s.t} className="flex gap-3">
                <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-parchment text-forest">{s.icon}</span>
                <div><p className="text-sm font-medium text-ink">{s.t}</p><p className="text-[13px] text-muted-foreground">{s.d}</p></div>
              </li>
            ))}
          </ul>
        </ActivityCard>
      </div>
    </LearningShell>
  );
}
