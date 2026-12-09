import { Router, type IRouter } from "express";
import {
  GetContentSourcesResponse,
  GetSurahLearningBundleParams,
  GetSurahLearningBundleResponse,
} from "@workspace/api-zod";
import {
  fetchSurahLearningBundle,
  getContentSourcesInfo,
  QuranFoundationApiError,
} from "../services/quran-foundation/client";
import { isSupportedSurah } from "../services/quran-foundation/config";

const router: IRouter = Router();

router.get("/learning/surahs/:chapterNumber", async (req, res) => {
  const parsed = GetSurahLearningBundleParams.safeParse({
    chapterNumber: Number(req.params.chapterNumber),
  });

  if (!parsed.success) {
    res.status(404).json({
      error: "Invalid chapter number.",
      code: "INVALID_CHAPTER",
      retryable: false,
    });
    return;
  }

  const { chapterNumber } = parsed.data;
  if (!isSupportedSurah(chapterNumber)) {
    res.status(404).json({
      error: `Surah ${chapterNumber} is not enabled in this Ramadan learning edition yet.`,
      code: "SURAH_NOT_ENABLED",
      retryable: false,
    });
    return;
  }

  try {
    const bundle = await fetchSurahLearningBundle(chapterNumber);
    const validated = GetSurahLearningBundleResponse.parse(bundle);
    res.json(validated);
  } catch (err) {
    if (err instanceof QuranFoundationApiError) {
      req.log.warn(
        { code: err.code, statusCode: err.statusCode, chapterNumber },
        "Quran Foundation API error while serving learning bundle",
      );
      res.status(err.statusCode >= 500 ? 502 : err.statusCode).json({
        error: err.message,
        code: err.code,
        retryable: err.retryable,
      });
      return;
    }

    req.log.error({ err, chapterNumber }, "Unexpected error fetching Surah learning bundle");
    res.status(502).json({
      error: "Unable to load Quran learning content right now. Please try again.",
      code: "UPSTREAM_UNAVAILABLE",
      retryable: true,
    });
  }
});

router.get("/learning/sources", async (req, res) => {
  try {
    const sources = await getContentSourcesInfo();
    const validated = GetContentSourcesResponse.parse(sources);
    res.json(validated);
  } catch (err) {
    req.log.error({ err }, "Unexpected error fetching content sources");
    res.status(502).json({
      error: "Unable to load content source details right now.",
      code: "SOURCES_UNAVAILABLE",
      retryable: true,
    });
  }
});

export default router;
