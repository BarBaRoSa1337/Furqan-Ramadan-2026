export type QuranFoundationEnv = "production" | "prelive";

export const SUPPORTED_SURAH_NUMBERS: readonly number[] = [105] as const;

export const QURAN_FOUNDATION_ATTRIBUTION =
  "Quranic text, translations, tafsir, and recitation audio are provided by Quran Foundation (Quran.com) Content APIs.";

export const QURAN_FOUNDATION_TERMS_URL =
  "https://api-docs.quran.foundation/legal/developer-terms/";

export const PRIVACY_SUMMARY =
  "Guest-only learning experience. Your study progress is stored exclusively in your browser's localStorage on this device. No user accounts, analytics trackers, or AI processing are used.";

export interface QuranFoundationConfig {
  clientId: string | null;
  clientSecret: string | null;
  environment: QuranFoundationEnv;
  oauth2BaseUrl: string;
  apiBaseUrl: string;
  isConfigured: boolean;
}

export function getQuranFoundationConfig(): QuranFoundationConfig {
  const clientId =
    process.env["QF_CLIENT_ID"]?.trim() ||
    process.env["qf_client_id"]?.trim() ||
    null;
  const clientSecret =
    process.env["QF_CLIENT_SECRET"]?.trim() ||
    process.env["qf_client_secret"]?.trim() ||
    null;
  const rawEnv = (
    process.env["QF_ENV"] ??
    process.env["qf_env"] ??
    ""
  )
    .trim()
    .toLowerCase();
  const environment: QuranFoundationEnv =
    rawEnv === "prelive" ? "prelive" : "production";

  const oauth2BaseUrl =
    environment === "prelive"
      ? "https://prelive-oauth2.quran.foundation"
      : "https://oauth2.quran.foundation";

  const apiBaseUrl =
    environment === "prelive"
      ? "https://apis-prelive.quran.foundation/content/api/v4"
      : "https://apis.quran.foundation/content/api/v4";

  return {
    clientId,
    clientSecret,
    environment,
    oauth2BaseUrl,
    apiBaseUrl,
    isConfigured: Boolean(clientId && clientSecret),
  };
}

export function isSupportedSurah(chapterNumber: number): boolean {
  return SUPPORTED_SURAH_NUMBERS.includes(chapterNumber);
}
