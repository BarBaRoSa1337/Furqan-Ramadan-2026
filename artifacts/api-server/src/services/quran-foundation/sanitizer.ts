const HTML_ENTITY_MAP: Record<string, string> = {
  "&amp;": "&",
  "&lt;": "<",
  "&gt;": ">",
  "&quot;": '"',
  "&#39;": "'",
  "&apos;": "'",
  "&nbsp;": " ",
  "&mdash;": "\u2014",
  "&ndash;": "\u2013",
  "&lsquo;": "\u2018",
  "&rsquo;": "\u2019",
  "&ldquo;": "\u201C",
  "&rdquo;": "\u201D",
};

function decodeHtmlEntities(input: string): string {
  return input
    .replace(
      /&(?:amp|lt|gt|quot|#39|apos|nbsp|mdash|ndash|lsquo|rsquo|ldquo|rdquo);/gi,
      (entity) => HTML_ENTITY_MAP[entity.toLowerCase()] ?? entity,
    )
    .replace(/&#(\d+);/g, (_match, dec: string) => {
      const code = Number.parseInt(dec, 10);
      return Number.isFinite(code) ? String.fromCodePoint(code) : "";
    })
    .replace(/&#x([0-9a-f]+);/gi, (_match, hex: string) => {
      const code = Number.parseInt(hex, 16);
      return Number.isFinite(code) ? String.fromCodePoint(code) : "";
    });
}

/**
 * Safely sanitizes Quran Foundation provider HTML (translations and tafsir)
 * into clean plain text while preserving paragraph structure and removing
 * inline footnote markers, scripts, styles, and unsafe markup.
 */
export function sanitizeProviderHtml(rawHtml: string | null | undefined): string {
  if (!rawHtml) return "";

  let text = rawHtml;

  // Strip dangerous blocks completely including their contents
  text = text.replace(/<\s*(script|style|iframe|object|embed)[^>]*>[\s\S]*?<\s*\/\s*\1\s*>/gi, "");

  // Remove inline Quran Foundation footnote superscripts like <sup foot_note=195932>1</sup>
  text = text.replace(/<sup\b[^>]*>[\s\S]*?<\/sup>/gi, "");

  // Convert block boundaries and line breaks into newlines
  text = text.replace(/<br\s*\/?>/gi, "\n");
  text = text.replace(/<\/(p|div|h[1-6]|li|blockquote)>/gi, "\n\n");

  // Strip all remaining HTML tags
  text = text.replace(/<[^>]+>/g, "");

  // Decode safe HTML entities
  text = decodeHtmlEntities(text);

  // Normalize horizontal whitespace while keeping paragraph breaks
  text = text
    .replace(/\r\n?/g, "\n")
    .split("\n")
    .map((line) => line.replace(/[ \t]+/g, " ").trim())
    .join("\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();

  return text;
}
