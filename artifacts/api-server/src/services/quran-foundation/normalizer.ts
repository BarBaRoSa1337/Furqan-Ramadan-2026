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

export interface RawChapter {
  id: number;
  name_simple: string;
  name_arabic: string;
  translated_name?: { name?: string };
  revelation_place?: string;
  verses_count: number;
  bismillah_pre?: boolean;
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

export interface NormalizedSourceDescriptor {
  id: number;
  name: string;
  authorOrReciter: string | null;
  style: string | null;
  language: string;
}

export interface NormalizedResourceSelection {
  translation: NormalizedSourceDescriptor | null;
  tafsir: NormalizedSourceDescriptor | null;
  recitation: NormalizedSourceDescriptor | null;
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
}

export interface NormalizedRecitation {
  recitationId: number;
  reciterName: string;
  style: string | null;
  audioUrl: string | null;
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

export function selectPreferredRecitation(
  resources: RawRecitationResource[],
): NormalizedSourceDescriptor | null {
  if (resources.length === 0) return null;

  const husaryMatches = resources.filter((item) => {
    const reciter = (item.reciter_name ?? "").toLowerCase();
    return reciter.includes("husary") || reciter.includes("husari");
  });

  const preferred =
    husaryMatches.find((item) => {
      const style = (item.style ?? "").toLowerCase();
      return style === "murattal" || style === "" || !style.includes("mujawwad");
    }) ??
    husaryMatches[0] ??
    resources[0];

  return {
    id: preferred.id,
    name: preferred.translated_name?.name ?? preferred.reciter_name ?? `Recitation #${preferred.id}`,
    authorOrReciter: preferred.reciter_name ?? null,
    style: preferred.style ?? null,
    language: "arabic",
  };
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

  const tafsirByVerseKey = new Map<string, RawTafsirEntry>();
  for (const entry of rawTafsirs) {
    if (entry.verse_key && entry.text) {
      tafsirByVerseKey.set(entry.verse_key, entry);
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

      const rawTafsir = tafsirByVerseKey.get(verse.verse_key);
      const sanitizedTafsir = rawTafsir?.text
        ? sanitizeProviderHtml(rawTafsir.text)
        : "";

      const tafsir: NormalizedTafsir | null =
        resources.tafsir && sanitizedTafsir
          ? {
              resourceId: rawTafsir?.resource_id ?? resources.tafsir.id,
              resourceName: resources.tafsir.name,
              authorName: resources.tafsir.authorOrReciter,
              languageName: resources.tafsir.language,
              text: sanitizedTafsir,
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
