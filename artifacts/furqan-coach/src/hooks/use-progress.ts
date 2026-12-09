import { useMemo, useSyncExternalStore } from "react";
import { calculateProgress, computeRoadmapNodes, getNextStep, getSurahProgress, progressStore } from "@/lib/progress-store";

export function useProgressState() {
  return useSyncExternalStore(progressStore.subscribe, progressStore.get, progressStore.get);
}

export function useSurahProgress(chapter: number, versesCount: number) {
  const state = useProgressState();
  return useMemo(() => ({
    state,
    surah: getSurahProgress(state, chapter),
    nodes: computeRoadmapNodes(state, chapter, versesCount),
    progress: calculateProgress(state, chapter, versesCount),
    next: getNextStep(state, chapter, versesCount),
  }), [state, chapter, versesCount]);
}
