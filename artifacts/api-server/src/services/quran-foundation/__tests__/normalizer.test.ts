import { describe, expect, it } from "vitest";
import {
  normalizeAyahs,
  normalizeChapter,
  normalizeChapterAudio,
  normalizeChapterInfo,
  normalizeVerseAudioUrl,
  normalizeWordAudioUrl,
  selectAvailableReciters,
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

  it("prefers Mahmoud Khalil Al-Husary Murattal Hafs for recitation and discovers Mishary Alafasy alternative", () => {
    const ayahRecs = [
      { id: 7, reciter_name: "Mishari Rashid al-`Afasy", style: null },
      { id: 12, reciter_name: "Mahmoud Khalil Al-Husary", style: "Muallim" },
      { id: 6, reciter_name: "Mahmoud Khalil Al-Husary", style: "Murattal" },
    ];
    const chapterRecs = [
      { id: 6, name: "Mahmoud Khaleel Al-Husary", style: { name: "Murattal" }, qirat: { name: "Hafs" } },
      { id: 7, name: "Mishari Rashid al-`Afasy", style: { name: "Murattal" }, qirat: { name: "Hafs" } },
      { id: 173, name: "Mishari Rashid al-`Afasy Streaming", style: { name: "Murattal" }, qirat: { name: "Hafs" } },
    ];

    const selected = selectPreferredRecitation(ayahRecs);
    expect(selected?.id).toBe(6);

    const options = selectAvailableReciters(ayahRecs, chapterRecs);
    expect(options).toHaveLength(2);
    expect(options[0]).toMatchObject({ id: 6, chapterReciterId: 6, isDefault: true });
    expect(options[1]).toMatchObject({ id: 7, chapterReciterId: 7, isDefault: false });
  });
});

describe("chapter, grouped tafsir, and chapter audio timing normalization", () => {
  it("normalizes chapter metadata, chapter info, grouped tafsir, and validated timing segments", () => {
    const surah = normalizeChapter({
      id: 105,
      name_simple: "Al-Fil",
      name_arabic: "الفيل",
      translated_name: { name: "The Elephant" },
      revelation_place: "makkah",
      verses_count: 5,
      bismillah_pre: true,
    });
    expect(surah.chapterNumber).toBe(105);

    const info = normalizeChapterInfo({
      source: "Adapted from Tafsir Ibn Ashur",
      text: "<p>Context paragraph.</p>",
    });
    expect(info).toEqual({
      source: "Adapted from Tafsir Ibn Ashur",
      text: "Context paragraph.",
    });

    const resources = {
      translation: { id: 85, name: "M.A.S. Abdel Haleem", authorOrReciter: "Abdul Haleem", style: null, language: "english" },
      tafsir: { id: 169, name: "Ibn Kathir (Abridged)", authorOrReciter: "Hafiz Ibn Kathir", style: null, language: "english" },
      recitation: { id: 6, name: "Mahmoud Khalil Al-Husary", authorOrReciter: "Mahmoud Khalil Al-Husary", style: "Murattal", language: "arabic" },
      chapterReciter: { id: 6, name: "Mahmoud Khalil Al-Husary", authorOrReciter: "Mahmoud Khalil Al-Husary", style: "Murattal", language: "arabic" },
    };

    const ayahs = normalizeAyahs({
      rawVerses: [
        {
          id: 6189,
          verse_number: 1,
          verse_key: "105:1",
          text_uthmani: "sample-1",
          words: [
            { id: 2, position: 2, text_uthmani: "w2", char_type_name: "word", audio_url: "wbw/105_001_002.mp3", translation: { text: "meaning two" } },
            { id: 1, position: 1, text_uthmani: "w1", char_type_name: "word", audio_url: "wbw/105_001_001.mp3", translation: { text: "meaning one" } },
            { id: 3, position: 3, text_uthmani: "١", char_type_name: "end", audio_url: null, translation: null },
          ],
          translations: [{ resource_id: 85, text: "Sample translation 1<sup foot_note=1>1</sup>." }],
          audio: { url: "Husary/mp3/105001.mp3" },
        },
        {
          id: 6190,
          verse_number: 2,
          verse_key: "105:2",
          text_uthmani: "sample-2",
          words: [
            { id: 4, position: 1, text_uthmani: "w3", char_type_name: "word", audio_url: "wbw/105_002_001.mp3", translation: { text: "meaning three" } },
          ],
          translations: [{ resource_id: 85, text: "Sample translation 2." }],
          audio: { url: "Husary/mp3/105002.mp3" },
        },
      ],
      rawTafsirs: [
        { resource_id: 169, verse_key: "105:1", text: "<p>Shared grouped tafsir.</p>" },
        { resource_id: 169, verse_key: "105:2", text: "<p>Shared grouped tafsir.</p>" },
      ],
      resources,
    });

    expect(ayahs[0].tafsir?.isGrouped).toBe(true);
    expect(ayahs[0].tafsir?.groupedVerseRange).toBe("105:1\u2013105:2");

    const chapterAudio = normalizeChapterAudio({
      rawAudioFile: {
        id: 1883,
        audio_url: "https://download.quranicaudio.com/qdc/khalil_al_husary/murattal/105.mp3",
        format: "mp3",
        timestamps: [
          {
            verse_key: "105:1",
            timestamp_from: 0,
            timestamp_to: 10400,
            duration: -10400,
            segments: [
              [1, 0, 780],
              [2, 780, 1530],
              [3, 1530, 2000], // end marker position — must be excluded!
              [99, 2000, 3000], // out-of-range — must be excluded!
              [1, 500, 500], // invalid zero-duration — must be excluded!
            ],
          },
        ],
      },
      reciter: resources.chapterReciter,
      ayahs,
    });

    expect(chapterAudio).not.toBeNull();
    expect(chapterAudio?.timestamps[0].durationMs).toBe(10400);
    expect(chapterAudio?.timestamps[0].segments).toEqual([
      { wordPosition: 1, startMs: 0, endMs: 780 },
      { wordPosition: 2, startMs: 780, endMs: 1530 },
    ]);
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
        translation: { id: 85, name: "M.A.S. Abdel Haleem", authorOrReciter: "Abdul Haleem", style: null, language: "english" },
        tafsir: null,
        recitation: null,
        chapterReciter: null,
      },
    });

    expect(ayahs[0].translation).toBeNull();
    expect(ayahs[0].tafsir).toBeNull();
    expect(ayahs[0].recitation).toBeNull();
  });
});
