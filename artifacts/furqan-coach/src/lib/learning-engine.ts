import type { Ayah, QuranWord } from "@/types/learning";

/**
 * Deterministic-capable Fisher-Yates shuffle.
 * If seed is provided, produces reproducible shuffles for unit tests.
 */
export function shuffleItems<T>(items: readonly T[], seed?: number): T[] {
  const arr = items.slice();
  let s = seed ?? Math.floor(Math.random() * 1_000_000);
  const nextRand = () => {
    s = (s * 1664525 + 1013904223) % 4294967296;
    return s / 4294967296;
  };
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(nextRand() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

/**
 * Extracts canonical Quranic word tokens in ascending position order,
 * strictly excluding end-of-ayah markers (`charTypeName !== "word"`).
 * Never splits canonical Arabic text on spaces.
 */
export function getCanonicalWords(ayah: Ayah): QuranWord[] {
  return ayah.words
    .filter((w) => w.charTypeName === "word" && w.textUthmani.trim().length > 0)
    .slice()
    .sort((a, b) => a.position - b.position);
}

/**
 * Splits sanitized tafsir text into readable paragraphs without inventing content.
 */
export function splitTafsirParagraphs(text: string | null | undefined): string[] {
  if (!text) return [];
  return text
    .split(/\n{2,}/)
    .map((p) => p.trim())
    .filter((p) => p.length > 0);
}

export interface WordMeaningQuestion {
  id: string;
  verseKey: string;
  wordPosition: number;
  arabicWord: string;
  audioUrl: string | null;
  correctMeaning: string;
  options: string[];
}

function normalizeMeaningKey(meaning: string): string {
  return meaning.trim().toLowerCase().replace(/[().,;:?!]/g, "").replace(/\s+/g, " ");
}

/**
 * Builds unambiguous Arabic-to-English word-meaning MCQ questions
 * strictly from verified Quran Foundation word meanings.
 * Avoids identical or ambiguous answer choices and shuffles options once per attempt.
 */
export function buildWordMeaningQuestions(
  ayah: Ayah,
  allAyahs: Ayah[],
  seed?: number,
): WordMeaningQuestion[] {
  const ayahWords = getCanonicalWords(ayah).filter(
    (w) => Boolean(w.meaningEnglish && w.meaningEnglish.trim().length > 0),
  );
  if (ayahWords.length === 0) return [];

  // Deduplicate distractor pool by normalized meaning text across the surah
  const distractorPool: string[] = [];
  const seenDistractorKeys = new Set<string>();
  for (const a of allAyahs) {
    for (const w of getCanonicalWords(a)) {
      const m = w.meaningEnglish?.trim();
      if (!m) continue;
      const key = normalizeMeaningKey(m);
      if (!seenDistractorKeys.has(key)) {
        seenDistractorKeys.add(key);
        distractorPool.push(m);
      }
    }
  }

  // Pick up to 3 distinct words from this ayah (keep sessions focused and calm)
  const seenQuestionWords = new Set<string>();
  const uniqueAyahWords = ayahWords.filter((w) => {
    const k = normalizeMeaningKey(w.meaningEnglish ?? "");
    if (seenQuestionWords.has(k)) return false;
    seenQuestionWords.add(k);
    return true;
  });

  const selectedWords = shuffleItems(uniqueAyahWords, seed).slice(
    0,
    Math.min(3, uniqueAyahWords.length),
  );

  return selectedWords.map((word, idx) => {
    const correct = word.meaningEnglish!.trim();
    const correctKey = normalizeMeaningKey(correct);
    const candidates = distractorPool.filter(
      (m) => normalizeMeaningKey(m) !== correctKey,
    );
    const distractors = shuffleItems(
      candidates,
      seed !== undefined ? seed + idx * 31 + 7 : undefined,
    ).slice(0, Math.min(3, candidates.length));

    const options = shuffleItems(
      [correct, ...distractors],
      seed !== undefined ? seed + idx * 97 + 13 : undefined,
    );

    return {
      id: `${ayah.verseKey}-w-${word.position}`,
      verseKey: ayah.verseKey,
      wordPosition: word.position,
      arabicWord: word.textUthmani,
      audioUrl: word.audioUrl,
      correctMeaning: correct,
      options,
    };
  });
}

/**
 * Checks if a candidate word token is valid for the next canonical slot.
 * Handles repeated Arabic words cleanly by accepting either the exact canonical
 * word position OR an unused token with identical canonical Uthmani text.
 */
export function isCorrectNextWord(
  canonicalWords: QuranWord[],
  placedCount: number,
  candidateWord: QuranWord,
): boolean {
  const expected = canonicalWords[placedCount];
  if (!expected) return false;
  return (
    candidateWord.position === expected.position ||
    candidateWord.textUthmani === expected.textUthmani
  );
}

/**
 * Shuffles canonical word tokens for ordering/recall exercises, ensuring
 * the initial bank isn't already in exact canonical order when >= 2 words exist.
 */
export function buildShuffledWordBank(
  canonicalWords: QuranWord[],
  seed?: number,
): QuranWord[] {
  if (canonicalWords.length <= 1) return canonicalWords.slice();
  let shuffled = shuffleItems(canonicalWords, seed);
  const sameOrder = shuffled.every(
    (w, i) => w.position === canonicalWords[i].position,
  );
  if (sameOrder) {
    shuffled = [...shuffled.slice(1), shuffled[0]];
  }
  return shuffled;
}

export interface MissingWordsPuzzle {
  canonicalWords: QuranWord[];
  hiddenPositions: number[];
  choiceBank: QuranWord[];
}

/**
 * Builds a progressive missing-words puzzle driven by canonical word positions.
 * Round 1 hides ~35% (min 1, max 2); Round 2 hides ~55% (min 2).
 */
export function buildMissingWordsPuzzle(
  ayah: Ayah,
  allAyahs: Ayah[],
  round: 1 | 2,
  seed?: number,
): MissingWordsPuzzle {
  const canonicalWords = getCanonicalWords(ayah);
  if (canonicalWords.length === 0) {
    return { canonicalWords: [], hiddenPositions: [], choiceBank: [] };
  }

  const targetHidden =
    round === 1
      ? Math.max(1, Math.min(2, Math.floor(canonicalWords.length * 0.35) || 1))
      : Math.max(
          Math.min(2, canonicalWords.length),
          Math.min(
            canonicalWords.length - 1,
            Math.ceil(canonicalWords.length * 0.55),
          ),
        );

  const picked = shuffleItems(canonicalWords, seed)
    .slice(0, targetHidden)
    .sort((a, b) => a.position - b.position);
  const hiddenPositions = picked.map((w) => w.position);

  // Add 2 unambiguous distractors from other ayahs in the same surah
  const usedArabic = new Set(picked.map((w) => w.textUthmani));
  const otherWords: QuranWord[] = [];
  for (const a of allAyahs) {
    if (a.verseKey === ayah.verseKey) continue;
    for (const w of getCanonicalWords(a)) {
      if (!usedArabic.has(w.textUthmani)) {
        usedArabic.add(w.textUthmani);
        otherWords.push(w);
      }
    }
  }

  const distractors = shuffleItems(
    otherWords,
    seed !== undefined ? seed + 17 : undefined,
  ).slice(0, 2);

  const choiceBank = shuffleItems(
    [...picked, ...distractors],
    seed !== undefined ? seed + 41 : undefined,
  );

  return { canonicalWords, hiddenPositions, choiceBank };
}

export interface ComprehensionQuestion {
  id: string;
  verseKey: string;
  prompt: string;
  correctAnswer: string;
  options: string[];
  sourceLabel: string;
  /** True when derived directly from verified API translation/word data; false for unverified authored tafsir Qs */
  verified: boolean;
  requiresHumanReview: boolean;
}

/**
 * Manually authored tafsir-based comprehension questions are intentionally
 * separated from components and disabled until human scholarly review approves them.
 */
export const UNVERIFIED_TAFSIR_QUESTIONS: ComprehensionQuestion[] = [
  {
    id: "tafsir-review-105-1",
    verseKey: "105:1",
    prompt: "According to Ibn Kathir, who led the army of the elephant against the Ka'bah?",
    correctAnswer: "Abrahah, the Abyssinian governor of Yemen",
    options: [
      "Abrahah, the Abyssinian governor of Yemen",
      "The leaders of Quraysh in Makkah",
      "A Persian expedition from the north",
    ],
    sourceLabel: "Ibn Kathir (Abridged) — pending human review",
    verified: false,
    requiresHumanReview: true,
  },
];

/**
 * Builds a source-grounded Understanding Checkpoint question directly from the
 * verified Quran Foundation English translation (matching the ayah to its verified translation
 * among translations of other ayahs in the same Surah). Never invents religious claims.
 */
export function buildVerifiedUnderstandingCheckpoint(
  ayah: Ayah,
  allAyahs: Ayah[],
  seed?: number,
): ComprehensionQuestion | null {
  const verifiedTranslation = ayah.translation?.text?.trim();
  if (!verifiedTranslation) return null;

  const otherTranslations = allAyahs
    .filter((a) => a.verseKey !== ayah.verseKey && a.translation?.text?.trim())
    .map((a) => a.translation!.text.trim())
    .filter((t) => t !== verifiedTranslation);

  if (otherTranslations.length < 2) return null;

  const distractors = shuffleItems(otherTranslations, seed).slice(0, 2);
  const options = shuffleItems(
    [verifiedTranslation, ...distractors],
    seed !== undefined ? seed + 23 : undefined,
  );

  return {
    id: `checkpoint-translation-${ayah.verseKey}`,
    verseKey: ayah.verseKey,
    prompt: `Which verified translation matches Ayah ${ayah.verseNumber} (${ayah.verseKey})?`,
    correctAnswer: verifiedTranslation,
    options,
    sourceLabel: ayah.translation?.resourceName ?? "Verified Translation",
    verified: true,
    requiresHumanReview: false,
  };
}
