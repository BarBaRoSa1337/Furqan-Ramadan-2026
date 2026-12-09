import { motion } from "framer-motion";
import { Link, useParams } from "wouter";
import { BookOpen, Brain, Lock, Sparkles, Check } from "lucide-react";
import { useSurahBundle } from "@/hooks/use-surah-bundle";
import { useSurahProgress } from "@/hooks/use-progress";
import { completeMastery, progressStore } from "@/lib/progress-store";
import { LearningShell, ContinueButton } from "@/components/learning-shell";
import { PageFrame } from "@/components/page-frame";
import { QuranText } from "@/components/quran-text";
import { StarMark, OrnamentRule } from "@/components/ornament";
import { ProgressRing } from "@/components/progress-ring";
import { UnsupportedSurah, NonQuranicPlaceholder } from "@/components/content-states";
import { cn } from "@/lib/utils";

export default function Mastery() {
  const params = useParams<{ chapterNumber: string }>();
  const chapter = Number(params.chapterNumber);
  const { bundle, ready, placeholder, catalog, versesCount } = useSurahBundle(chapter);
  const { nodes, surah, progress } = useSurahProgress(chapter, versesCount);

  if (!catalog) return <PageFrame backHref="/" backLabel="Home"><UnsupportedSurah chapter={params.chapterNumber} /></PageFrame>;
  const roadmap = `/surah/${chapter}`;
  const node = nodes.find((n) => n.kind === "mastery");
  const name = bundle?.surah?.nameSimple ?? catalog.nameSimple;

  if (node?.state === "locked") {
    return (
      <PageFrame backHref={roadmap} backLabel="Path">
        <div className="rounded-[28px] border border-card-border bg-card p-8 text-center shadow-sm" data-testid="state-mastery-locked">
          <div className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-parchment text-muted-foreground"><Lock className="h-6 w-6" /></div>
          <p className="mt-4 font-display text-2xl text-forest">The checkpoint waits for you</p>
          <p className="mt-1 text-sm text-muted-foreground">Complete all {versesCount} ayahs — {progress.completedAyahs} done so far.</p>
          <Link href={roadmap} data-testid="link-roadmap" className="mt-6 inline-flex rounded-full bg-forest px-6 py-3 text-sm text-ivory">Return to the path</Link>
        </div>
      </PageFrame>
    );
  }

  const sealed = surah.masteryCompleted;
  const ayahNodes = nodes.filter((n) => n.kind === "ayah");

  return (
    <LearningShell closeHref={roadmap} stepLabel={`${nodes.length}/${nodes.length}`} progress={sealed ? 1 : (nodes.length - 1) / nodes.length}
      footer={sealed ? (
        <div className="grid grid-cols-2 gap-3">
          <Link href={roadmap} data-testid="link-roadmap" className="rounded-full border border-forest py-4 text-center text-[15px] text-forest">View path</Link>
          <Link href="/" data-testid="link-home" className="rounded-full bg-forest py-4 text-center text-[15px] text-ivory">Home</Link>
        </div>
      ) : (
        <ContinueButton testId="button-seal" onClick={() => progressStore.set((s) => completeMastery(s, chapter))}>Seal Surah {name}</ContinueButton>
      )}
    >
      <div className="mt-4 flex flex-col items-center text-center">
        <motion.div initial={{ scale: 0.7, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: "spring", stiffness: 120, damping: 14 }}>
          <ProgressRing value={sealed ? 1 : progress.fraction} size={132} stroke={5}>
            <motion.div animate={sealed ? { rotate: 45 } : { rotate: 0 }} transition={{ duration: 1.4, ease: "easeInOut" }} className={cn("grid h-20 w-20 place-items-center rounded-full", sealed ? "bg-forest text-gold" : "bg-parchment text-forest")}>
              {sealed ? <StarMark filled className="h-10 w-10" /> : <Sparkles className="h-8 w-8" />}
            </motion.div>
          </ProgressRing>
        </motion.div>
        <p className="mt-6 text-[11px] uppercase tracking-[0.24em] text-emerald">Mastery checkpoint</p>
        <h1 className="mt-2 font-display text-[32px] leading-tight text-forest" data-testid="text-mastery-title">{sealed ? `Surah ${name}, carried with you` : "Every ayah, gathered"}</h1>
        <p className="mt-2 max-w-xs text-sm text-muted-foreground">{sealed ? "May it stay with you beyond these nights. Return any time to listen again." : "Look back over the five ayahs, then seal the surah when you're ready."}</p>
      </div>

      <OrnamentRule className="my-8" />
      {placeholder && <div className="mb-4"><NonQuranicPlaceholder message={bundle?.message} compact /></div>}

      <ol className="space-y-3" data-testid="list-review">
        {ayahNodes.map((n, i) => {
          const a = bundle?.ayahs.find((x) => x.verseNumber === n.verseNumber);
          return (
            <motion.li key={n.id} initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.2 + i * 0.08 }} className="rounded-3xl border border-card-border bg-card p-4 shadow-sm">
              <div className="flex items-center justify-between">
                <Link href={n.href} data-testid={`link-review-ayah-${n.verseNumber}`} className="flex items-center gap-2 text-sm text-forest">
                  <span className="grid h-7 w-7 place-items-center rounded-full bg-forest font-display text-ivory">{n.verseNumber}</span>
                  <span className="font-mono text-xs text-muted-foreground">{n.verseKey}</span>
                </Link>
                <div className="flex gap-1.5 text-[11px]">
                  <span className="flex items-center gap-1 rounded-full bg-emerald/10 px-2 py-1 text-emerald"><BookOpen className="h-3 w-3" />{n.understanding === "completed" && <Check className="h-3 w-3" />}</span>
                  <span className="flex items-center gap-1 rounded-full bg-gold/15 px-2 py-1 text-forest"><Brain className="h-3 w-3" />{n.memorization === "completed" && <Check className="h-3 w-3" />}</span>
                </div>
              </div>
              {ready && a && <QuranText className="mt-2 text-right text-2xl">{a.textUthmani}</QuranText>}
            </motion.li>
          );
        })}
      </ol>
    </LearningShell>
  );
}
