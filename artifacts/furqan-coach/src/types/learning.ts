export type {
  Surah,
  Ayah,
  QuranWord,
  Translation,
  Tafsir,
  Recitation,
  SurahLearningBundle,
  ContentSourcesResponse,
} from "@workspace/api-client-react";

export type CompletionState = "not_started" | "in_progress" | "completed";
export type NodeState = "locked" | "available" | "in_progress" | "completed";
export type ProgressDimension = "understanding" | "memorization";

/** A pluggable unit of work inside a learning screen (T02 activities extend this). */
export type LearningActivityKind = "listen" | "read" | "understand" | "memorize" | "intro" | "review";

export interface LearningActivity {
  id: string;
  kind: LearningActivityKind;
  title: string;
  description?: string;
  /** Which progress dimension, if any, this activity contributes to. */
  dimension?: ProgressDimension;
}

export interface AyahProgress {
  /** Stable key, e.g. "105:1" */
  verseKey: string;
  understanding: CompletionState;
  memorization: CompletionState;
  updatedAt: string | null;
}

export interface SurahProgress {
  chapterNumber: number;
  introCompleted: boolean;
  masteryCompleted: boolean;
  ayahs: Record<string, AyahProgress>;
  lastRoute: string | null;
  updatedAt: string | null;
}

export interface ProgressState {
  version: 1;
  surahs: Record<string, SurahProgress>;
}

export type RoadmapNodeKind = "intro" | "ayah" | "mastery";

export interface RoadmapNode {
  id: string;
  kind: RoadmapNodeKind;
  verseNumber: number | null;
  verseKey: string | null;
  state: NodeState;
  understanding: CompletionState | null;
  memorization: CompletionState | null;
  href: string;
}

export interface SessionProgress {
  /** 0..1 completion across every unit in the surah */
  fraction: number;
  completedUnits: number;
  totalUnits: number;
  completedAyahs: number;
  totalAyahs: number;
}

export interface NextStep {
  mode: "start" | "resume" | "review";
  label: string;
  href: string;
}
