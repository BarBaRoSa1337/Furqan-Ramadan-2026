import { describe, expect, it } from "vitest";
import {
  buildMissingWordsPuzzle,
  buildShuffledWordBank,
  buildVerifiedUnderstandingCheckpoint,
  buildWordMeaningQuestions,
  getCanonicalWords,
  isCorrectNextWord,
  splitTafsirParagraphs,
  UNVERIFIED_TAFSIR_QUESTIONS,
} from "../learning-engine";
import { findActiveWordAtTime } from "../audio-manager";
import type { Ayah } from "@/types/learning";

const SAMPLE_AYAHS: Ayah[] = [
  {
    id: 1,
    verseNumber: 1,
    verseKey: "105:1",
    textUthmani: "w1 w2 w1",
    words: [
      { id: 101, position: 1, textUthmani: "أَلَمْ", charTypeName: "word", meaningEnglish: "Have not", audioUrl: "https://audio.qurancdn.com/wbw/105_001_001.mp3" },
      { id: 102, position: 2, textUthmani: "تَرَ", charTypeName: "word", meaningEnglish: "you seen", audioUrl: "https://audio.qurancdn.com/wbw/105_001_002.mp3" },
      { id: 103, position: 3, textUthmani: "أَلَمْ", charTypeName: "word", meaningEnglish: "Have not", audioUrl: "https://audio.qurancdn.com/wbw/105_001_003.mp3" },
      { id: 104, position: 4, textUthmani: "١", charTypeName: "end", meaningEnglish: null, audioUrl: null },
    ],
    translation: { resourceId: 85, resourceName: "M.A.S. Abdel Haleem", authorName: "Abdul Haleem", languageName: "english", text: "Translation one" },
    tafsir: { resourceId: 169, resourceName: "Ibn Kathir (Abridged)", authorName: "Hafiz Ibn Kathir", languageName: "english", text: "Para one.\n\nPara two.", isGrouped: true, groupedVerseRange: "105:1–105:5" },
    recitation: { recitationId: 6, reciterName: "Mahmoud Khalil Al-Husary", style: "Murattal", audioUrl: "https://mirrors.quranicaudio.com/everyayah/Husary_64kbps/105001.mp3" },
  },
  {
    id: 2,
    verseNumber: 2,
    verseKey: "105:2",
    textUthmani: "w4 w5",
    words: [
      { id: 201, position: 1, textUthmani: "كَيْدَهُمْ", charTypeName: "word", meaningEnglish: "their plan", audioUrl: null },
      { id: 202, position: 2, textUthmani: "تَضْلِيلٍۢ", charTypeName: "word", meaningEnglish: "astray", audioUrl: null },
    ],
    translation: { resourceId: 85, resourceName: "M.A.S. Abdel Haleem", authorName: "Abdul Haleem", languageName: "english", text: "Translation two" },
    tafsir: null,
    recitation: null,
  },
  {
    id: 3,
    verseNumber: 3,
    verseKey: "105:3",
    textUthmani: "w6",
    words: [
      { id: 301, position: 1, textUthmani: "طَيْرًا", charTypeName: "word", meaningEnglish: "birds", audioUrl: null },
    ],
    translation: { resourceId: 85, resourceName: "M.A.S. Abdel Haleem", authorName: "Abdul Haleem", languageName: "english", text: "Translation three" },
    tafsir: null,
    recitation: null,
  },
];

describe("learning engine", () => {
  it("excludes end-of-ayah markers using charTypeName and preserves canonical positions", () => {
    const words = getCanonicalWords(SAMPLE_AYAHS[0]);
    expect(words.map((w) => w.position)).toEqual([1, 2, 3]);
    expect(words.every((w) => w.charTypeName === "word")).toBe(true);
  });

  it("handles repeated Arabic words correctly during word ordering", () => {
    const words = getCanonicalWords(SAMPLE_AYAHS[0]);
    // Both id 101 (pos 1) and id 103 (pos 3) have textUthmani "أَلَمْ"
    expect(isCorrectNextWord(words, 0, words[2])).toBe(true);
    expect(isCorrectNextWord(words, 0, words[1])).toBe(false);
    expect(isCorrectNextWord(words, 1, words[1])).toBe(true);
  });

  it("builds unambiguous word meaning MCQs with distinct options", () => {
    const questions = buildWordMeaningQuestions(SAMPLE_AYAHS[0], SAMPLE_AYAHS, 42);
    expect(questions.length).toBeGreaterThan(0);
    for (const q of questions) {
      expect(q.options).toContain(q.correctMeaning);
      const uniqueOptions = new Set(q.options.map((o) => o.toLowerCase()));
      expect(uniqueOptions.size).toBe(q.options.length);
    }
  });

  it("builds shuffled word banks and missing-word puzzles from canonical tokens", () => {
    const words = getCanonicalWords(SAMPLE_AYAHS[0]);
    const shuffled = buildShuffledWordBank(words, 7);
    expect(shuffled).toHaveLength(words.length);

    const puzzle = buildMissingWordsPuzzle(SAMPLE_AYAHS[0], SAMPLE_AYAHS, 1, 7);
    expect(puzzle.hiddenPositions.length).toBeGreaterThanOrEqual(1);
    expect(puzzle.choiceBank.length).toBeGreaterThanOrEqual(puzzle.hiddenPositions.length);
  });

  it("builds verified translation checkpoints and keeps unverified tafsir questions disabled", () => {
    const q = buildVerifiedUnderstandingCheckpoint(SAMPLE_AYAHS[0], SAMPLE_AYAHS, 11);
    expect(q?.verified).toBe(true);
    expect(q?.options).toContain("Translation one");
    expect(UNVERIFIED_TAFSIR_QUESTIONS.every((item) => item.requiresHumanReview && !item.verified)).toBe(true);
    expect(splitTafsirParagraphs("Para one.\n\nPara two.")).toEqual(["Para one.", "Para two."]);
  });

  it("resolves active word position from validated millisecond timing segments", () => {
    const timestamps = [
      {
        verseKey: "105:1",
        timestampFromMs: 0,
        timestampToMs: 10400,
        durationMs: 10400,
        segments: [
          { wordPosition: 1, startMs: 0, endMs: 780 },
          { wordPosition: 2, startMs: 780, endMs: 1530 },
        ],
      },
    ];
    expect(findActiveWordAtTime(timestamps, 0.5)).toEqual({ verseKey: "105:1", wordPosition: 1 });
    expect(findActiveWordAtTime(timestamps, 1.1)).toEqual({ verseKey: "105:1", wordPosition: 2 });
    expect(findActiveWordAtTime(timestamps, 12)).toBeNull();
  });
});
