import { getGetSurahLearningBundleQueryKey, useGetSurahLearningBundle } from "@workspace/api-client-react";
import { getCatalogEntry } from "@/lib/surah-catalog";

export function useSurahBundle(chapterNumber: number) {
  const catalog = getCatalogEntry(chapterNumber);
  const query = useGetSurahLearningBundle(chapterNumber, {
    query: {
      enabled: Number.isFinite(chapterNumber) && !!catalog,
      queryKey: getGetSurahLearningBundleQueryKey(chapterNumber),
      staleTime: 1000 * 60 * 30,
      retry: 1,
    },
  });
  const bundle = query.data;
  const ready = bundle?.status === "ready" && !!bundle.surah;
  const placeholder = bundle?.status === "credentials_missing" || bundle?.status === "unavailable";
  const versesCount = bundle?.surah?.versesCount ?? catalog?.versesCount ?? 0;
  return { query, bundle, ready, placeholder, catalog, versesCount };
}
