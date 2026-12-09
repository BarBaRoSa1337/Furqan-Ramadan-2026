import { describe, expect, it } from "vitest";
import {
  calculateProgress,
  clearProgress,
  completeFullSurahRecall,
  completeIntro,
  completeUnderstandingReview,
  computeRoadmapNodes,
  createEmptyState,
  getAyahProgress,
  getNextStep,
  isAyahMastered,
  loadProgress,
  parseProgress,
  recordMemorizationAttempt,
  resetProgress,
  saveProgress,
  setAyahDimension,
  setPreferredReciter,
  touchAyahDimension,
  verseKeyOf,
  type StorageLike,
} from "../progress-store";

function createMemoryStorage(): StorageLike {
  const store = new Map<string, string>();
  return {
    getItem: (k) => store.get(k) ?? null,
    setItem: (k, v) => {
      store.set(k, v);
    },
    removeItem: (k) => {
      store.delete(k);
    },
  };
}

describe("learning progress store (T02 progression & mastery)", () => {
  it("starts with intro available and all ayahs + mastery locked", () => {
    const state = createEmptyState();
    const nodes = computeRoadmapNodes(state, 105, 5);

    expect(nodes).toHaveLength(7);
    expect(nodes[0]).toMatchObject({ id: "intro", state: "available" });
    expect(nodes[1]).toMatchObject({ id: "ayah-1", verseKey: "105:1", state: "locked" });
    expect(nodes[6]).toMatchObject({ id: "mastery", state: "locked" });

    expect(getNextStep(state, 105, 5)).toEqual({
      mode: "start",
      label: "Begin the journey",
      href: "/surah/105/intro",
    });
  });

  it("unlocks Ayah 2 as soon as Ayah 1 Understanding completes, even while Memorization is pending", () => {
    let state = completeIntro(createEmptyState(), 105);
    let nodes = computeRoadmapNodes(state, 105, 5);
    expect(nodes[1].state).toBe("available");
    expect(nodes[2].state).toBe("locked");

    state = touchAyahDimension(state, 105, 1, "understanding");
    nodes = computeRoadmapNodes(state, 105, 5);
    expect(nodes[1].state).toBe("active");
    expect(nodes[2].state).toBe("locked");

    // Completing Understanding on Ayah 1 makes it partially_completed and unlocks Ayah 2
    state = setAyahDimension(state, 105, 1, "understanding", "completed");
    nodes = computeRoadmapNodes(state, 105, 5);
    expect(nodes[1].state).toBe("partially_completed");
    expect(nodes[2].state).toBe("available");
  });

  it("tracks independent vs assisted attempts and refuses mastery for assisted attempts", () => {
    let state = completeIntro(createEmptyState(), 105);
    state = setAyahDimension(state, 105, 1, "understanding", "completed");

    // Assisted recall (used 1 hint) must NOT qualify as independent mastery
    state = recordMemorizationAttempt(state, 105, 1, {
      assisted: true,
      hintsUsed: 1,
      passedRecall: true,
      selfChecked: true,
    });
    let ap = getAyahProgress(state, 105, 1);
    expect(ap.memorization).toBe("in_progress");
    expect(ap.memorizationAttempt.assistedAttempts).toBe(1);
    expect(ap.memorizationAttempt.hintCount).toBe(1);
    expect(ap.memorizationAttempt.independentCompleted).toBe(false);
    expect(isAyahMastered(ap)).toBe(false);

    // Independent recall (0 hints) earns mastery
    state = recordMemorizationAttempt(state, 105, 1, {
      assisted: false,
      hintsUsed: 0,
      passedRecall: true,
    });
    ap = getAyahProgress(state, 105, 1);
    expect(ap.memorization).toBe("completed");
    expect(ap.memorizationAttempt.independentAttempts).toBe(1);
    expect(ap.memorizationAttempt.independentCompleted).toBe(true);
    expect(isAyahMastered(ap)).toBe(true);

    // Later assisted practice must NEVER erase earned independent mastery
    state = recordMemorizationAttempt(state, 105, 1, {
      assisted: true,
      hintsUsed: 2,
      passedRecall: true,
    });
    ap = getAyahProgress(state, 105, 1);
    expect(ap.memorization).toBe("completed");
    expect(ap.memorizationAttempt.independentCompleted).toBe(true);
  });

  it("unlocks Combined Understanding Review after 5 understood and Full Recall after 5 independently memorized", () => {
    let state = completeIntro(createEmptyState(), 105);
    for (let v = 1; v <= 5; v++) {
      state = setAyahDimension(state, 105, v, "understanding", "completed");
    }

    let summary = calculateProgress(state, 105, 5);
    expect(summary.understandingReviewUnlocked).toBe(true);
    expect(summary.fullRecallUnlocked).toBe(false);

    state = completeUnderstandingReview(state, 105);
    expect(computeRoadmapNodes(state, 105, 5)[6].state).toBe("partially_completed");

    for (let v = 1; v <= 5; v++) {
      state = recordMemorizationAttempt(state, 105, v, {
        assisted: false,
        hintsUsed: 0,
        passedRecall: true,
      });
    }

    summary = calculateProgress(state, 105, 5);
    expect(summary.fullRecallUnlocked).toBe(true);

    state = completeFullSurahRecall(state, 105);
    expect(computeRoadmapNodes(state, 105, 5)[6].state).toBe("mastered");
    expect(calculateProgress(state, 105, 5).fraction).toBe(1);
  });

  it("migrates v1 progress, preserves reciter preference, and resets cleanly", () => {
    const storage = createMemoryStorage();
    let state = setPreferredReciter(completeIntro(createEmptyState(), 105), 7);
    state = setAyahDimension(state, 105, 1, "understanding", "completed");
    saveProgress(storage, state);

    const reloaded = loadProgress(storage);
    expect(reloaded.preferredReciterId).toBe(7);
    expect(reloaded.surahs["105"]?.ayahs[verseKeyOf(105, 1)]?.understanding).toBe("completed");

    // Legacy v1 JSON migrates cleanly
    const migrated = parseProgress(
      JSON.stringify({
        version: 1,
        surahs: {
          "105": {
            chapterNumber: 105,
            introCompleted: true,
            masteryCompleted: false,
            ayahs: {
              "105:1": {
                verseKey: "105:1",
                understanding: "completed",
                memorization: "completed",
                updatedAt: null,
              },
            },
          },
        },
      }),
    );
    expect(migrated.version).toBe(2);
    expect(migrated.surahs["105"]?.ayahs["105:1"]?.memorizationAttempt.independentCompleted).toBe(true);

    const cleared = resetProgress(reloaded, 105);
    expect(cleared.surahs["105"]).toBeUndefined();
    expect(cleared.preferredReciterId).toBe(7);

    clearProgress(storage);
    expect(loadProgress(storage)).toEqual(createEmptyState());
  });
});
