import type {
  AyahProgress,
  CompletionState,
  NextStep,
  NodeState,
  ProgressDimension,
  ProgressState,
  RoadmapNode,
  SessionProgress,
  SurahProgress,
} from "@/types/learning";

export const STORAGE_KEY = "furqan-coach:progress:v1";

/* ---------------- Pure logic (Node-testable) ---------------- */

export const verseKeyOf = (chapter: number, verse: number) => `${chapter}:${verse}`;

export function createEmptyState(): ProgressState {
  return { version: 1, surahs: {} };
}

export function createEmptySurahProgress(chapterNumber: number): SurahProgress {
  return { chapterNumber, introCompleted: false, masteryCompleted: false, ayahs: {}, lastRoute: null, updatedAt: null };
}

export function emptyAyah(verseKey: string): AyahProgress {
  return { verseKey, understanding: "not_started", memorization: "not_started", updatedAt: null };
}

export function getSurahProgress(state: ProgressState, chapter: number): SurahProgress {
  return state.surahs[String(chapter)] ?? createEmptySurahProgress(chapter);
}

export function getAyahProgress(state: ProgressState, chapter: number, verse: number): AyahProgress {
  const key = verseKeyOf(chapter, verse);
  return getSurahProgress(state, chapter).ayahs[key] ?? emptyAyah(key);
}

function withSurah(state: ProgressState, chapter: number, fn: (s: SurahProgress) => SurahProgress, now: string): ProgressState {
  const next = fn(getSurahProgress(state, chapter));
  return { ...state, surahs: { ...state.surahs, [String(chapter)]: { ...next, updatedAt: now } } };
}

export function completeIntro(state: ProgressState, chapter: number, now = new Date().toISOString()): ProgressState {
  return withSurah(state, chapter, (s) => ({ ...s, introCompleted: true }), now);
}

export function completeMastery(state: ProgressState, chapter: number, now = new Date().toISOString()): ProgressState {
  return withSurah(state, chapter, (s) => ({ ...s, masteryCompleted: true }), now);
}

export function setLastRoute(state: ProgressState, chapter: number, route: string, now = new Date().toISOString()): ProgressState {
  return withSurah(state, chapter, (s) => ({ ...s, lastRoute: route }), now);
}

export function setAyahDimension(
  state: ProgressState,
  chapter: number,
  verse: number,
  dimension: ProgressDimension,
  value: CompletionState,
  now = new Date().toISOString(),
): ProgressState {
  const key = verseKeyOf(chapter, verse);
  return withSurah(state, chapter, (s) => {
    const current = s.ayahs[key] ?? emptyAyah(key);
    return { ...s, ayahs: { ...s.ayahs, [key]: { ...current, [dimension]: value, updatedAt: now } } };
  }, now);
}

/** Moves a dimension from not_started to in_progress; never downgrades. */
export function touchAyahDimension(state: ProgressState, chapter: number, verse: number, dimension: ProgressDimension, now?: string): ProgressState {
  const current = getAyahProgress(state, chapter, verse)[dimension];
  if (current !== "not_started") return state;
  return setAyahDimension(state, chapter, verse, dimension, "in_progress", now);
}

export function isAyahComplete(a: AyahProgress): boolean {
  return a.understanding === "completed" && a.memorization === "completed";
}

export function computeRoadmapNodes(state: ProgressState, chapter: number, versesCount: number): RoadmapNode[] {
  const s = getSurahProgress(state, chapter);
  const nodes: RoadmapNode[] = [];
  const base = `/surah/${chapter}`;
  nodes.push({
    id: "intro", kind: "intro", verseNumber: null, verseKey: null,
    state: s.introCompleted ? "completed" : "available",
    understanding: null, memorization: null, href: `${base}/intro`,
  });
  let prevDone = s.introCompleted;
  let allDone = true;
  for (let v = 1; v <= versesCount; v++) {
    const key = verseKeyOf(chapter, v);
    const a = s.ayahs[key] ?? emptyAyah(key);
    const done = isAyahComplete(a);
    const started = a.understanding !== "not_started" || a.memorization !== "not_started";
    let st: NodeState;
    if (!prevDone) st = "locked";
    else if (done) st = "completed";
    else if (started) st = "in_progress";
    else st = "available";
    nodes.push({
      id: `ayah-${v}`, kind: "ayah", verseNumber: v, verseKey: key, state: st,
      understanding: a.understanding, memorization: a.memorization, href: `${base}/ayah/${v}`,
    });
    prevDone = prevDone && done;
    if (!done) allDone = false;
  }
  const masteryUnlocked = s.introCompleted && allDone;
  nodes.push({
    id: "mastery", kind: "mastery", verseNumber: null, verseKey: null,
    state: !masteryUnlocked ? "locked" : s.masteryCompleted ? "completed" : "available",
    understanding: null, memorization: null, href: `${base}/mastery`,
  });
  return nodes;
}

export function calculateProgress(state: ProgressState, chapter: number, versesCount: number): SessionProgress {
  const s = getSurahProgress(state, chapter);
  let units = s.introCompleted ? 1 : 0;
  let completedAyahs = 0;
  for (let v = 1; v <= versesCount; v++) {
    const a = s.ayahs[verseKeyOf(chapter, v)];
    if (!a) continue;
    if (a.understanding === "completed") units++;
    if (a.memorization === "completed") units++;
    if (isAyahComplete(a)) completedAyahs++;
  }
  if (s.masteryCompleted) units++;
  const totalUnits = 2 + versesCount * 2;
  return { fraction: totalUnits ? units / totalUnits : 0, completedUnits: units, totalUnits, completedAyahs, totalAyahs: versesCount };
}

export function getNextStep(state: ProgressState, chapter: number, versesCount: number): NextStep {
  const nodes = computeRoadmapNodes(state, chapter, versesCount);
  const s = getSurahProgress(state, chapter);
  const untouched = !s.introCompleted && Object.keys(s.ayahs).length === 0;
  if (untouched) return { mode: "start", label: "Begin the journey", href: `/surah/${chapter}/intro` };
  const next = nodes.find((n) => n.state === "in_progress") ?? nodes.find((n) => n.state === "available");
  if (!next) return { mode: "review", label: "Review the surah", href: `/surah/${chapter}` };
  const label = next.kind === "intro" ? "Resume introduction" : next.kind === "mastery" ? "Enter mastery checkpoint" : `Resume Ayah ${next.verseNumber}`;
  return { mode: "resume", label, href: next.href };
}

export function resetProgress(state: ProgressState, chapter?: number): ProgressState {
  if (chapter === undefined) return createEmptyState();
  const surahs = { ...state.surahs };
  delete surahs[String(chapter)];
  return { ...state, surahs };
}

export function parseProgress(raw: string | null): ProgressState {
  if (!raw) return createEmptyState();
  try {
    const parsed = JSON.parse(raw) as Partial<ProgressState>;
    if (parsed && parsed.version === 1 && parsed.surahs && typeof parsed.surahs === "object") {
      return { version: 1, surahs: parsed.surahs };
    }
  } catch {
    /* fall through */
  }
  return createEmptyState();
}

/* ---------------- Storage adapter ---------------- */

export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

export function loadProgress(storage: StorageLike | null): ProgressState {
  if (!storage) return createEmptyState();
  try { return parseProgress(storage.getItem(STORAGE_KEY)); } catch { return createEmptyState(); }
}

export function saveProgress(storage: StorageLike | null, state: ProgressState): void {
  if (!storage) return;
  try { storage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch { /* quota or privacy mode */ }
}

export function clearProgress(storage: StorageLike | null): void {
  if (!storage) return;
  try { storage.removeItem(STORAGE_KEY); } catch { /* ignore */ }
}

export function browserStorage(): StorageLike | null {
  try { return typeof window !== "undefined" ? window.localStorage : null; } catch { return null; }
}

/* ---------------- Reactive store ---------------- */

type Listener = () => void;
let current: ProgressState | null = null;
const listeners = new Set<Listener>();

export const progressStore = {
  get(): ProgressState {
    if (!current) current = loadProgress(browserStorage());
    return current;
  },
  set(updater: (s: ProgressState) => ProgressState) {
    const next = updater(progressStore.get());
    if (next === current) return;
    current = next;
    saveProgress(browserStorage(), next);
    listeners.forEach((l) => l());
  },
  reset() {
    current = createEmptyState();
    clearProgress(browserStorage());
    listeners.forEach((l) => l());
  },
  subscribe(l: Listener) {
    listeners.add(l);
    return () => { listeners.delete(l); };
  },
};
