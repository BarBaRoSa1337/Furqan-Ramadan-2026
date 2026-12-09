import { motion } from "framer-motion";
import {
  BookOpen,
  Brain,
  Check,
  Feather,
  Home,
  Lock,
  Moon,
  Sparkles,
} from "lucide-react";
import { Link, useLocation, useParams } from "wouter";
import { useSurahBundle } from "@/hooks/use-surah-bundle";
import { useSurahProgress } from "@/hooks/use-progress";
import { useToast } from "@/hooks/use-toast";
import { progressStore, setPreferredReciter } from "@/lib/progress-store";
import { audioManager } from "@/lib/audio-manager";
import { PageFrame } from "@/components/page-frame";
import {
  ErrorState,
  NonQuranicPlaceholder,
  UnsupportedSurah,
} from "@/components/content-states";
import { QuranText } from "@/components/quran-text";
import { SurahAudioPlayer } from "@/components/surah-audio-player";
import type { CompletionState, NodeState, RoadmapNode } from "@/types/learning";
import { cn } from "@/lib/utils";

const W = 320;
const GAP = 128;
const TOP = 54;

function positions(count: number) {
  return Array.from({ length: count }, (_, i) => {
    const edge = i === 0 || i === count - 1;
    const x = edge ? W / 2 : W / 2 + (i % 2 ? 76 : -76);
    return { x, y: TOP + i * GAP };
  });
}

function segment(a: { x: number; y: number }, b: { x: number; y: number }) {
  const my = (a.y + b.y) / 2;
  return `M ${a.x} ${a.y} C ${a.x} ${my}, ${b.x} ${my}, ${b.x} ${b.y}`;
}

function stateLabel(state: NodeState): string {
  switch (state) {
    case "locked":
      return "Locked";
    case "available":
      return "Available";
    case "active":
      return "Active";
    case "partially_completed":
      return "Partly done";
    case "mastered":
      return "Mastered";
  }
}

function DimensionDot({
  state,
  tone,
  icon,
  label,
}: {
  state: CompletionState | null;
  tone: "emerald" | "gold";
  icon: React.ReactNode;
  label: string;
}) {
  const done = state === "completed";
  const inProg = state === "in_progress";
  return (
    <span
      title={`${label}: ${state?.replace("_", " ") ?? "not started"}`}
      aria-label={`${label}: ${state?.replace("_", " ") ?? "not started"}`}
      className={cn(
        "grid h-6 w-6 place-items-center rounded-full border text-[10px] shadow-sm",
        done && tone === "emerald" && "border-emerald bg-emerald text-ivory",
        done && tone === "gold" && "border-gold bg-gold text-forest",
        inProg &&
          tone === "emerald" &&
          "border-emerald/70 bg-emerald/15 text-emerald",
        inProg && tone === "gold" && "border-gold bg-gold/25 text-forest",
        !done && !inProg && "border-border bg-ivory text-muted-foreground",
      )}
    >
      {icon}
    </span>
  );
}

function MoonSeparator({ x, y, testId }: { x: number; y: number; testId: string }) {
  return (
    <div
      aria-hidden="true"
      data-testid={testId}
      className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2"
      style={{ left: x, top: y }}
    >
      <div className="grid h-8 w-8 place-items-center rounded-full border border-gold/60 bg-ivory text-gold shadow-sm">
        <Moon className="h-3.5 w-3.5" />
      </div>
    </div>
  );
}

function StarMasteryButton({
  node,
  onLocked,
}: {
  node: RoadmapNode;
  onLocked: () => void;
}) {
  const [, setLocation] = useLocation();
  const locked = node.state === "locked";
  const mastered = node.state === "mastered";
  const partial = node.state === "partially_completed";

  return (
    <motion.button
      type="button"
      whileHover={locked ? undefined : { scale: 1.06 }}
      whileTap={{ scale: 0.94 }}
      onClick={() => {
        audioManager.stop();
        if (locked) onLocked();
        else setLocation(node.href);
      }}
      aria-label={`Surah Mastery Checkpoint — ${stateLabel(node.state)}`}
      data-testid={`node-${node.id}`}
      data-state={node.state}
      className="relative grid h-[86px] w-[86px] place-items-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold"
    >
      <svg
        viewBox="0 0 100 100"
        className="absolute inset-0 h-full w-full drop-shadow-md"
        aria-hidden="true"
      >
        <g
          fill={
            locked
              ? "#EDE6D8"
              : mastered
                ? "#183D33"
                : partial
                  ? "#36846B"
                  : "#FDFBF6"
          }
          stroke={locked ? "#D7CEBE" : "#C6A66B"}
          strokeWidth="3"
        >
          <rect x="20" y="20" width="60" height="60" rx="8" />
          <rect
            x="20"
            y="20"
            width="60"
            height="60"
            rx="8"
            transform="rotate(45 50 50)"
          />
        </g>
      </svg>
      <span
        className={cn(
          "relative z-10",
          locked
            ? "text-muted-foreground/70"
            : mastered
              ? "text-gold"
              : partial
                ? "text-ivory"
                : "text-forest",
        )}
      >
        {locked ? (
          <Lock className="h-5 w-5" />
        ) : mastered ? (
          <Check className="h-6 w-6" strokeWidth={2.8} />
        ) : (
          <Sparkles className="h-6 w-6" />
        )}
      </span>
    </motion.button>
  );
}

function NodeButton({
  node,
  onLocked,
}: {
  node: RoadmapNode;
  onLocked: () => void;
}) {
  const [, setLocation] = useLocation();
  if (node.kind === "mastery") {
    return <StarMasteryButton node={node} onLocked={onLocked} />;
  }

  const big = node.kind === "intro";
  const size = big ? 74 : 66;
  const locked = node.state === "locked";
  const mastered = node.state === "mastered";
  const partial = node.state === "partially_completed";
  const active = node.state === "active";

  const inner =
    node.kind === "intro" ? (
      <Feather className="h-6 w-6" />
    ) : (
      <span className="font-display text-2xl">{node.verseNumber}</span>
    );

  return (
    <motion.button
      type="button"
      whileHover={locked ? undefined : { scale: 1.05 }}
      whileTap={{ scale: 0.94 }}
      onClick={() => {
        audioManager.stop();
        if (locked) onLocked();
        else setLocation(node.href);
      }}
      aria-label={`${node.kind === "ayah" ? `Ayah ${node.verseNumber}` : "Surah Introduction"} — ${stateLabel(node.state)}`}
      data-testid={`node-${node.id}`}
      data-state={node.state}
      className={cn(
        "relative grid place-items-center rounded-full border-2 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold",
        locked && "border-border bg-parchment text-muted-foreground/70",
        node.state === "available" &&
          "border-gold bg-card text-forest shadow-lg",
        active && "border-emerald bg-card text-emerald shadow-lg",
        partial && "border-emerald bg-emerald/10 text-forest shadow-md",
        mastered && "border-forest bg-forest text-gold shadow-md",
      )}
      style={{ width: size, height: size }}
    >
      {(node.state === "available" || active) && (
        <motion.span
          className={cn(
            "absolute -inset-1.5 rounded-full border",
            active ? "border-emerald/60" : "border-gold/70",
          )}
          animate={{ scale: [1, 1.14, 1], opacity: [0.8, 0, 0.8] }}
          transition={{ duration: 3.2, repeat: Infinity, ease: "easeInOut" }}
        />
      )}
      {locked ? <Lock className="h-5 w-5" /> : inner}
      {mastered && (
        <span className="absolute -right-1 -top-1 grid h-6 w-6 place-items-center rounded-full bg-gold text-forest shadow-sm">
          <Check className="h-3.5 w-3.5" strokeWidth={3} />
        </span>
      )}
    </motion.button>
  );
}

export default function Roadmap() {
  const params = useParams<{ chapterNumber: string }>();
  const chapter = Number(params.chapterNumber);
  const { query, bundle, ready, placeholder, catalog, versesCount, preferredReciterId } =
    useSurahBundle(chapter);
  const { nodes, progress } = useSurahProgress(chapter, versesCount);
  const { toast } = useToast();

  if (!catalog) {
    return (
      <PageFrame backHref="/" backLabel="Home">
        <UnsupportedSurah chapter={params.chapterNumber} />
      </PageFrame>
    );
  }

  const pts = positions(nodes.length);
  const height = TOP * 2 + (nodes.length - 1) * GAP;
  const onLocked = () =>
    toast({
      title: "This step is still resting",
      description:
        "Complete Understanding on the previous step to unlock this one.",
    });

  const handleSelectReciter = (reciterId: number) => {
    audioManager.stop();
    progressStore.set((s) => setPreferredReciter(s, reciterId));
  };

  // Midpoints for first moon separator (between Intro and Ayah 1) and second moon separator (between Ayah 5 and Mastery)
  const firstMoon =
    pts.length >= 2
      ? { x: (pts[0].x + pts[1].x) / 2, y: (pts[0].y + pts[1].y) / 2 }
      : null;
  const secondMoon =
    pts.length >= 2
      ? {
          x: (pts[pts.length - 2].x + pts[pts.length - 1].x) / 2,
          y: (pts[pts.length - 2].y + pts[pts.length - 1].y) / 2,
        }
      : null;

  return (
    <PageFrame backHref="/" backLabel="Home">
      <div className="text-center">
        <p className="text-[11px] uppercase tracking-[0.24em] text-emerald">
          Surah {chapter} · {versesCount} ayahs
        </p>
        <h1
          className="mt-2 font-display text-4xl tracking-tight text-forest"
          data-testid="text-roadmap-title"
        >
          {bundle?.surah?.nameSimple ?? catalog.nameSimple}
        </h1>
        {ready && bundle?.surah && (
          <QuranText
            as="div"
            className="mt-1 text-3xl !leading-[1.8] text-emerald"
          >
            {bundle.surah.nameArabic}
          </QuranText>
        )}

        {/* Dual Understanding & Memorization top progress */}
        <div
          className="mx-auto mt-5 grid max-w-sm grid-cols-2 gap-3 text-left"
          data-testid="roadmap-top-progress"
        >
          <div className="rounded-2xl border border-card-border bg-card px-3.5 py-2.5">
            <div className="flex items-center justify-between text-[11px]">
              <span className="flex items-center gap-1 font-medium text-emerald">
                <BookOpen className="h-3.5 w-3.5" /> Understanding
              </span>
              <span className="tabular-nums text-muted-foreground">
                {progress.understoodAyahs}/{versesCount}
              </span>
            </div>
            <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-parchment">
              <motion.div
                className="h-full rounded-full bg-emerald"
                initial={{ width: 0 }}
                animate={{ width: `${progress.understandingFraction * 100}%` }}
                transition={{ duration: 0.8 }}
              />
            </div>
          </div>

          <div className="rounded-2xl border border-card-border bg-card px-3.5 py-2.5">
            <div className="flex items-center justify-between text-[11px]">
              <span className="flex items-center gap-1 font-medium text-forest">
                <Brain className="h-3.5 w-3.5 text-gold" /> Memorization
              </span>
              <span className="tabular-nums text-muted-foreground">
                {progress.memorizedAyahs}/{versesCount}
              </span>
            </div>
            <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-parchment">
              <motion.div
                className="h-full rounded-full bg-gold"
                initial={{ width: 0 }}
                animate={{ width: `${progress.memorizationFraction * 100}%` }}
                transition={{ duration: 0.8 }}
              />
            </div>
          </div>
        </div>
      </div>

      {ready && bundle?.chapterAudio && (
        <div className="mt-5">
          <SurahAudioPlayer
            chapterAudio={bundle.chapterAudio}
            ayahs={bundle.ayahs}
            availableReciters={bundle.availableReciters}
            selectedReciterId={preferredReciterId}
            onSelectReciter={handleSelectReciter}
          />
        </div>
      )}

      {placeholder && (
        <div className="mt-5">
          <NonQuranicPlaceholder message={bundle?.message} compact />
        </div>
      )}
      {query.isError && (
        <div className="mt-5">
          <ErrorState onRetry={() => query.refetch()} />
        </div>
      )}

      <div
        className="relative mx-auto mt-6"
        style={{ width: W, height }}
        data-testid="roadmap-path"
      >
        <svg
          width={W}
          height={height}
          className="pointer-events-none absolute inset-0"
          aria-hidden="true"
        >
          {pts.slice(1).map((p, i) => (
            <path
              key={`b${i}`}
              d={segment(pts[i], p)}
              fill="none"
              stroke="#C6A66B"
              strokeOpacity="0.5"
              strokeWidth="2.5"
              strokeDasharray="2 9"
              strokeLinecap="round"
            />
          ))}
          {pts.slice(1).map((p, i) => {
            const st = nodes[i].state;
            if (st !== "mastered" && st !== "partially_completed") return null;
            return (
              <motion.path
                key={`p${i}`}
                d={segment(pts[i], p)}
                fill="none"
                stroke={st === "mastered" ? "#183D33" : "#36846B"}
                strokeWidth="4.5"
                strokeLinecap="round"
                initial={{ pathLength: 0 }}
                animate={{ pathLength: 1 }}
                transition={{ delay: 0.15 + i * 0.1, duration: 0.7 }}
              />
            );
          })}
        </svg>

        {firstMoon && (
          <MoonSeparator
            x={firstMoon.x}
            y={firstMoon.y}
            testId="moon-separator-1"
          />
        )}
        {secondMoon && (
          <MoonSeparator
            x={secondMoon.x}
            y={secondMoon.y}
            testId="moon-separator-2"
          />
        )}

        {nodes.map((node, i) => {
          const p = pts[i];
          const labelLeft = p.x > W / 2;
          return (
            <motion.div
              key={node.id}
              className="absolute"
              style={{ left: p.x, top: p.y }}
              initial={{ opacity: 0, scale: 0.65 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{
                delay: 0.08 + i * 0.06,
                type: "spring",
                stiffness: 160,
                damping: 16,
              }}
            >
              <div className="-translate-x-1/2 -translate-y-1/2">
                <NodeButton node={node} onLocked={onLocked} />
                {node.kind === "ayah" && (
                  <div
                    className="absolute -bottom-3 left-1/2 flex -translate-x-1/2 gap-1"
                    data-testid={`indicators-${node.id}`}
                  >
                    <DimensionDot
                      state={node.understanding}
                      tone="emerald"
                      label="Understanding"
                      icon={<BookOpen className="h-3 w-3" />}
                    />
                    <DimensionDot
                      state={node.memorization}
                      tone="gold"
                      label="Memorization"
                      icon={<Brain className="h-3 w-3" />}
                    />
                  </div>
                )}
                <div
                  className={cn(
                    "pointer-events-none absolute top-1/2 w-28 -translate-y-1/2",
                    node.kind !== "ayah"
                      ? "left-full ml-4"
                      : labelLeft
                        ? "right-full mr-4 text-right"
                        : "left-full ml-4",
                  )}
                >
                  <p className="font-display text-[15px] leading-tight text-forest">
                    {node.kind === "intro"
                      ? "Introduction"
                      : node.kind === "mastery"
                        ? "Mastery"
                        : `Ayah ${node.verseNumber}`}
                  </p>
                  <p className="text-[11px] text-muted-foreground">
                    {stateLabel(node.state)}
                  </p>
                </div>
              </div>
            </motion.div>
          );
        })}
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-center gap-4 text-[11px] text-muted-foreground">
        <span className="flex items-center gap-1.5">
          <BookOpen className="h-3.5 w-3.5 text-emerald" /> Understanding (Emerald)
        </span>
        <span className="flex items-center gap-1.5">
          <Brain className="h-3.5 w-3.5 text-gold" /> Memorization (Gold)
        </span>
        <Link
          href="/"
          data-testid="link-home"
          className="flex items-center gap-1.5 hover:text-forest"
        >
          <Home className="h-3.5 w-3.5" /> Home
        </Link>
      </div>
    </PageFrame>
  );
}
