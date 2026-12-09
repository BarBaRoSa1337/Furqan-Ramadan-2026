import { logger } from "../../lib/logger";
import {
  getQuranFoundationConfig,
  PRIVACY_SUMMARY,
  QURAN_FOUNDATION_ATTRIBUTION,
  QURAN_FOUNDATION_TERMS_URL,
  type QuranFoundationEnv,
} from "./config";
import {
  normalizeAyahs,
  normalizeChapter,
  selectPreferredRecitation,
  selectPreferredTafsir,
  selectPreferredTranslation,
  type NormalizedAyah,
  type NormalizedResourceSelection,
  type NormalizedSurah,
  type RawChapter,
  type RawRecitationResource,
  type RawTafsirEntry,
  type RawTafsirResource,
  type RawTranslationResource,
  type RawVerse,
} from "./normalizer";

const GRANULAR_CONTENT_SCOPES = [
  "content.quran.read",
  "content.translations.read",
  "content.tafsirs.read",
  "content.audio.read",
  "content.metadata.read",
].join(" ");

const LEGACY_CONTENT_SCOPE = "content";
const CACHE_TTL_MS = 15 * 60 * 1000;
const TOKEN_REFRESH_BUFFER_MS = 60 * 1000;

interface CachedToken {
  accessToken: string;
  expiresAt: number;
  scopeMode: "granular" | "legacy";
}

interface CacheEntry<T> {
  value: T;
  expiresAt: number;
}

export interface SurahBundlePayload {
  status: "ready" | "credentials_missing" | "unavailable";
  environment: QuranFoundationEnv;
  message: string | null;
  surah: NormalizedSurah | null;
  ayahs: NormalizedAyah[];
  resources: NormalizedResourceSelection | null;
  fetchedAt: string | null;
}

export interface ContentSourcesPayload {
  configured: boolean;
  environment: QuranFoundationEnv;
  resources: NormalizedResourceSelection | null;
  attribution: string;
  termsUrl: string;
  privacySummary: string;
}

export class QuranFoundationApiError extends Error {
  readonly statusCode: number;
  readonly code: string;
  readonly retryable: boolean;

  constructor(
    message: string,
    options: { statusCode: number; code: string; retryable: boolean },
  ) {
    super(message);
    this.name = "QuranFoundationApiError";
    this.statusCode = options.statusCode;
    this.code = options.code;
    this.retryable = options.retryable;
  }
}

let cachedToken: CachedToken | null = null;
let preferredScopeMode: "granular" | "legacy" = "granular";
let resourcesCache: CacheEntry<NormalizedResourceSelection> | null = null;
const surahBundleCache = new Map<number, CacheEntry<SurahBundlePayload>>();

async function requestTokenWithScope(
  oauth2BaseUrl: string,
  clientId: string,
  clientSecret: string,
  scopeMode: "granular" | "legacy",
): Promise<{ ok: true; token: CachedToken } | { ok: false; status: number; bodyText: string }> {
  const scope =
    scopeMode === "granular" ? GRANULAR_CONTENT_SCOPES : LEGACY_CONTENT_SCOPE;
  const basicAuth = Buffer.from(`${clientId}:${clientSecret}`).toString("base64");

  const response = await fetch(`${oauth2BaseUrl}/oauth2/token`, {
    method: "POST",
    headers: {
      Authorization: `Basic ${basicAuth}`,
      "Content-Type": "application/x-www-form-urlencoded",
      Accept: "application/json",
    },
    body: new URLSearchParams({
      grant_type: "client_credentials",
      scope,
    }).toString(),
  });

  if (!response.ok) {
    const bodyText = await response.text().catch(() => "");
    return { ok: false, status: response.status, bodyText };
  }

  const data = (await response.json()) as {
    access_token?: string;
    expires_in?: number;
  };

  if (!data.access_token) {
    return {
      ok: false,
      status: 502,
      bodyText: "Token response did not contain access_token",
    };
  }

  const expiresInMs = Math.max(60, Number(data.expires_in ?? 3600)) * 1000;
  return {
    ok: true,
    token: {
      accessToken: data.access_token,
      expiresAt: Date.now() + expiresInMs - TOKEN_REFRESH_BUFFER_MS,
      scopeMode,
    },
  };
}

async function getAccessToken(forceRefresh = false): Promise<string> {
  const config = getQuranFoundationConfig();
  if (!config.isConfigured || !config.clientId || !config.clientSecret) {
    throw new QuranFoundationApiError("Quran Foundation credentials are not configured.", {
      statusCode: 503,
      code: "CREDENTIALS_MISSING",
      retryable: false,
    });
  }

  if (!forceRefresh && cachedToken && Date.now() < cachedToken.expiresAt) {
    return cachedToken.accessToken;
  }

  const firstAttempt = await requestTokenWithScope(
    config.oauth2BaseUrl,
    config.clientId,
    config.clientSecret,
    preferredScopeMode,
  );

  if (firstAttempt.ok) {
    cachedToken = firstAttempt.token;
    return firstAttempt.token.accessToken;
  }

  // If the first scope mode returned invalid_scope, try the alternate mode once
  if (
    firstAttempt.status === 400 &&
    firstAttempt.bodyText.toLowerCase().includes("invalid_scope")
  ) {
    const fallbackMode = preferredScopeMode === "granular" ? "legacy" : "granular";
    logger.info(
      { from: preferredScopeMode, to: fallbackMode },
      "Switching Quran Foundation OAuth2 scope mode after invalid_scope",
    );
    const secondAttempt = await requestTokenWithScope(
      config.oauth2BaseUrl,
      config.clientId,
      config.clientSecret,
      fallbackMode,
    );
    if (secondAttempt.ok) {
      preferredScopeMode = fallbackMode;
      cachedToken = secondAttempt.token;
      return secondAttempt.token.accessToken;
    }
  }

  logger.error(
    { status: firstAttempt.status, environment: config.environment },
    "Failed to obtain Quran Foundation OAuth2 access token",
  );
  throw new QuranFoundationApiError(
    "Unable to authenticate with Quran Foundation API. Please verify your credentials and environment.",
    {
      statusCode: 502,
      code: "QF_AUTH_FAILED",
      retryable: firstAttempt.status >= 500 || firstAttempt.status === 429,
    },
  );
}

async function qfGet<T>(pathWithQuery: string, retriedAfter401 = false): Promise<T> {
  const config = getQuranFoundationConfig();
  if (!config.clientId) {
    throw new QuranFoundationApiError("Quran Foundation credentials are not configured.", {
      statusCode: 503,
      code: "CREDENTIALS_MISSING",
      retryable: false,
    });
  }

  const token = await getAccessToken(retriedAfter401);
  const url = `${config.apiBaseUrl}${pathWithQuery}`;

  const response = await fetch(url, {
    method: "GET",
    headers: {
      "x-auth-token": token,
      "x-client-id": config.clientId,
      Accept: "application/json",
    },
  });

  if (response.status === 401 && !retriedAfter401) {
    cachedToken = null;
    return qfGet<T>(pathWithQuery, true);
  }

  if (!response.ok) {
    logger.warn(
      { path: pathWithQuery.split("?")[0], status: response.status },
      "Quran Foundation Content API returned non-OK status",
    );
    throw new QuranFoundationApiError(
      `Quran Foundation Content API returned HTTP ${response.status}.`,
      {
        statusCode: 502,
        code: `QF_HTTP_${response.status}`,
        retryable: response.status === 429 || response.status >= 500,
      },
    );
  }

  return (await response.json()) as T;
}

export async function discoverResources(): Promise<NormalizedResourceSelection> {
  if (resourcesCache && Date.now() < resourcesCache.expiresAt) {
    return resourcesCache.value;
  }

  const [translationsRes, tafsirsRes, recitationsRes] = await Promise.all([
    qfGet<{ translations?: RawTranslationResource[] }>(
      "/resources/translations?language=en",
    ),
    qfGet<{ tafsirs?: RawTafsirResource[] }>("/resources/tafsirs?language=en").catch(
      (err) => {
        logger.warn({ err }, "Could not fetch tafsir catalog from Quran Foundation");
        return { tafsirs: [] as RawTafsirResource[] };
      },
    ),
    qfGet<{ recitations?: RawRecitationResource[] }>(
      "/resources/recitations?language=en",
    ),
  ]);

  const selection: NormalizedResourceSelection = {
    translation: selectPreferredTranslation(translationsRes.translations ?? []),
    tafsir: selectPreferredTafsir(tafsirsRes.tafsirs ?? []),
    recitation: selectPreferredRecitation(recitationsRes.recitations ?? []),
  };

  resourcesCache = {
    value: selection,
    expiresAt: Date.now() + CACHE_TTL_MS,
  };

  logger.info(
    {
      translationId: selection.translation?.id ?? null,
      translationName: selection.translation?.name ?? null,
      tafsirId: selection.tafsir?.id ?? null,
      tafsirName: selection.tafsir?.name ?? null,
      recitationId: selection.recitation?.id ?? null,
      reciterName: selection.recitation?.authorOrReciter ?? null,
    },
    "Selected Quran Foundation resources",
  );

  return selection;
}

export async function fetchSurahLearningBundle(
  chapterNumber: number,
): Promise<SurahBundlePayload> {
  const config = getQuranFoundationConfig();

  if (!config.isConfigured) {
    return {
      status: "credentials_missing",
      environment: config.environment,
      message:
        "Quran Foundation API credentials (QF_CLIENT_ID and QF_CLIENT_SECRET) are not configured. Authentic Quranic text, translations, tafsir, and recitations will load automatically once valid credentials are added.",
      surah: null,
      ayahs: [],
      resources: null,
      fetchedAt: null,
    };
  }

  const cached = surahBundleCache.get(chapterNumber);
  if (cached && Date.now() < cached.expiresAt) {
    return cached.value;
  }

  const resources = await discoverResources();

  const verseQuery = new URLSearchParams({
    language: "en",
    words: "true",
    fields: "text_uthmani,chapter_id,verse_number,verse_key",
    word_fields: "text_uthmani,position,char_type_name,audio_url,translation",
    per_page: "50",
  });

  if (resources.translation) {
    verseQuery.set("translations", String(resources.translation.id));
  }
  if (resources.recitation) {
    verseQuery.set("audio", String(resources.recitation.id));
  }

  const [chapterRes, versesRes, tafsirRes] = await Promise.all([
    qfGet<{ chapter?: RawChapter }>(`/chapters/${chapterNumber}?language=en`),
    qfGet<{ verses?: RawVerse[] }>(
      `/verses/by_chapter/${chapterNumber}?${verseQuery.toString()}`,
    ),
    resources.tafsir
      ? qfGet<{ tafsirs?: RawTafsirEntry[] }>(
          `/tafsirs/${resources.tafsir.id}/by_chapter/${chapterNumber}?per_page=50`,
        ).catch((err) => {
          logger.warn(
            { err, chapterNumber, tafsirId: resources.tafsir?.id },
            "Could not fetch tafsir entries for chapter",
          );
          return { tafsirs: [] as RawTafsirEntry[] };
        })
      : Promise.resolve({ tafsirs: [] as RawTafsirEntry[] }),
  ]);

  if (!chapterRes.chapter || !versesRes.verses || versesRes.verses.length === 0) {
    return {
      status: "unavailable",
      environment: config.environment,
      message:
        "Quran Foundation did not return chapter content for this Surah. If you are using pre-live credentials, note that pre-live only provides Surahs 1 and 2; use production credentials for Surah Al-Fil (105).",
      surah: null,
      ayahs: [],
      resources,
      fetchedAt: new Date().toISOString(),
    };
  }

  const bundle: SurahBundlePayload = {
    status: "ready",
    environment: config.environment,
    message: null,
    surah: normalizeChapter(chapterRes.chapter),
    ayahs: normalizeAyahs({
      rawVerses: versesRes.verses,
      rawTafsirs: tafsirRes.tafsirs ?? [],
      resources,
    }),
    resources,
    fetchedAt: new Date().toISOString(),
  };

  surahBundleCache.set(chapterNumber, {
    value: bundle,
    expiresAt: Date.now() + CACHE_TTL_MS,
  });

  return bundle;
}

export async function getContentSourcesInfo(): Promise<ContentSourcesPayload> {
  const config = getQuranFoundationConfig();

  if (!config.isConfigured) {
    return {
      configured: false,
      environment: config.environment,
      resources: null,
      attribution: QURAN_FOUNDATION_ATTRIBUTION,
      termsUrl: QURAN_FOUNDATION_TERMS_URL,
      privacySummary: PRIVACY_SUMMARY,
    };
  }

  try {
    const resources = await discoverResources();
    return {
      configured: true,
      environment: config.environment,
      resources,
      attribution: QURAN_FOUNDATION_ATTRIBUTION,
      termsUrl: QURAN_FOUNDATION_TERMS_URL,
      privacySummary: PRIVACY_SUMMARY,
    };
  } catch (err) {
    logger.warn({ err }, "Failed to resolve content sources from Quran Foundation");
    return {
      configured: true,
      environment: config.environment,
      resources: null,
      attribution: QURAN_FOUNDATION_ATTRIBUTION,
      termsUrl: QURAN_FOUNDATION_TERMS_URL,
      privacySummary: PRIVACY_SUMMARY,
    };
  }
}
