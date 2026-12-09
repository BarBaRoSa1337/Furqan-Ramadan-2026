import { Router, type IRouter, type Request, type Response } from "express";
import {
  GetContentSourcesResponse,
  GetSurahLearningBundleByReciterParams,
  GetSurahLearningBundleByReciterResponse,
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

async function handleSurahBundle(
  req: Request,
  res: Response,
  chapterNumber: number,
  reciterId?: number,
) {
  if (!isSupportedSurah(chapterNumber)) {
    res.status(404).json({
      error: `Surah ${chapterNumber} is not enabled in this Ramadan learning edition yet.`,
      code: "SURAH_NOT_ENABLED",
      retryable: false,
    });
    return;
  }

  try {
    const bundle = await fetchSurahLearningBundle(chapterNumber, reciterId);
    const validated = reciterId
      ? GetSurahLearningBundleByReciterResponse.parse(bundle)
      : GetSurahLearningBundleResponse.parse(bundle);
    res.json(validated);
  } catch (err) {
    if (err instanceof QuranFoundationApiError) {
      req.log.warn(
        { code: err.code, statusCode: err.statusCode, chapterNumber, reciterId },
        "Quran Foundation API error while serving learning bundle",
      );
      res.status(err.statusCode >= 500 ? 502 : err.statusCode).json({
        error: err.message,
        code: err.code,
        retryable: err.retryable,
      });
      return;
    }

    req.log.error(
      { err, chapterNumber, reciterId },
      "Unexpected error fetching Surah learning bundle",
    );
    res.status(502).json({
      error: "Unable to load Quran learning content right now. Please try again.",
      code: "UPSTREAM_UNAVAILABLE",
      retryable: true,
    });
  }
}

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

  await handleSurahBundle(req, res, parsed.data.chapterNumber);
});

router.get("/learning/surahs/:chapterNumber/reciters/:reciterId", async (req, res) => {
  const parsed = GetSurahLearningBundleByReciterParams.safeParse({
    chapterNumber: Number(req.params.chapterNumber),
    reciterId: Number(req.params.reciterId),
  });

  if (!parsed.success) {
    res.status(404).json({
      error: "Invalid chapter or reciter parameter.",
      code: "INVALID_PARAMS",
      retryable: false,
    });
    return;
  }

  await handleSurahBundle(req, res, parsed.data.chapterNumber, parsed.data.reciterId);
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
