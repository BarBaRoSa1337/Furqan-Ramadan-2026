import {
  getGetSurahLearningBundleByReciterQueryKey,
  getGetSurahLearningBundleQueryKey,
  useGetSurahLearningBundle,
  useGetSurahLearningBundleByReciter,
} from "@workspace/api-client-react";
import { getCatalogEntry } from "@/lib/surah-catalog";
import { useProgressState } from "@/hooks/use-progress";

export function useSurahBundle(chapterNumber: number) {
  const catalog = getCatalogEntry(chapterNumber);
  const state = useProgressState();
  const preferredReciterId = state.preferredReciterId;
  const useCustomReciter =
    typeof preferredReciterId === "number" && preferredReciterId > 0;

  const defaultQuery = useGetSurahLearningBundle(chapterNumber, {
    query: {
      enabled: Number.isFinite(chapterNumber) && !!catalog && !useCustomReciter,
      queryKey: getGetSurahLearningBundleQueryKey(chapterNumber),
      staleTime: 1000 * 60 * 30,
      retry: 1,
    },
  });

  const reciterQuery = useGetSurahLearningBundleByReciter(
    chapterNumber,
    preferredReciterId ?? 6,
    {
      query: {
        enabled: Number.isFinite(chapterNumber) && !!catalog && useCustomReciter,
        queryKey: getGetSurahLearningBundleByReciterQueryKey(
          chapterNumber,
          preferredReciterId ?? 6,
        ),
        staleTime: 1000 * 60 * 30,
        retry: 1,
      },
    },
  );

  const query = useCustomReciter ? reciterQuery : defaultQuery;
  const bundle = query.data;
  const ready = bundle?.status === "ready" && !!bundle.surah;
  const placeholder =
    bundle?.status === "credentials_missing" || bundle?.status === "unavailable";
  const versesCount = bundle?.surah?.versesCount ?? catalog?.versesCount ?? 0;

  return { query, bundle, ready, placeholder, catalog, versesCount, preferredReciterId };
}
