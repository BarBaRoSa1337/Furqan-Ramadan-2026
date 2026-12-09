import { PageFrame, ProseSection } from "@/components/page-frame";

export default function Privacy() {
  return (
    <PageFrame backHref="/settings" backLabel="Settings" eyebrow="Last updated Ramadan 1446" title="Privacy Policy">
      <ProseSection heading="In short">
        <p>Furqan Ramadan Coach has no accounts, no sign-in, no analytics, no advertising trackers, and no AI features. You use it as a guest.</p>
      </ProseSection>
      <ProseSection heading="Your learning progress">
        <p>Your Understanding and Memorization marks, and whether you have finished the introduction or mastery checkpoint, are saved only in your browser's localStorage on this device. They are never sent to our server.</p>
        <p>You can erase them at any time from Settings → Reset learning progress, or by clearing your browser's site data.</p>
      </ProseSection>
      <ProseSection heading="Quranic content">
        <p>Quranic text, translation, tafsir, and recitation links are fetched by our backend from the Quran Foundation Content API. Your browser talks only to our server for this; API credentials stay on the server and are never exposed to you.</p>
        <p>Recitation audio streams from the audio address returned by the Quran Foundation. As with any web request, that host may see your IP address and basic request details.</p>
      </ProseSection>
      <ProseSection heading="Server logs">
        <p>Like most web services, our hosting infrastructure may keep short-lived technical logs (such as request time and status) for reliability. These are not linked to any identity because none is collected.</p>
      </ProseSection>
      <ProseSection heading="Children">
        <p>The app collects no personal information, so it is suitable for families learning together.</p>
      </ProseSection>
      <ProseSection heading="Changes">
        <p>If the app ever adds accounts or syncing, this policy will be updated before those features go live.</p>
      </ProseSection>
    </PageFrame>
  );
}
