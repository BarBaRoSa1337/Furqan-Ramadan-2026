import { sanitizeProviderHtml } from "./sanitizer";

export interface RawTranslationResource {
  id: number;
  name?: string;
  author_name?: string | null;
  language_name?: string;
  slug?: string;
}

export interface RawTafsirResource {
  id: number;
  name?: string;
  author_name?: string | null;
  language_name?: string;
  slug?: string;
}

export interface RawRecitationResource {
  id: number;
  reciter_name?: string;
  style?: string | null;
  translated_name?: { name?: string; language_name?: string };
}

export interface RawChapterReciterResource {
  id: number;
  reciter_id?: number;
  name?: string;
  style?: { name?: string | null } | null;
  qirat?: { name?: string | null } | null;
  translated_name?: { name?: string; language_name?: string };
}

export interface RawChapter {
  id: number;
  name_simple: string;
  name_arabic: string;
  translated_name?: { name?: string };
  revelation_place?: string;
  verses_count: number;
  bismillah_pre?: boolean;
}

export interface RawChapterInfo {
  source?: string | null;
  short_text?: string | null;
  text?: string | null;
}

export interface RawWord {
  id: number;
  position: number;
  text_uthmani?: string;
  text?: string;
  char_type_name?: string;
  audio_url?: string | null;
  translation?: { text?: string | null } | null;
}

export interface RawVerseTranslation {
  resource_id?: number;
  text?: string;
}

export interface RawVerseAudio {
  url?: string | null;
}

export interface RawVerse {
  id: number;
  verse_number: number;
  verse_key: string;
  text_uthmani?: string;
  words?: RawWord[];
  translations?: RawVerseTranslation[];
  audio?: RawVerseAudio | null;
}

export interface RawTafsirEntry {
  resource_id?: number;
  verse_key?: string;
  text?: string;
}

export interface RawChapterAudioTimestamp {
  verse_key?: string;
  timestamp_from?: number;
  timestamp_to?: number;
  duration?: number;
  segments?: Array<Array<number>>;
}

export interface RawChapterAudioFile {
  id?: number;
  audio_url?: string | null;
  format?: string | null;
  timestamps?: RawChapterAudioTimestamp[];
}

export interface NormalizedSourceDescriptor {
  id: number;
  name: string;
  authorOrReciter: string | null;
  style: string | null;
  language: string;
}

export interface NormalizedReciterOption {
  id: number;
  chapterReciterId: number | null;
  name: string;
  style: string | null;
  isDefault: boolean;
}

export interface NormalizedResourceSelection {
  translation: NormalizedSourceDescriptor | null;
  tafsir: NormalizedSourceDescriptor | null;
  recitation: NormalizedSourceDescriptor | null;
  chapterReciter: NormalizedSourceDescriptor | null;
}

export interface NormalizedSurah {
  chapterNumber: number;
  nameSimple: string;
  nameArabic: string;
  translatedName: string;
  revelationPlace: string;
  versesCount: number;
  bismillahPre: boolean;
}

export interface NormalizedChapterInfo {
  source: string;
  text: string;
}

export interface NormalizedQuranWord {
  id: number;
  position: number;
  textUthmani: string;
  charTypeName: string;
  meaningEnglish: string | null;
  audioUrl: string | null;
}

export interface NormalizedTranslation {
  resourceId: number;
  resourceName: string;
  authorName: string | null;
  languageName: string;
  text: string;
}

export interface NormalizedTafsir {
  resourceId: number;
  resourceName: string;
  authorName: string | null;
  languageName: string;
  text: string;
  isGrouped: boolean;
  groupedVerseRange: string | null;
}

export interface NormalizedRecitation {
  recitationId: number;
  reciterName: string;
  style: string | null;
  audioUrl: string | null;
}

export interface NormalizedWordTimingSegment {
  wordPosition: number;
  startMs: number;
  endMs: number;
}

export interface NormalizedVerseTiming {
  verseKey: string;
  timestampFromMs: number;
  timestampToMs: number;
  durationMs: number;
  segments: NormalizedWordTimingSegment[];
}

export interface NormalizedChapterAudio {
  reciterId: number;
  reciterName: string;
  style: string | null;
  format: string | null;
  audioUrl: string;
  timestamps: NormalizedVerseTiming[];
}

export interface NormalizedAyah {
  id: number;
  verseNumber: number;
  verseKey: string;
  textUthmani: string;
  words: NormalizedQuranWord[];
  translation: NormalizedTranslation | null;
  tafsir: NormalizedTafsir | null;
  recitation: NormalizedRecitation | null;
}

const WORD_AUDIO_CDN_BASE = "https://audio.qurancdn.com/";
const VERSE_AUDIO_CDN_BASE = "https://verses.quran.com/";

export function normalizeWordAudioUrl(rawUrl: string | null | undefined): string | null {
  if (!rawUrl) return null;
  const trimmed = rawUrl.trim();
  if (!trimmed) return null;
  if (trimmed.startsWith("https://") || trimmed.startsWith("http://")) {
    return trimmed;
  }
  if (trimmed.startsWith("//")) {
    return `https:${trimmed}`;
  }
  return `${WORD_AUDIO_CDN_BASE}${trimmed.replace(/^\/+/, "")}`;
}

export function normalizeVerseAudioUrl(rawUrl: string | null | undefined): string | null {
  if (!rawUrl) return null;
  const trimmed = rawUrl.trim();
  if (!trimmed) return null;
  if (trimmed.startsWith("https://") || trimmed.startsWith("http://")) {
    return trimmed;
  }
  if (trimmed.startsWith("//")) {
    return `https:${trimmed}`;
  }
  if (trimmed.startsWith("wbw/")) {
    return `${WORD_AUDIO_CDN_BASE}${trimmed}`;
  }
  return `${VERSE_AUDIO_CDN_BASE}${trimmed.replace(/^\/+/, "")}`;
}

export function selectPreferredTranslation(
  resources: RawTranslationResource[],
): NormalizedSourceDescriptor | null {
  const english = resources.filter(
    (item) => (item.language_name ?? "").toLowerCase() === "english",
  );
  const pool = english.length > 0 ? english : resources;
  if (pool.length === 0) return null;

  const preferred =
    pool.find((item) => {
      const name = (item.name ?? "").toLowerCase();
      const author = (item.author_name ?? "").toLowerCase();
      return (
        name.includes("clear quran") ||
        author.includes("mustafa khattab") ||
        name.includes("mustafa khattab")
      );
    }) ?? pool[0];

  return {
    id: preferred.id,
    name: preferred.name ?? `Translation #${preferred.id}`,
    authorOrReciter: preferred.author_name ?? null,
    style: null,
    language: preferred.language_name ?? "english",
  };
}

export function selectPreferredTafsir(
  resources: RawTafsirResource[],
): NormalizedSourceDescriptor | null {
  const english = resources.filter(
    (item) => (item.language_name ?? "").toLowerCase() === "english",
  );
  const pool = english.length > 0 ? english : resources;
  if (pool.length === 0) return null;

  const preferred =
    pool.find((item) => {
      const name = (item.name ?? "").toLowerCase();
      const author = (item.author_name ?? "").toLowerCase();
      const slug = (item.slug ?? "").toLowerCase();
      return (
        name.includes("ibn kathir") ||
        author.includes("ibn kathir") ||
        slug.includes("ibn-kathir")
      );
    }) ?? pool[0];

  return {
    id: preferred.id,
    name: preferred.name ?? `Tafsir #${preferred.id}`,
    authorOrReciter: preferred.author_name ?? null,
    style: null,
    language: preferred.language_name ?? "english",
  };
}

function isStandardMurattal(style: string | null | undefined): boolean {
  const s = (style ?? "").toLowerCase();
  return s === "" || s === "murattal" || (!s.includes("mujawwad") && !s.includes("muallim"));
}

function isHafsChapterReciter(item: RawChapterReciterResource): boolean {
  const qirat = (item.qirat?.name ?? "hafs").toLowerCase();
  return qirat.includes("hafs") && !(item.name ?? "").toLowerCase().includes("streaming");
}

function matchChapterReciterByPattern(
  chapterReciters: RawChapterReciterResource[],
  pattern: RegExp,
): RawChapterReciterResource | null {
  const matches = chapterReciters.filter(
    (item) => pattern.test(item.name ?? "") && isHafsChapterReciter(item),
  );
  return (
    matches.find((item) => isStandardMurattal(item.style?.name)) ??
    matches[0] ??
    null
  );
}

export function selectPreferredRecitation(
  resources: RawRecitationResource[],
): NormalizedSourceDescriptor | null {
  if (resources.length === 0) return null;

  const husaryMatches = resources.filter((item) =>
    /husar[yi]/i.test(item.reciter_name ?? ""),
  );

  const preferred =
    husaryMatches.find((item) => isStandardMurattal(item.style)) ??
    husaryMatches[0] ??
    resources[0];

  return {
    id: preferred.id,
    name:
      preferred.translated_name?.name ??
      preferred.reciter_name ??
      `Recitation #${preferred.id}`,
    authorOrReciter: preferred.reciter_name ?? null,
    style: preferred.style ?? null,
    language: "arabic",
  };
}

export function selectAvailableReciters(
  ayahRecitations: RawRecitationResource[],
  chapterReciters: RawChapterReciterResource[],
): NormalizedReciterOption[] {
  const options: NormalizedReciterOption[] = [];

  const husaryAyah =
    ayahRecitations.find(
      (item) => /husar[yi]/i.test(item.reciter_name ?? "") && isStandardMurattal(item.style),
    ) ??
    ayahRecitations.find((item) => /husar[yi]/i.test(item.reciter_name ?? "")) ??
    ayahRecitations[0];

  if (husaryAyah) {
    const husaryChapter = matchChapterReciterByPattern(chapterReciters, /husar[yi]/i);
    options.push({
      id: husaryAyah.id,
      chapterReciterId: husaryChapter?.id ?? null,
      name: husaryAyah.translated_name?.name ?? husaryAyah.reciter_name ?? "Mahmoud Khalil Al-Husary",
      style: husaryAyah.style ?? husaryChapter?.style?.name ?? "Murattal",
      isDefault: true,
    });
  }

  const afasyAyah =
    ayahRecitations.find(
      (item) =>
        /afasy|alafasy/i.test(item.reciter_name ?? "") &&
        item.id !== husaryAyah?.id &&
        isStandardMurattal(item.style),
    ) ??
    ayahRecitations.find(
      (item) => /afasy|alafasy/i.test(item.reciter_name ?? "") && item.id !== husaryAyah?.id,
    );

  if (afasyAyah) {
    const afasyChapter = matchChapterReciterByPattern(chapterReciters, /afasy|alafasy/i);
    options.push({
      id: afasyAyah.id,
      chapterReciterId: afasyChapter?.id ?? null,
      name: afasyAyah.translated_name?.name ?? afasyAyah.reciter_name ?? "Mishari Rashid al-Afasy",
      style: afasyAyah.style ?? afasyChapter?.style?.name ?? "Murattal",
      isDefault: options.length === 0,
    });
  }

  return options;
}

export function normalizeChapter(raw: RawChapter): NormalizedSurah {
  return {
    chapterNumber: raw.id,
    nameSimple: raw.name_simple,
    nameArabic: raw.name_arabic,
    translatedName: raw.translated_name?.name ?? raw.name_simple,
    revelationPlace: raw.revelation_place ?? "makkah",
    versesCount: raw.verses_count,
    bismillahPre: raw.bismillah_pre ?? true,
  };
}

export function normalizeChapterInfo(
  raw: RawChapterInfo | null | undefined,
): NormalizedChapterInfo | null {
  if (!raw) return null;
  const text = sanitizeProviderHtml(raw.text || raw.short_text);
  if (!text) return null;
  return {
    source: (raw.source ?? "Quran Foundation").trim(),
    text,
  };
}

export function normalizeWords(rawWords: RawWord[] | undefined): NormalizedQuranWord[] {
  if (!Array.isArray(rawWords)) return [];

  return rawWords
    .slice()
    .sort((a, b) => a.position - b.position)
    .map((word) => ({
      id: word.id,
      position: word.position,
      textUthmani: (word.text_uthmani ?? word.text ?? "").trim(),
      charTypeName: word.char_type_name ?? "word",
      meaningEnglish: word.translation?.text
        ? sanitizeProviderHtml(word.translation.text)
        : null,
      audioUrl: normalizeWordAudioUrl(word.audio_url),
    }));
}

export function normalizeAyahs(params: {
  rawVerses: RawVerse[];
  rawTafsirs: RawTafsirEntry[];
  resources: NormalizedResourceSelection;
}): NormalizedAyah[] {
  const { rawVerses, rawTafsirs, resources } = params;

  const tafsirByVerseKey = new Map<string, string>();
  const verseKeysByTafsirText = new Map<string, string[]>();

  for (const entry of rawTafsirs) {
    if (entry.verse_key && entry.text) {
      const cleaned = sanitizeProviderHtml(entry.text);
      if (!cleaned) continue;
      tafsirByVerseKey.set(entry.verse_key, cleaned);
      const group = verseKeysByTafsirText.get(cleaned) ?? [];
      group.push(entry.verse_key);
      verseKeysByTafsirText.set(cleaned, group);
    }
  }

  return rawVerses
    .slice()
    .sort((a, b) => a.verse_number - b.verse_number)
    .map((verse) => {
      const rawTranslation = verse.translations?.[0];
      const sanitizedTranslation = rawTranslation?.text
        ? sanitizeProviderHtml(rawTranslation.text)
        : "";

      const translation: NormalizedTranslation | null =
        resources.translation && sanitizedTranslation
          ? {
              resourceId: rawTranslation?.resource_id ?? resources.translation.id,
              resourceName: resources.translation.name,
              authorName: resources.translation.authorOrReciter,
              languageName: resources.translation.language,
              text: sanitizedTranslation,
            }
          : null;

      const cleanedTafsir = tafsirByVerseKey.get(verse.verse_key) ?? "";
      const groupedKeys = cleanedTafsir
        ? verseKeysByTafsirText.get(cleanedTafsir) ?? []
        : [];
      const isGrouped = groupedKeys.length > 1;
      const groupedVerseRange = isGrouped
        ? `${groupedKeys[0]}\u2013${groupedKeys[groupedKeys.length - 1]}`
        : null;

      const tafsir: NormalizedTafsir | null =
        resources.tafsir && cleanedTafsir
          ? {
              resourceId: resources.tafsir.id,
              resourceName: resources.tafsir.name,
              authorName: resources.tafsir.authorOrReciter,
              languageName: resources.tafsir.language,
              text: cleanedTafsir,
              isGrouped,
              groupedVerseRange,
            }
          : null;

      const audioUrl = normalizeVerseAudioUrl(verse.audio?.url);
      const recitation: NormalizedRecitation | null = resources.recitation
        ? {
            recitationId: resources.recitation.id,
            reciterName:
              resources.recitation.authorOrReciter ?? resources.recitation.name,
            style: resources.recitation.style,
            audioUrl,
          }
        : null;

      return {
        id: verse.id,
        verseNumber: verse.verse_number,
        verseKey: verse.verse_key,
        textUthmani: (verse.text_uthmani ?? "").trim(),
        words: normalizeWords(verse.words),
        translation,
        tafsir,
        recitation,
      };
    });
}

export function normalizeChapterAudio(params: {
  rawAudioFile: RawChapterAudioFile | null | undefined;
  reciter: NormalizedSourceDescriptor | null;
  ayahs: NormalizedAyah[];
}): NormalizedChapterAudio | null {
  const { rawAudioFile, reciter, ayahs } = params;
  const audioUrl = normalizeVerseAudioUrl(rawAudioFile?.audio_url);
  if (!audioUrl || !reciter) return null;

  const validPositionsByVerseKey = new Map<string, Set<number>>();
  for (const ayah of ayahs) {
    const wordPositions = new Set(
      ayah.words
        .filter((w) => w.charTypeName === "word")
        .map((w) => w.position),
    );
    validPositionsByVerseKey.set(ayah.verseKey, wordPositions);
  }

  const timestamps: NormalizedVerseTiming[] = [];
  for (const ts of rawAudioFile?.timestamps ?? []) {
    if (!ts.verse_key) continue;
    const fromMs = Number(ts.timestamp_from);
    const toMs = Number(ts.timestamp_to);
    if (!Number.isFinite(fromMs) || !Number.isFinite(toMs) || toMs <= fromMs) {
      continue;
    }

    const validPositions = validPositionsByVerseKey.get(ts.verse_key);
    const segments: NormalizedWordTimingSegment[] = [];
    for (const seg of ts.segments ?? []) {
      if (!Array.isArray(seg) || seg.length < 3) continue;
      const wordPosition = Number(seg[0]);
      const startMs = Number(seg[1]);
      const endMs = Number(seg[2]);
      if (
        !Number.isInteger(wordPosition) ||
        !Number.isFinite(startMs) ||
        !Number.isFinite(endMs) ||
        startMs < 0 ||
        endMs <= startMs
      ) {
        continue;
      }
      if (validPositions && !validPositions.has(wordPosition)) {
        continue;
      }
      segments.push({ wordPosition, startMs, endMs });
    }

    timestamps.push({
      verseKey: ts.verse_key,
      timestampFromMs: fromMs,
      timestampToMs: toMs,
      durationMs: toMs - fromMs,
      segments,
    });
  }

  return {
    reciterId: reciter.id,
    reciterName: reciter.authorOrReciter ?? reciter.name,
    style: reciter.style,
    format: rawAudioFile?.format ?? "mp3",
    audioUrl,
    timestamps,
  };
}
