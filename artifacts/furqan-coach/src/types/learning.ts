export type {
  Surah,
  ChapterInfo,
  Ayah,
  QuranWord,
  Translation,
  Tafsir,
  Recitation,
  ChapterAudio,
  VerseTiming,
  WordTimingSegment,
  ReciterOption,
  SurahLearningBundle,
  ContentSourcesResponse,
} from "@workspace/api-client-react";

export type CompletionState = "not_started" | "in_progress" | "completed";
export type NodeState =
  | "locked"
  | "available"
  | "active"
  | "partially_completed"
  | "mastered";

export type ProgressDimension = "understanding" | "memorization";
export type TrackKind = "understanding" | "memorization";

export type UnderstandingStepId =
  | "listen_read"
  | "translation"
  | "word_meanings"
  | "tafsir"
  | "word_practice"
  | "checkpoint";

export type MemorizationStepId =
  | "listen_repeat"
  | "word_ordering"
  | "missing_words"
  | "independent_recall"
  | "recite_self_check";

export type LearningActivityKind =
  | "listen"
  | "read"
  | "understand"
  | "memorize"
  | "intro"
  | "review";

export interface LearningActivity {
  id: string;
  kind: LearningActivityKind;
  title: string;
  description?: string;
  dimension?: ProgressDimension;
}

export interface MemorizationAttemptRecord {
  independentAttempts: number;
  assistedAttempts: number;
  hintCount: number;
  independentCompleted: boolean;
  selfChecked: boolean;
  lastAttemptAt: string | null;
}

export interface AyahProgress {
  /** Stable key, e.g. "105:1" */
  verseKey: string;
  understanding: CompletionState;
  memorization: CompletionState;
  memorizationAttempt: MemorizationAttemptRecord;
  updatedAt: string | null;
}

export interface SurahProgress {
  chapterNumber: number;
  introCompleted: boolean;
  understandingReviewCompleted: boolean;
  fullRecallCompleted: boolean;
  masteryCompleted: boolean;
  ayahs: Record<string, AyahProgress>;
  currentAyah: number | null;
  currentTrack: TrackKind | null;
  currentActivity: string | null;
  lastRoute: string | null;
  updatedAt: string | null;
}

export interface ProgressState {
  version: 2;
  preferredReciterId: number | null;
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
  independentMemorized: boolean;
  href: string;
}

export interface SessionProgress {
  /** 0..1 completion across every unit in the surah */
  fraction: number;
  completedUnits: number;
  totalUnits: number;
  completedAyahs: number;
  understoodAyahs: number;
  memorizedAyahs: number;
  totalAyahs: number;
  understandingFraction: number;
  memorizationFraction: number;
  understandingReviewUnlocked: boolean;
  fullRecallUnlocked: boolean;
}

export interface NextStep {
  mode: "start" | "resume" | "review";
  label: string;
  href: string;
}
