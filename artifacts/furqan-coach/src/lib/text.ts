/** Converts API-provided HTML (footnote markers, paragraphs) to plain text without altering wording. */
export function htmlToText(html: string): string {
  if (typeof window === "undefined" || !html) return html ?? "";
  const doc = new DOMParser().parseFromString(html.replace(/<sup[^>]*>.*?<\/sup>/gi, ""), "text/html");
  return (doc.body.textContent ?? "").replace(/\s+\n/g, "\n").trim();
}
