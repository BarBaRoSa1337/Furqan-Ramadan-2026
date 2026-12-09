import type {
  AyahProgress,
  CompletionState,
  MemorizationAttemptRecord,
  NextStep,
  NodeState,
  ProgressDimension,
  ProgressState,
  RoadmapNode,
  SessionProgress,
  SurahProgress,
  TrackKind,
} from "@/types/learning";

export const STORAGE_KEY = "furqan-coach:progress:v1";

/* ---------------- Pure logic (Node-testable) ---------------- */

export const verseKeyOf = (chapter: number, verse: number) => `${chapter}:${verse}`;

export function createEmptyAttempt(): MemorizationAttemptRecord {
  return {
    independentAttempts: 0,
    assistedAttempts: 0,
    hintCount: 0,
    independentCompleted: false,
    selfChecked: false,
    lastAttemptAt: null,
  };
}

export function createEmptyState(): ProgressState {
  return { version: 2, preferredReciterId: null, surahs: {} };
}

export function createEmptySurahProgress(chapterNumber: number): SurahProgress {
  return {
    chapterNumber,
    introCompleted: false,
    understandingReviewCompleted: false,
    fullRecallCompleted: false,
    masteryCompleted: false,
    ayahs: {},
    currentAyah: null,
    currentTrack: null,
    currentActivity: null,
    lastRoute: null,
    updatedAt: null,
  };
}

export function emptyAyah(verseKey: string): AyahProgress {
  return {
    verseKey,
    understanding: "not_started",
    memorization: "not_started",
    memorizationAttempt: createEmptyAttempt(),
    updatedAt: null,
  };
}

export function getSurahProgress(state: ProgressState, chapter: number): SurahProgress {
  return state.surahs[String(chapter)] ?? createEmptySurahProgress(chapter);
}

export function getAyahProgress(state: ProgressState, chapter: number, verse: number): AyahProgress {
  const key = verseKeyOf(chapter, verse);
  const existing = getSurahProgress(state, chapter).ayahs[key];
  if (!existing) return emptyAyah(key);
  return {
    ...existing,
    memorizationAttempt: existing.memorizationAttempt ?? createEmptyAttempt(),
  };
}

function withSurah(
  state: ProgressState,
  chapter: number,
  fn: (s: SurahProgress) => SurahProgress,
  now: string,
): ProgressState {
  const next = fn(getSurahProgress(state, chapter));
  return {
    ...state,
    surahs: { ...state.surahs, [String(chapter)]: { ...next, updatedAt: now } },
  };
}

export function setPreferredReciter(
  state: ProgressState,
  reciterId: number | null,
): ProgressState {
  return { ...state, preferredReciterId: reciterId };
}

export function completeIntro(
  state: ProgressState,
  chapter: number,
  now = new Date().toISOString(),
): ProgressState {
  return withSurah(state, chapter, (s) => ({ ...s, introCompleted: true }), now);
}

export function completeUnderstandingReview(
  state: ProgressState,
  chapter: number,
  now = new Date().toISOString(),
): ProgressState {
  return withSurah(
    state,
    chapter,
    (s) => ({
      ...s,
      understandingReviewCompleted: true,
      masteryCompleted: s.fullRecallCompleted,
    }),
    now,
  );
}

export function completeFullSurahRecall(
  state: ProgressState,
  chapter: number,
  now = new Date().toISOString(),
): ProgressState {
  return withSurah(
    state,
    chapter,
    (s) => ({
      ...s,
      fullRecallCompleted: true,
      masteryCompleted: s.understandingReviewCompleted,
    }),
    now,
  );
}

export function completeMastery(
  state: ProgressState,
  chapter: number,
  now = new Date().toISOString(),
): ProgressState {
  return withSurah(state, chapter, (s) => ({ ...s, masteryCompleted: true }), now);
}

export function setActiveSession(
  state: ProgressState,
  chapter: number,
  session: {
    ayah?: number | null;
    track?: TrackKind | null;
    activity?: string | null;
    route?: string | null;
  },
  now = new Date().toISOString(),
): ProgressState {
  return withSurah(
    state,
    chapter,
    (s) => ({
      ...s,
      currentAyah: session.ayah !== undefined ? session.ayah : s.currentAyah,
      currentTrack: session.track !== undefined ? session.track : s.currentTrack,
      currentActivity:
        session.activity !== undefined ? session.activity : s.currentActivity,
      lastRoute: session.route !== undefined ? session.route : s.lastRoute,
    }),
    now,
  );
}

export function setLastRoute(
  state: ProgressState,
  chapter: number,
  route: string,
  now = new Date().toISOString(),
): ProgressState {
  return setActiveSession(state, chapter, { route }, now);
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
  return withSurah(
    state,
    chapter,
    (s) => {
      const current = s.ayahs[key] ?? emptyAyah(key);
      return {
        ...s,
        ayahs: {
          ...s.ayahs,
          [key]: {
            ...current,
            memorizationAttempt: current.memorizationAttempt ?? createEmptyAttempt(),
            [dimension]: value,
            updatedAt: now,
          },
        },
      };
    },
    now,
  );
}

/** Moves a dimension from not_started to in_progress; never downgrades earned mastery. */
export function touchAyahDimension(
  state: ProgressState,
  chapter: number,
  verse: number,
  dimension: ProgressDimension,
  now?: string,
): ProgressState {
  const current = getAyahProgress(state, chapter, verse)[dimension];
  if (current !== "not_started") return state;
  return setAyahDimension(state, chapter, verse, dimension, "in_progress", now);
}

/**
 * Records a Memorization recall attempt.
 * Assisted attempts (hintsUsed > 0 or assisted === true) NEVER qualify as independent mastery,
 * and exiting or retrying NEVER erases previously earned independent mastery.
 */
export function recordMemorizationAttempt(
  state: ProgressState,
  chapter: number,
  verse: number,
  params: {
    assisted: boolean;
    hintsUsed: number;
    passedRecall: boolean;
    selfChecked?: boolean;
  },
  now = new Date().toISOString(),
): ProgressState {
  const key = verseKeyOf(chapter, verse);
  return withSurah(
    state,
    chapter,
    (s) => {
      const current = s.ayahs[key] ?? emptyAyah(key);
      const prevAttempt = current.memorizationAttempt ?? createEmptyAttempt();
      const isAssisted = params.assisted || params.hintsUsed > 0;
      const earnedIndependentNow = params.passedRecall && !isAssisted;
      const independentCompleted =
        prevAttempt.independentCompleted || earnedIndependentNow;
      const selfChecked = prevAttempt.selfChecked || Boolean(params.selfChecked);

      const nextMemorization: CompletionState = independentCompleted
        ? "completed"
        : "in_progress";

      return {
        ...s,
        ayahs: {
          ...s.ayahs,
          [key]: {
            ...current,
            memorization: nextMemorization,
            memorizationAttempt: {
              independentAttempts:
                prevAttempt.independentAttempts + (isAssisted ? 0 : 1),
              assistedAttempts:
                prevAttempt.assistedAttempts + (isAssisted ? 1 : 0),
              hintCount: prevAttempt.hintCount + Math.max(0, params.hintsUsed),
              independentCompleted,
              selfChecked,
              lastAttemptAt: now,
            },
            updatedAt: now,
          },
        },
      };
    },
    now,
  );
}

export function isAyahMastered(a: AyahProgress): boolean {
  return (
    a.understanding === "completed" &&
    a.memorization === "completed" &&
    (a.memorizationAttempt?.independentCompleted ?? false)
  );
}

export function isAyahComplete(a: AyahProgress): boolean {
  return isAyahMastered(a);
}

/**
 * Computes roadmap nodes with T02 progression rules:
 * - Intro unlocks Ayah 1.
 * - Completing Understanding on Ayah N unlocks Ayah N+1 (Memorization may remain pending).
 * - Node states: locked, available, active, partially_completed, mastered.
 * - Mastery checkpoint unlocks once all ayahs have Understanding completed.
 */
export function computeRoadmapNodes(
  state: ProgressState,
  chapter: number,
  versesCount: number,
): RoadmapNode[] {
  const s = getSurahProgress(state, chapter);
  const nodes: RoadmapNode[] = [];
  const base = `/surah/${chapter}`;

  nodes.push({
    id: "intro",
    kind: "intro",
    verseNumber: null,
    verseKey: null,
    state: s.introCompleted ? "mastered" : "available",
    understanding: null,
    memorization: null,
    independentMemorized: false,
    href: `${base}/intro`,
  });

  let prevUnderstood = s.introCompleted;
  let allUnderstood = true;
  let allMastered = true;

  for (let v = 1; v <= versesCount; v++) {
    const key = verseKeyOf(chapter, v);
    const a = getAyahProgress(state, chapter, v);
    const uDone = a.understanding === "completed";
    const mDone = a.memorization === "completed" && a.memorizationAttempt.independentCompleted;
    const mastered = uDone && mDone;
    const started =
      a.understanding !== "not_started" || a.memorization !== "not_started";
    const isCurrentActive = s.currentAyah === v && !mastered;

    let st: NodeState;
    if (!prevUnderstood) {
      st = "locked";
    } else if (mastered) {
      st = "mastered";
    } else if (uDone || mDone) {
      st = "partially_completed";
    } else if (started || isCurrentActive) {
      st = "active";
    } else {
      st = "available";
    }

    nodes.push({
      id: `ayah-${v}`,
      kind: "ayah",
      verseNumber: v,
      verseKey: key,
      state: st,
      understanding: a.understanding,
      memorization: a.memorization,
      independentMemorized: a.memorizationAttempt.independentCompleted,
      href: `${base}/ayah/${v}`,
    });

    prevUnderstood = prevUnderstood && uDone;
    if (!uDone) allUnderstood = false;
    if (!mastered) allMastered = false;
  }

  const masteryUnlocked = s.introCompleted && allUnderstood;
  const bothReviewsDone = s.understandingReviewCompleted && s.fullRecallCompleted;
  const someReviewDone = s.understandingReviewCompleted || s.fullRecallCompleted;

  let masteryState: NodeState;
  if (!masteryUnlocked) {
    masteryState = "locked";
  } else if (s.masteryCompleted || (allMastered && bothReviewsDone)) {
    masteryState = "mastered";
  } else if (someReviewDone) {
    masteryState = "partially_completed";
  } else {
    masteryState = "available";
  }

  nodes.push({
    id: "mastery",
    kind: "mastery",
    verseNumber: null,
    verseKey: null,
    state: masteryState,
    understanding: s.understandingReviewCompleted ? "completed" : masteryUnlocked ? "not_started" : null,
    memorization: s.fullRecallCompleted ? "completed" : allMastered ? "not_started" : null,
    independentMemorized: s.fullRecallCompleted,
    href: `${base}/mastery`,
  });

  return nodes;
}

export function calculateProgress(
  state: ProgressState,
  chapter: number,
  versesCount: number,
): SessionProgress {
  const s = getSurahProgress(state, chapter);
  let units = s.introCompleted ? 1 : 0;
  let completedAyahs = 0;
  let understoodAyahs = 0;
  let memorizedAyahs = 0;

  for (let v = 1; v <= versesCount; v++) {
    const a = getAyahProgress(state, chapter, v);
    if (a.understanding === "completed") {
      units++;
      understoodAyahs++;
    }
    if (a.memorization === "completed" && a.memorizationAttempt.independentCompleted) {
      units++;
      memorizedAyahs++;
    }
    if (isAyahMastered(a)) {
      completedAyahs++;
    }
  }

  if (s.understandingReviewCompleted) units++;
  if (s.fullRecallCompleted) units++;

  const totalUnits = 3 + versesCount * 2;
  return {
    fraction: totalUnits ? units / totalUnits : 0,
    completedUnits: units,
    totalUnits,
    completedAyahs,
    understoodAyahs,
    memorizedAyahs,
    totalAyahs: versesCount,
    understandingFraction: versesCount ? understoodAyahs / versesCount : 0,
    memorizationFraction: versesCount ? memorizedAyahs / versesCount : 0,
    understandingReviewUnlocked: s.introCompleted && understoodAyahs >= versesCount,
    fullRecallUnlocked: s.introCompleted && memorizedAyahs >= versesCount,
  };
}

export function getNextStep(
  state: ProgressState,
  chapter: number,
  versesCount: number,
): NextStep {
  const nodes = computeRoadmapNodes(state, chapter, versesCount);
  const s = getSurahProgress(state, chapter);
  const untouched = !s.introCompleted && Object.keys(s.ayahs).length === 0;
  if (untouched) {
    return {
      mode: "start",
      label: "Begin the journey",
      href: `/surah/${chapter}/intro`,
    };
  }

  const next =
    nodes.find((n) => n.state === "active") ??
    nodes.find((n) => n.state === "available") ??
    nodes.find((n) => n.state === "partially_completed");

  if (!next) {
    return {
      mode: "review",
      label: "Review the surah",
      href: `/surah/${chapter}`,
    };
  }

  const label =
    next.kind === "intro"
      ? "Resume introduction"
      : next.kind === "mastery"
        ? "Enter mastery checkpoint"
        : next.state === "partially_completed"
          ? `Memorize Ayah ${next.verseNumber}`
          : `Resume Ayah ${next.verseNumber}`;

  return { mode: "resume", label, href: next.href };
}

export function resetProgress(state: ProgressState, chapter?: number): ProgressState {
  if (chapter === undefined) {
    return {
      ...createEmptyState(),
      preferredReciterId: state.preferredReciterId,
    };
  }
  const surahs = { ...state.surahs };
  delete surahs[String(chapter)];
  return { ...state, surahs };
}

export function parseProgress(raw: string | null): ProgressState {
  if (!raw) return createEmptyState();
  try {
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    if (
      parsed &&
      (parsed.version === 2 || parsed.version === 1) &&
      parsed.surahs &&
      typeof parsed.surahs === "object"
    ) {
      const migratedSurahs: Record<string, SurahProgress> = {};
      for (const [k, rawSurah] of Object.entries(
        parsed.surahs as Record<string, Partial<SurahProgress>>,
      )) {
        const chapterNumber = Number(rawSurah.chapterNumber ?? k);
        const migratedAyahs: Record<string, AyahProgress> = {};
        for (const [ak, rawAyah] of Object.entries(rawSurah.ayahs ?? {})) {
          const prevAttempt = rawAyah.memorizationAttempt;
          const legacyMemCompleted =
            parsed.version === 1 && rawAyah.memorization === "completed";
          migratedAyahs[ak] = {
            verseKey: rawAyah.verseKey ?? ak,
            understanding: rawAyah.understanding ?? "not_started",
            memorization: rawAyah.memorization ?? "not_started",
            memorizationAttempt: prevAttempt
              ? {
                  ...createEmptyAttempt(),
                  ...prevAttempt,
                }
              : {
                  ...createEmptyAttempt(),
                  independentCompleted: legacyMemCompleted,
                },
            updatedAt: rawAyah.updatedAt ?? null,
          };
        }
        migratedSurahs[k] = {
          chapterNumber,
          introCompleted: Boolean(rawSurah.introCompleted),
          understandingReviewCompleted: Boolean(
            rawSurah.understandingReviewCompleted ?? rawSurah.masteryCompleted,
          ),
          fullRecallCompleted: Boolean(
            rawSurah.fullRecallCompleted ?? rawSurah.masteryCompleted,
          ),
          masteryCompleted: Boolean(rawSurah.masteryCompleted),
          ayahs: migratedAyahs,
          currentAyah: rawSurah.currentAyah ?? null,
          currentTrack: rawSurah.currentTrack ?? null,
          currentActivity: rawSurah.currentActivity ?? null,
          lastRoute: rawSurah.lastRoute ?? null,
          updatedAt: rawSurah.updatedAt ?? null,
        };
      }
      return {
        version: 2,
        preferredReciterId:
          typeof parsed.preferredReciterId === "number"
            ? parsed.preferredReciterId
            : null,
        surahs: migratedSurahs,
      };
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
  try {
    return parseProgress(storage.getItem(STORAGE_KEY));
  } catch {
    return createEmptyState();
  }
}

export function saveProgress(storage: StorageLike | null, state: ProgressState): void {
  if (!storage) return;
  try {
    storage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    /* quota or privacy mode */
  }
}

export function clearProgress(storage: StorageLike | null): void {
  if (!storage) return;
  try {
    storage.removeItem(STORAGE_KEY);
  } catch {
    /* ignore */
  }
}

export function browserStorage(): StorageLike | null {
  try {
    return typeof window !== "undefined" ? window.localStorage : null;
  } catch {
    return null;
  }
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
    const pref = progressStore.get().preferredReciterId;
    current = { ...createEmptyState(), preferredReciterId: pref };
    clearProgress(browserStorage());
    saveProgress(browserStorage(), current);
    listeners.forEach((l) => l());
  },
  subscribe(l: Listener) {
    listeners.add(l);
    return () => {
      listeners.delete(l);
    };
  },
};
