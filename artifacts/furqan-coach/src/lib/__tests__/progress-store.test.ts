import { describe, expect, it } from "vitest";
import {
  calculateProgress,
  clearProgress,
  completeIntro,
  completeMastery,
  computeRoadmapNodes,
  createEmptyState,
  getAyahProgress,
  getNextStep,
  isAyahComplete,
  loadProgress,
  parseProgress,
  resetProgress,
  saveProgress,
  setAyahDimension,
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

describe("learning progress store", () => {
  it("starts with intro available and all ayahs + mastery locked", () => {
    const state = createEmptyState();
    const nodes = computeRoadmapNodes(state, 105, 5);

    expect(nodes).toHaveLength(7); // intro + 5 ayahs + mastery
    expect(nodes[0]).toMatchObject({ id: "intro", state: "available" });
    expect(nodes[1]).toMatchObject({ id: "ayah-1", verseKey: "105:1", state: "locked" });
    expect(nodes[6]).toMatchObject({ id: "mastery", state: "locked" });

    expect(getNextStep(state, 105, 5)).toEqual({
      mode: "start",
      label: "Begin the journey",
      href: "/surah/105/intro",
    });
  });

  it("unlocks Ayah 1 after completing intro and tracks understanding & memorization separately", () => {
    let state = createEmptyState();
    state = completeIntro(state, 105, "2026-03-01T00:00:00.000Z");

    let nodes = computeRoadmapNodes(state, 105, 5);
    expect(nodes[0].state).toBe("completed");
    expect(nodes[1].state).toBe("available");
    expect(nodes[2].state).toBe("locked");

    state = touchAyahDimension(state, 105, 1, "understanding", "2026-03-01T00:01:00.000Z");
    expect(getAyahProgress(state, 105, 1).understanding).toBe("in_progress");
    expect(getAyahProgress(state, 105, 1).memorization).toBe("not_started");
    expect(isAyahComplete(getAyahProgress(state, 105, 1))).toBe(false);

    nodes = computeRoadmapNodes(state, 105, 5);
    expect(nodes[1].state).toBe("in_progress");
    expect(nodes[2].state).toBe("locked");

    // Completing only understanding does not unlock Ayah 2
    state = setAyahDimension(state, 105, 1, "understanding", "completed", "2026-03-01T00:02:00.000Z");
    nodes = computeRoadmapNodes(state, 105, 5);
    expect(nodes[1].state).toBe("in_progress");
    expect(nodes[2].state).toBe("locked");

    // touchAyahDimension never downgrades a completed dimension
    state = touchAyahDimension(state, 105, 1, "understanding");
    expect(getAyahProgress(state, 105, 1).understanding).toBe("completed");

    // Completing memorization completes Ayah 1 and unlocks Ayah 2
    state = setAyahDimension(state, 105, 1, "memorization", "completed", "2026-03-01T00:03:00.000Z");
    nodes = computeRoadmapNodes(state, 105, 5);
    expect(nodes[1].state).toBe("completed");
    expect(nodes[2].state).toBe("available");
    expect(getNextStep(state, 105, 5)).toEqual({
      mode: "resume",
      label: "Resume Ayah 2",
      href: "/surah/105/ayah/2",
    });
  });

  it("unlocks mastery after all 5 ayahs are complete and reaches 100% on mastery completion", () => {
    let state = completeIntro(createEmptyState(), 105);
    for (let v = 1; v <= 5; v++) {
      state = setAyahDimension(state, 105, v, "understanding", "completed");
      state = setAyahDimension(state, 105, v, "memorization", "completed");
    }

    const beforeMastery = calculateProgress(state, 105, 5);
    expect(beforeMastery.completedAyahs).toBe(5);
    expect(beforeMastery.completedUnits).toBe(11);
    expect(beforeMastery.totalUnits).toBe(12);
    expect(getNextStep(state, 105, 5)).toEqual({
      mode: "resume",
      label: "Enter mastery checkpoint",
      href: "/surah/105/mastery",
    });

    state = completeMastery(state, 105);
    const afterMastery = calculateProgress(state, 105, 5);
    expect(afterMastery.fraction).toBe(1);
    expect(getNextStep(state, 105, 5)).toEqual({
      mode: "review",
      label: "Review the surah",
      href: "/surah/105",
    });
  });

  it("persists to StorageLike, recovers safely from corrupt JSON, and resets cleanly", () => {
    const storage = createMemoryStorage();
    let state = completeIntro(createEmptyState(), 105);
    state = setAyahDimension(state, 105, 1, "understanding", "completed");
    saveProgress(storage, state);

    const reloaded = loadProgress(storage);
    expect(reloaded.surahs["105"]?.introCompleted).toBe(true);
    expect(reloaded.surahs["105"]?.ayahs[verseKeyOf(105, 1)]?.understanding).toBe("completed");

    expect(parseProgress("{bad json")).toEqual(createEmptyState());
    expect(parseProgress(null)).toEqual(createEmptyState());

    const cleared = resetProgress(reloaded, 105);
    expect(cleared.surahs["105"]).toBeUndefined();

    clearProgress(storage);
    expect(loadProgress(storage)).toEqual(createEmptyState());
  });
});
