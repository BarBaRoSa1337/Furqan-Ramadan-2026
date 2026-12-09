/** Structural metadata only (no Quranic text). Used so navigation works even when content is unavailable. */
export interface SurahCatalogEntry {
  chapterNumber: number;
  nameSimple: string;
  translatedName: string;
  versesCount: number;
}

export const SURAH_CATALOG: Record<number, SurahCatalogEntry> = {
  105: { chapterNumber: 105, nameSimple: "Al-Fil", translatedName: "The Elephant", versesCount: 5 },
};

export const DEFAULT_CHAPTER = 105;

export function getCatalogEntry(chapterNumber: number): SurahCatalogEntry | null {
  return SURAH_CATALOG[chapterNumber] ?? null;
}
