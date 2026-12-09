import { motion } from "framer-motion";
import { ArrowRight, BookOpen, Brain, Map, Settings2, Moon } from "lucide-react";
import { Link } from "wouter";
import { useSurahBundle } from "@/hooks/use-surah-bundle";
import { useSurahProgress } from "@/hooks/use-progress";
import { DEFAULT_CHAPTER } from "@/lib/surah-catalog";
import { QuranText } from "@/components/quran-text";
import { OrnamentRule, StarMark } from "@/components/ornament";
import { ProgressRing } from "@/components/progress-ring";
import { NonQuranicPlaceholder, ErrorState } from "@/components/content-states";
import { Skeleton } from "@/components/ui/skeleton";

const rise = (d: number) => ({ initial: { opacity: 0, y: 18 }, animate: { opacity: 1, y: 0 }, transition: { delay: d, duration: 0.7, ease: [0.22, 1, 0.36, 1] as const } });

export default function Home() {
  const chapter = DEFAULT_CHAPTER;
  const { query, bundle, ready, placeholder, catalog, versesCount } = useSurahBundle(chapter);
  const { progress, next, nodes } = useSurahProgress(chapter, versesCount);
  const ayahNodes = nodes.filter((n) => n.kind === "ayah");
  const understood = ayahNodes.filter((n) => n.understanding === "completed").length;
  const memorized = ayahNodes.filter((n) => n.memorization === "completed").length;

  return (
    <div className="mx-auto min-h-[100dvh] w-full max-w-xl px-5 pb-16 pt-5 sm:px-8">
      <header className="flex items-center justify-between">
        <div className="flex items-center gap-2 text-forest">
          <StarMark className="h-6 w-6 text-gold" />
          <span className="font-display text-lg tracking-tight">Furqan</span>
        </div>
        <Link href="/settings" data-testid="link-settings" aria-label="Settings and sources" className="grid h-10 w-10 place-items-center rounded-full border border-border bg-card/70 text-ink transition-colors hover:border-gold">
          <Settings2 className="h-[18px] w-[18px]" />
        </Link>
      </header>

      <motion.section {...rise(0.05)} className="mt-10">
        <p className="flex items-center gap-2 text-[11px] font-medium uppercase tracking-[0.24em] text-emerald"><Moon className="h-3.5 w-3.5" /> Ramadan study companion</p>
        <h1 className="mt-3 font-display text-[40px] font-light leading-[1.02] tracking-tight text-forest sm:text-5xl">
          One surah, <em className="font-normal text-emerald">held close</em> through the nights.
        </h1>
        <p className="mt-4 max-w-sm text-[15px] leading-relaxed text-ink/75">
          Listen, read, understand, and carry each ayah of Surah Al-Fil in your heart — one quiet step at a time.
        </p>
      </motion.section>

      <motion.section {...rise(0.18)} className="relative mt-9 overflow-hidden rounded-[32px] bg-forest p-6 text-ivory shadow-xl" data-testid="card-surah">
        <div className="girih-bg pointer-events-none absolute inset-0 opacity-70" />
        <div className="pointer-events-none absolute -right-16 -top-16 h-56 w-56 rounded-full bg-emerald/30 blur-3xl" />
        <div className="relative flex items-start justify-between gap-4">
          <div>
            <p className="text-[11px] uppercase tracking-[0.2em] text-gold">Surah {chapter}</p>
            <h2 className="mt-1 font-display text-3xl" data-testid="text-surah-name">{bundle?.surah?.nameSimple ?? catalog?.nameSimple}</h2>
            <p className="text-sm text-ivory/70">{bundle?.surah?.translatedName ?? catalog?.translatedName} · {versesCount} ayahs</p>
          </div>
          <ProgressRing value={progress.fraction} size={76} stroke={5}>
            <span className="font-display text-lg tabular-nums" data-testid="text-progress-percent">{Math.round(progress.fraction * 100)}<span className="text-xs text-ivory/60">%</span></span>
          </ProgressRing>
        </div>
        <div className="relative mt-6 min-h-[64px]">
          {query.isLoading ? (
            <Skeleton className="ml-auto h-12 w-40 rounded-2xl bg-ivory/10" />
          ) : ready && bundle?.surah ? (
            <QuranText as="h2" className="text-right text-5xl !text-ivory !leading-[1.6]" testId="text-surah-arabic">{bundle.surah.nameArabic}</QuranText>
          ) : (
            <span className="inline-flex rounded-full border border-gold/50 px-3 py-1 text-[10px] uppercase tracking-[0.16em] text-gold">Non-Quranic Placeholder · content pending</span>
          )}
        </div>
        <Link href={next.href} data-testid="button-journey-cta" className="relative mt-6 flex items-center justify-between rounded-full bg-ivory py-2 pl-6 pr-2 text-forest transition-transform active:scale-[0.98]">
          <span className="font-medium">{next.label}</span>
          <span className="grid h-11 w-11 place-items-center rounded-full bg-gold text-forest"><ArrowRight className="h-5 w-5" /></span>
        </Link>
      </motion.section>

      {placeholder && (
        <motion.div {...rise(0.26)} className="mt-5"><NonQuranicPlaceholder message={bundle?.message} compact={false} /></motion.div>
      )}
      {query.isError && (
        <motion.div {...rise(0.26)} className="mt-5"><ErrorState onRetry={() => query.refetch()} /></motion.div>
      )}

      <motion.section {...rise(0.3)} className="mt-10">
        <OrnamentRule />
        <h3 className="mt-6 font-display text-xl text-forest">Your progress</h3>
        <div className="mt-4 grid grid-cols-2 gap-3">
          <div className="col-span-2 flex items-center justify-between rounded-3xl border border-card-border bg-card p-5 shadow-sm">
            <div>
              <p className="text-xs text-muted-foreground">Ayahs complete</p>
              <p className="font-display text-3xl text-forest" data-testid="text-ayahs-complete">{progress.completedAyahs}<span className="text-lg text-muted-foreground"> / {progress.totalAyahs}</span></p>
            </div>
            <div className="flex gap-1.5">
              {ayahNodes.map((n) => (
                <motion.span
                  key={n.id}
                  initial={{ scaleY: 0.3 }}
                  animate={{ scaleY: 1 }}
                  className={
                    "h-10 w-2.5 origin-bottom rounded-full " +
                    (n.state === "mastered"
                      ? "bg-forest"
                      : n.state === "partially_completed"
                        ? "bg-emerald"
                        : n.state === "active"
                          ? "bg-gold"
                          : "bg-parchment")
                  }
                />
              ))}
            </div>
          </div>
          <div className="rounded-3xl border border-card-border bg-card p-4 shadow-sm">
            <BookOpen className="h-5 w-5 text-emerald" />
            <p className="mt-3 font-display text-2xl text-forest" data-testid="text-understood">{understood}</p>
            <p className="text-xs text-muted-foreground">understood</p>
          </div>
          <div className="rounded-3xl border border-card-border bg-card p-4 shadow-sm">
            <Brain className="h-5 w-5 text-gold" />
            <p className="mt-3 font-display text-2xl text-forest" data-testid="text-memorized">{memorized}</p>
            <p className="text-xs text-muted-foreground">memorized</p>
          </div>
        </div>
        <Link href={`/surah/${chapter}`} data-testid="link-roadmap" className="mt-3 flex items-center justify-between rounded-3xl border border-dashed border-gold/70 px-5 py-4 text-forest transition-colors hover:bg-parchment/50">
          <span className="flex items-center gap-3"><Map className="h-5 w-5 text-gold" /> View the path</span>
          <ArrowRight className="h-4 w-4" />
        </Link>
      </motion.section>

      <footer className="mt-14 flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-xs text-muted-foreground">
        <Link href="/settings" data-testid="link-footer-settings" className="hover:text-forest">Settings & Sources</Link>
        <Link href="/privacy" data-testid="link-footer-privacy" className="hover:text-forest">Privacy</Link>
        <Link href="/terms" data-testid="link-footer-terms" className="hover:text-forest">Terms</Link>
      </footer>
    </div>
  );
}
