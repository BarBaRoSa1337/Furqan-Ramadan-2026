import { useEffect, useMemo } from "react";
import { useLocation, useParams, Link } from "wouter";
import { BookOpen, Brain, Lock, ChevronDown } from "lucide-react";
import { useSurahBundle } from "@/hooks/use-surah-bundle";
import { useSurahProgress } from "@/hooks/use-progress";
import { progressStore, setAyahDimension, touchAyahDimension, getAyahProgress } from "@/lib/progress-store";
import { audioManager } from "@/lib/audio-manager";
import { htmlToText } from "@/lib/text";
import { LearningShell, ActivityCard, ContinueButton } from "@/components/learning-shell";
import { RecitationPlayer } from "@/components/recitation-player";
import { DimensionToggle } from "@/components/dimension-toggle";
import { QuranText } from "@/components/quran-text";
import { ArchFrame } from "@/components/ornament";
import { NonQuranicPlaceholder, ErrorState, SkeletonBlock, UnsupportedSurah } from "@/components/content-states";
import { PageFrame } from "@/components/page-frame";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import type { LearningActivity, ProgressDimension } from "@/types/learning";

const ACTIVITIES: LearningActivity[] = [
  { id: "listen", kind: "listen", title: "Listen", description: "Let the recitation settle first." },
  { id: "read", kind: "read", title: "Read" },
  { id: "understand", kind: "understand", title: "Understand", dimension: "understanding" },
  { id: "track", kind: "memorize", title: "Your marks", description: "Both are needed to open the next step." },
];

export default function AyahPage() {
  const params = useParams<{ chapterNumber: string; verseNumber: string }>();
  const chapter = Number(params.chapterNumber);
  const verse = Number(params.verseNumber);
  const [, setLocation] = useLocation();
  const { query, bundle, ready, placeholder, catalog, versesCount } = useSurahBundle(chapter);
  const { nodes, state } = useSurahProgress(chapter, versesCount);

  const node = nodes.find((n) => n.kind === "ayah" && n.verseNumber === verse);
  const ayah = useMemo(() => bundle?.ayahs.find((a) => a.verseNumber === verse) ?? null, [bundle, verse]);
  const ap = getAyahProgress(state, chapter, verse);
  const locked = node?.state === "locked";

  useEffect(() => {
    if (!node || locked) return;
    progressStore.set((s) => touchAyahDimension(s, chapter, verse, "understanding"));
  }, [chapter, verse, locked, node]);

  if (!catalog) return <PageFrame backHref="/" backLabel="Home"><UnsupportedSurah chapter={params.chapterNumber} /></PageFrame>;
  const roadmap = `/surah/${chapter}`;
  if (!node) {
    return <PageFrame backHref={roadmap} backLabel="Path"><div className="rounded-3xl border bg-card p-7 text-center"><p className="font-display text-xl text-forest">There is no Ayah {params.verseNumber} in this surah.</p></div></PageFrame>;
  }
  if (locked) {
    return (
      <PageFrame backHref={roadmap} backLabel="Path">
        <div className="rounded-[28px] border border-card-border bg-card p-8 text-center shadow-sm" data-testid="state-locked">
          <div className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-parchment text-muted-foreground"><Lock className="h-6 w-6" /></div>
          <p className="mt-4 font-display text-2xl text-forest">Ayah {verse} is still resting</p>
          <p className="mt-1 text-sm text-muted-foreground">Complete the step before it to open this ayah.</p>
          <Link href={roadmap} data-testid="link-roadmap" className="mt-6 inline-flex rounded-full bg-forest px-6 py-3 text-sm text-ivory">Return to the path</Link>
        </div>
      </PageFrame>
    );
  }

  const toggle = (dim: ProgressDimension) => {
    const next = ap[dim] === "completed" ? "in_progress" : "completed";
    progressStore.set((s) => setAyahDimension(s, chapter, verse, dim, next));
  };
  const bothDone = ap.understanding === "completed" && ap.memorization === "completed";
  const isLast = verse >= versesCount;
  const onContinue = () => {
    audioManager.stop();
    setLocation(isLast ? `${roadmap}/mastery` : `${roadmap}/ayah/${verse + 1}`);
  };
  const stepIndex = verse + 1;
  const local = (ap.understanding === "completed" ? 0.5 : ap.understanding === "in_progress" ? 0.15 : 0) + (ap.memorization === "completed" ? 0.5 : ap.memorization === "in_progress" ? 0.15 : 0);
  const sessionFraction = (verse + Math.min(1, local)) / nodes.length;
  const recitation = ayah?.recitation ?? null;
  const translationText = ayah?.translation ? htmlToText(ayah.translation.text) : null;
  const tafsirText = ayah?.tafsir ? htmlToText(ayah.tafsir.text) : null;
  const words = (ayah?.words ?? []).filter((w) => w.charTypeName === "word");

  return (
    <LearningShell
      closeHref={roadmap}
      onClose={() => audioManager.stop()}
      stepLabel={`${stepIndex}/${nodes.length}`}
      progress={sessionFraction}
      footer={<ContinueButton onClick={onContinue} disabled={!bothDone} hint={bothDone ? undefined : "Mark Understanding and Memorization to continue"}>{isLast ? "Continue to Mastery" : `Continue to Ayah ${verse + 1}`}</ContinueButton>}
    >
      <div className="mb-5 mt-1 flex items-end justify-between">
        <div>
          <p className="text-[11px] uppercase tracking-[0.24em] text-emerald">{bundle?.surah?.nameSimple ?? catalog.nameSimple}</p>
          <h1 className="font-display text-[30px] leading-tight text-forest" data-testid="text-ayah-title">Ayah {verse}</h1>
        </div>
        <span className="rounded-full border border-gold/60 px-3 py-1 font-mono text-xs text-ink" data-testid="text-verse-key">{ayah?.verseKey ?? `${chapter}:${verse}`}</span>
      </div>

      {query.isLoading ? <SkeletonBlock lines={4} /> : query.isError ? <ErrorState onRetry={() => query.refetch()} /> : (
        <div className="space-y-4">
          {(placeholder || (!ready && bundle)) && <NonQuranicPlaceholder message={bundle?.message} />}

          <ActivityCard activity={ACTIVITIES[0]} index={0}>
            {ready ? (
              <RecitationPlayer src={recitation?.audioUrl ?? null} reciter={recitation?.reciterName} onPlay={() => progressStore.set((s) => touchAyahDimension(s, chapter, verse, "memorization"))} />
            ) : (
              <RecitationPlayer src={null} />
            )}
          </ActivityCard>

          <ActivityCard activity={ACTIVITIES[1]} index={1} className="!p-0 border-none bg-transparent shadow-none">
            {ready && ayah ? (
              <ArchFrame>
                <QuranText className="text-center text-[34px] sm:text-[40px]" testId="text-ayah-uthmani">{ayah.textUthmani}</QuranText>
                {words.length > 0 && (
                  <div dir="rtl" className="mt-6 flex flex-wrap justify-center gap-2 border-t border-gold/25 pt-5" data-testid="list-words">
                    {words.map((w) => (
                      <div key={w.id} className="rounded-2xl bg-ivory px-3 py-2 text-center">
                        <QuranText as="span" className="block text-xl !leading-[1.9]">{w.textUthmani}</QuranText>
                        {w.meaningEnglish && <span dir="ltr" className="block text-[11px] text-muted-foreground">{w.meaningEnglish}</span>}
                      </div>
                    ))}
                  </div>
                )}
              </ArchFrame>
            ) : (
              <div className="rounded-[26px] border border-dashed border-gold bg-card p-6 text-center">
                <span className="text-[10px] font-semibold uppercase tracking-[0.16em] text-ink">Non-Quranic Placeholder</span>
                <p className="mt-2 text-sm text-muted-foreground">The Uthmani text of this ayah will appear here once verified content is available.</p>
              </div>
            )}
          </ActivityCard>

          <ActivityCard activity={ACTIVITIES[2]} index={2} aside={ayah?.translation ? <span className="text-right text-[10.5px] text-muted-foreground">{ayah.translation.resourceName}</span> : undefined}>
            {ready && translationText ? (
              <p className="font-display text-[19px] leading-relaxed text-ink" data-testid="text-translation">{translationText}</p>
            ) : (
              <p className="text-sm text-muted-foreground" data-testid="text-translation-unavailable"><span className="mr-1 font-semibold uppercase tracking-wider text-[10px] text-ink">Non-Quranic Placeholder.</span> Verified translation unavailable.</p>
            )}
            {ready && tafsirText && (
              <Collapsible className="mt-4 border-t border-border pt-3">
                <CollapsibleTrigger data-testid="button-toggle-tafsir" className="group flex w-full items-center justify-between text-sm text-emerald">
                  <span>Tafsir · {ayah?.tafsir?.resourceName}</span>
                  <ChevronDown className="h-4 w-4 transition-transform group-data-[state=open]:rotate-180" />
                </CollapsibleTrigger>
                <CollapsibleContent>
                  <p className="mt-3 whitespace-pre-line text-[14px] leading-relaxed text-ink/80" data-testid="text-tafsir">{tafsirText}</p>
                </CollapsibleContent>
              </Collapsible>
            )}
          </ActivityCard>

          <ActivityCard activity={ACTIVITIES[3]} index={3}>
            <div className="space-y-2.5">
              <DimensionToggle testId="toggle-understanding" label="Understanding" description="I know what this ayah says" state={ap.understanding} onToggle={() => toggle("understanding")} icon={<BookOpen className="h-[18px] w-[18px]" />} />
              <DimensionToggle testId="toggle-memorization" label="Memorization" description="I can recite it from memory" state={ap.memorization} onToggle={() => toggle("memorization")} icon={<Brain className="h-[18px] w-[18px]" />} />
            </div>
          </ActivityCard>
        </div>
      )}
    </LearningShell>
  );
}
