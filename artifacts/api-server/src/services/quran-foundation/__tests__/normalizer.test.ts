import { describe, expect, it } from "vitest";
import {
  normalizeAyahs,
  normalizeChapter,
  normalizeVerseAudioUrl,
  normalizeWordAudioUrl,
  selectPreferredRecitation,
  selectPreferredTafsir,
  selectPreferredTranslation,
} from "../normalizer";
import { sanitizeProviderHtml } from "../sanitizer";

describe("sanitizeProviderHtml", () => {
  it("removes footnote superscripts and strips unsafe tags while preserving text", () => {
    const raw =
      '<p>Have you not seen<sup foot_note=195932>1</sup> how your Lord dealt with them?</p><script>alert(1)</script><p>Second paragraph.<br/>Next line &amp; quote &quot;here&quot;.</p>';
    const cleaned = sanitizeProviderHtml(raw);
    expect(cleaned).toBe(
      'Have you not seen how your Lord dealt with them?\n\nSecond paragraph.\nNext line & quote "here".',
    );
  });

  it("handles null and empty inputs gracefully", () => {
    expect(sanitizeProviderHtml(null)).toBe("");
    expect(sanitizeProviderHtml(undefined)).toBe("");
    expect(sanitizeProviderHtml("")).toBe("");
  });
});

describe("audio URL normalization", () => {
  it("resolves relative word audio URLs against audio.qurancdn.com", () => {
    expect(normalizeWordAudioUrl("wbw/105_001_001.mp3")).toBe(
      "https://audio.qurancdn.com/wbw/105_001_001.mp3",
    );
  });

  it("resolves relative verse audio URLs against verses.quran.com", () => {
    expect(normalizeVerseAudioUrl("Husary/mp3/105001.mp3")).toBe(
      "https://verses.quran.com/Husary/mp3/105001.mp3",
    );
  });

  it("preserves absolute HTTPS URLs and upgrades protocol-relative URLs", () => {
    expect(normalizeVerseAudioUrl("https://cdn.example.com/105001.mp3")).toBe(
      "https://cdn.example.com/105001.mp3",
    );
    expect(normalizeVerseAudioUrl("//verses.quran.com/Husary/mp3/105001.mp3")).toBe(
      "https://verses.quran.com/Husary/mp3/105001.mp3",
    );
    expect(normalizeWordAudioUrl(null)).toBeNull();
  });
});

describe("resource discovery preference selection", () => {
  it("prefers Mustafa Khattab's The Clear Quran for English translations", () => {
    const selected = selectPreferredTranslation([
      { id: 20, name: "Saheeh International", author_name: "Saheeh International", language_name: "english" },
      { id: 131, name: "Dr. Mustafa Khattab, The Clear Quran", author_name: "Dr. Mustafa Khattab", language_name: "english" },
    ]);
    expect(selected?.id).toBe(131);
    expect(selected?.authorOrReciter).toBe("Dr. Mustafa Khattab");
  });

  it("prefers English Ibn Kathir for tafsir", () => {
    const selected = selectPreferredTafsir([
      { id: 168, name: "Ma'arif al-Qur'an", author_name: "Mufti Muhammad Shafi", language_name: "english" },
      { id: 169, name: "Tafsir Ibn Kathir (abridged)", author_name: "Hafiz Ibn Kathir", language_name: "english", slug: "en-tafisr-ibn-kathir" },
    ]);
    expect(selected?.id).toBe(169);
  });

  it("prefers Mahmoud Khalil Al-Husary Murattal Hafs for recitation", () => {
    const selected = selectPreferredRecitation([
      { id: 7, reciter_name: "Mishari Rashid al-`Afasy", style: null },
      { id: 12, reciter_name: "Mahmoud Khalil Al-Husary", style: "Mujawwad" },
      { id: 6, reciter_name: "Mahmoud Khalil Al-Husary", style: "Murattal" },
    ]);
    expect(selected?.id).toBe(6);
    expect(selected?.style).toBe("Murattal");
  });
});

describe("chapter and ayah normalization", () => {
  it("normalizes chapter metadata and ayahs with stable verse keys and ordered word positions", () => {
    const surah = normalizeChapter({
      id: 105,
      name_simple: "Al-Fil",
      name_arabic: "الفيل",
      translated_name: { name: "The Elephant" },
      revelation_place: "makkah",
      verses_count: 5,
      bismillah_pre: true,
    });
    expect(surah).toEqual({
      chapterNumber: 105,
      nameSimple: "Al-Fil",
      nameArabic: "الفيل",
      translatedName: "The Elephant",
      revelationPlace: "makkah",
      versesCount: 5,
      bismillahPre: true,
    });

    const ayahs = normalizeAyahs({
      rawVerses: [
        {
          id: 6189,
          verse_number: 1,
          verse_key: "105:1",
          text_uthmani: "sample-uthmani-placeholder",
          words: [
            { id: 2, position: 2, text_uthmani: "w2", char_type_name: "word", audio_url: "wbw/105_001_002.mp3", translation: { text: "meaning two" } },
            { id: 1, position: 1, text_uthmani: "w1", char_type_name: "word", audio_url: "wbw/105_001_001.mp3", translation: { text: "meaning one" } },
          ],
          translations: [{ resource_id: 131, text: "Sample translation<sup foot_note=1>1</sup>." }],
          audio: { url: "Husary/mp3/105001.mp3" },
        },
      ],
      rawTafsirs: [
        { resource_id: 169, verse_key: "105:1", text: "<p>Sample tafsir paragraph.</p>" },
      ],
      resources: {
        translation: { id: 131, name: "The Clear Quran", authorOrReciter: "Dr. Mustafa Khattab", style: null, language: "english" },
        tafsir: { id: 169, name: "Tafsir Ibn Kathir (abridged)", authorOrReciter: "Hafiz Ibn Kathir", style: null, language: "english" },
        recitation: { id: 6, name: "Mahmoud Khalil Al-Husary", authorOrReciter: "Mahmoud Khalil Al-Husary", style: "Murattal", language: "arabic" },
      },
    });

    expect(ayahs).toHaveLength(1);
    expect(ayahs[0].verseKey).toBe("105:1");
    expect(ayahs[0].words.map((w) => w.position)).toEqual([1, 2]);
    expect(ayahs[0].words[0].audioUrl).toBe("https://audio.qurancdn.com/wbw/105_001_001.mp3");
    expect(ayahs[0].translation?.text).toBe("Sample translation.");
    expect(ayahs[0].tafsir?.text).toBe("Sample tafsir paragraph.");
    expect(ayahs[0].recitation?.audioUrl).toBe("https://verses.quran.com/Husary/mp3/105001.mp3");
  });

  it("never fabricates missing translation or tafsir entries", () => {
    const ayahs = normalizeAyahs({
      rawVerses: [
        {
          id: 6190,
          verse_number: 2,
          verse_key: "105:2",
          text_uthmani: "sample",
          words: [],
          translations: [],
          audio: null,
        },
      ],
      rawTafsirs: [],
      resources: {
        translation: { id: 131, name: "The Clear Quran", authorOrReciter: "Dr. Mustafa Khattab", style: null, language: "english" },
        tafsir: null,
        recitation: null,
      },
    });

    expect(ayahs[0].translation).toBeNull();
    expect(ayahs[0].tafsir).toBeNull();
    expect(ayahs[0].recitation).toBeNull();
  });
});
