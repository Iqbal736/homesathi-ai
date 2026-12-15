import { LanguageCode } from "./types";

const BASE_LANG: Record<LanguageCode, string> = {
  "en-IN": "en",
  "hi-IN": "hi",
  "bn-IN": "bn",
  "ta-IN": "ta",
  "te-IN": "te",
  "mr-IN": "mr",
  "gu-IN": "gu",
  "es-ES": "es",
  "ar-SA": "ar",
  "fr-FR": "fr",
};

export function getShortLang(code: LanguageCode): string {
  return BASE_LANG[code] || "en";
}

export async function translateText(
  text: string,
  targetLang: LanguageCode
): Promise<string> {
  const tl = getShortLang(targetLang);
  const trimmed = text.trim();
  if (!trimmed) return text;

  try {
    const res = await fetch(
      `https://translate.googleapis.com/translate_a/single?client=gtx&sl=auto&tl=${encodeURIComponent(
        tl
      )}&dt=t&q=${encodeURIComponent(trimmed)}`,
      { signal: AbortSignal.timeout(4500) }
    );
    if (!res.ok) return text;
    const data = await res.json();
    const translated = Array.isArray(data?.[0])
      ? data[0].map((chunk: unknown[]) => String(chunk?.[0] || "")).join("")
      : "";
    return translated.trim() || text;
  } catch {
    return text;
  }
}

export async function translateToEnglish(text: string): Promise<string> {
  const trimmed = text.trim();
  if (!trimmed) return text;
  // Skip network call if already pure ASCII
  if (/^[\x00-\x7F]+$/.test(trimmed)) return trimmed;
  return translateText(trimmed, "en-IN");
}

export async function translateArray(
  items: string[],
  targetLang: LanguageCode
): Promise<string[]> {
  if (getShortLang(targetLang) === "en" || items.length === 0) return items;
  const sep = "\n|||\n";
  const joined = items.join(sep);
  const translated = await translateText(joined, targetLang);
  const parts = translated.split(/\s*\|\|\|\s*/);
  if (parts.length === items.length) {
    return parts.map((p, idx) => p.trim() || items[idx]);
  }
  // Fallback: translate individually if delimiter count shifted
  return Promise.all(items.map((item) => translateText(item, targetLang)));
}
