import { motion } from "framer-motion";
import { BookOpen, Brain, Check, Lock, Sparkles, Feather, Home } from "lucide-react";
import { Link, useLocation, useParams } from "wouter";
import { useSurahBundle } from "@/hooks/use-surah-bundle";
import { useSurahProgress } from "@/hooks/use-progress";
import { useToast } from "@/hooks/use-toast";
import { PageFrame } from "@/components/page-frame";
import { NonQuranicPlaceholder, ErrorState, UnsupportedSurah } from "@/components/content-states";
import { QuranText } from "@/components/quran-text";
import type { CompletionState, RoadmapNode } from "@/types/learning";
import { cn } from "@/lib/utils";

const W = 320;
const GAP = 132;
const TOP = 56;

function positions(count: number) {
  return Array.from({ length: count }, (_, i) => {
    const edge = i === 0 || i === count - 1;
    const x = edge ? W / 2 : W / 2 + (i % 2 ? 78 : -78);
    return { x, y: TOP + i * GAP };
  });
}

function segment(a: { x: number; y: number }, b: { x: number; y: number }) {
  const my = (a.y + b.y) / 2;
  return `M ${a.x} ${a.y} C ${a.x} ${my}, ${b.x} ${my}, ${b.x} ${b.y}`;
}

function Indicator({ state, icon, label }: { state: CompletionState | null; icon: React.ReactNode; label: string }) {
  return (
    <span title={`${label}: ${state?.replace("_", " ")}`} className={cn(
      "grid h-6 w-6 place-items-center rounded-full border text-[10px] shadow-sm",
      state === "completed" ? "border-emerald bg-emerald text-ivory" : state === "in_progress" ? "border-gold bg-gold/25 text-forest" : "border-border bg-ivory text-muted-foreground",
    )}>{icon}</span>
  );
}

function NodeButton({ node, onLocked }: { node: RoadmapNode; onLocked: () => void }) {
  const [, setLocation] = useLocation();
  const big = node.kind !== "ayah";
  const size = big ? 76 : 66;
  const locked = node.state === "locked";
  const done = node.state === "completed";
  const inner = node.kind === "intro" ? <Feather className="h-6 w-6" /> : node.kind === "mastery" ? <Sparkles className="h-6 w-6" /> : <span className="font-display text-2xl">{node.verseNumber}</span>;
  return (
    <motion.button
      whileHover={locked ? undefined : { scale: 1.05 }}
      whileTap={{ scale: 0.94 }}
      onClick={() => (locked ? onLocked() : setLocation(node.href))}
      aria-label={`${node.kind === "ayah" ? `Ayah ${node.verseNumber}` : node.kind === "intro" ? "Introduction" : "Mastery checkpoint"} — ${node.state.replace("_", " ")}`}
      data-testid={`node-${node.id}`}
      data-state={node.state}
      className={cn(
        "relative grid place-items-center rounded-full border-2 transition-colors",
        locked && "border-border bg-parchment text-muted-foreground/70",
        node.state === "available" && "border-gold bg-card text-forest shadow-lg",
        node.state === "in_progress" && "border-emerald bg-card text-emerald shadow-lg",
        done && "border-forest bg-forest text-gold shadow-md",
      )}
      style={{ width: size, height: size }}
    >
      {(node.state === "available" || node.state === "in_progress") && (
        <motion.span className={cn("absolute -inset-1.5 rounded-full border", node.state === "available" ? "border-gold/70" : "border-emerald/60")} animate={{ scale: [1, 1.14, 1], opacity: [0.8, 0, 0.8] }} transition={{ duration: 3.2, repeat: Infinity, ease: "easeInOut" }} />
      )}
      {node.state === "in_progress" && (
        <svg className="absolute inset-0 -rotate-90" viewBox="0 0 66 66"><circle cx="33" cy="33" r="29" fill="none" stroke="#36846B" strokeWidth="3" strokeDasharray={`${2 * Math.PI * 29 * ((node.understanding === "completed" ? 0.5 : 0.15) + (node.memorization === "completed" ? 0.5 : 0))} 999`} strokeLinecap="round" /></svg>
      )}
      {locked ? <Lock className="h-5 w-5" /> : inner}
      {done && node.kind !== "ayah" && <span className="absolute -right-1 -top-1 grid h-6 w-6 place-items-center rounded-full bg-gold text-forest"><Check className="h-3.5 w-3.5" strokeWidth={3} /></span>}
    </motion.button>
  );
}

export default function Roadmap() {
  const params = useParams<{ chapterNumber: string }>();
  const chapter = Number(params.chapterNumber);
  const { query, bundle, ready, placeholder, catalog, versesCount } = useSurahBundle(chapter);
  const { nodes, progress } = useSurahProgress(chapter, versesCount);
  const { toast } = useToast();

  if (!catalog) return <PageFrame backHref="/" backLabel="Home"><UnsupportedSurah chapter={params.chapterNumber} /></PageFrame>;

  const pts = positions(nodes.length);
  const height = TOP * 2 + (nodes.length - 1) * GAP;
  const onLocked = () => toast({ title: "This step is still resting", description: "Complete the step before it to open this one." });

  return (
    <PageFrame backHref="/" backLabel="Home">
      <div className="text-center">
        <p className="text-[11px] uppercase tracking-[0.24em] text-emerald">Surah {chapter} · {versesCount} ayahs</p>
        <h1 className="mt-2 font-display text-4xl tracking-tight text-forest" data-testid="text-roadmap-title">{bundle?.surah?.nameSimple ?? catalog.nameSimple}</h1>
        {ready && bundle?.surah && <QuranText as="div" className="mt-1 text-3xl !leading-[1.8] text-emerald">{bundle.surah.nameArabic}</QuranText>}
        <div className="mx-auto mt-4 h-1.5 w-40 overflow-hidden rounded-full bg-parchment">
          <motion.div className="h-full rounded-full bg-emerald" initial={{ width: 0 }} animate={{ width: `${progress.fraction * 100}%` }} transition={{ duration: 1, ease: [0.22, 1, 0.36, 1] }} />
        </div>
        <p className="mt-2 text-xs text-muted-foreground" data-testid="text-roadmap-progress">{progress.completedAyahs} of {versesCount} ayahs complete</p>
      </div>

      {placeholder && <div className="mt-6"><NonQuranicPlaceholder message={bundle?.message} compact /></div>}
      {query.isError && <div className="mt-6"><ErrorState onRetry={() => query.refetch()} /></div>}

      <div className="relative mx-auto mt-6" style={{ width: W, height }} data-testid="roadmap-path">
        <svg width={W} height={height} className="absolute inset-0" aria-hidden="true">
          {pts.slice(1).map((p, i) => (
            <path key={`b${i}`} d={segment(pts[i], p)} fill="none" stroke="#C6A66B" strokeOpacity="0.5" strokeWidth="2.5" strokeDasharray="2 9" strokeLinecap="round" />
          ))}
          {pts.slice(1).map((p, i) => nodes[i].state === "completed" ? (
            <motion.path key={`p${i}`} d={segment(pts[i], p)} fill="none" stroke="#36846B" strokeWidth="5" strokeLinecap="round" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ delay: 0.2 + i * 0.15, duration: 0.8, ease: "easeInOut" }} />
          ) : null)}
        </svg>
        {nodes.map((node, i) => {
          const p = pts[i];
          const labelLeft = p.x > W / 2;
          return (
            <motion.div key={node.id} className="absolute" style={{ left: p.x, top: p.y }} initial={{ opacity: 0, scale: 0.6 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 0.1 + i * 0.07, type: "spring", stiffness: 160, damping: 16 }}>
              <div className="-translate-x-1/2 -translate-y-1/2">
                <NodeButton node={node} onLocked={onLocked} />
                {node.kind === "ayah" && (
                  <div className="absolute -bottom-3 left-1/2 flex -translate-x-1/2 gap-1" data-testid={`indicators-${node.id}`}>
                    <Indicator state={node.understanding} label="Understanding" icon={<BookOpen className="h-3 w-3" />} />
                    <Indicator state={node.memorization} label="Memorization" icon={<Brain className="h-3 w-3" />} />
                  </div>
                )}
                <div className={cn("pointer-events-none absolute top-1/2 w-28 -translate-y-1/2", node.kind !== "ayah" ? "left-full ml-4" : labelLeft ? "right-full mr-4 text-right" : "left-full ml-4")}>
                  <p className="font-display text-[15px] leading-tight text-forest">{node.kind === "intro" ? "Introduction" : node.kind === "mastery" ? "Mastery" : `Ayah ${node.verseNumber}`}</p>
                  <p className="text-[11px] capitalize text-muted-foreground">{node.state.replace("_", " ")}</p>
                </div>
              </div>
            </motion.div>
          );
        })}
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-center gap-4 text-[11px] text-muted-foreground">
        <span className="flex items-center gap-1.5"><BookOpen className="h-3.5 w-3.5 text-emerald" /> Understanding</span>
        <span className="flex items-center gap-1.5"><Brain className="h-3.5 w-3.5 text-gold" /> Memorization</span>
        <Link href="/" data-testid="link-home" className="flex items-center gap-1.5 hover:text-forest"><Home className="h-3.5 w-3.5" /> Home</Link>
      </div>
    </PageFrame>
  );
}
