import { PageFrame, ProseSection } from "@/components/page-frame";

export default function Terms() {
  return (
    <PageFrame backHref="/settings" backLabel="Settings" eyebrow="Last updated Ramadan 1446" title="Terms of Use">
      <ProseSection heading="Purpose">
        <p>Furqan Ramadan Coach is a free, personal, educational tool for learning Surah Al-Fil. It is not a substitute for learning with a qualified teacher.</p>
      </ProseSection>
      <ProseSection heading="Quranic content and attribution">
        <p>All Quranic Arabic text, translations, tafsir, and recitations are provided by the Quran Foundation and used under the Quran Foundation Developer Terms. Attribution to the Quran Foundation and the named translators, scholars, and reciters is shown in Settings & Sources.</p>
        <p>The app never generates, paraphrases, or fabricates Quranic text. When verified content cannot be fetched, clearly labelled non-Quranic placeholders are shown instead.</p>
      </ProseSection>
      <ProseSection heading="Preserving the text">
        <p>You agree not to alter, misrepresent, or present modified Quranic text or translations as authentic, and to treat the content with respect.</p>
      </ProseSection>
      <ProseSection heading="No offline redistribution">
        <p>Content is streamed for in-app study only. You may not scrape, bulk-download, cache for redistribution, or republish Quran Foundation content obtained through this app.</p>
      </ProseSection>
      <ProseSection heading="Your progress">
        <p>Progress is stored on your device only. We cannot recover it if your browser data is cleared.</p>
      </ProseSection>
      <ProseSection heading="No warranty">
        <p>The app is provided as is. Content availability depends on the Quran Foundation API and may occasionally be interrupted.</p>
      </ProseSection>
    </PageFrame>
  );
}
