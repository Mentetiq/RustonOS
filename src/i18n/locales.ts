export type Direction = "ltr" | "rtl";

export type LocaleInfo = {
  code: string;
  native: string;
  english: string;
  dir: Direction;
  intl: string;
  speech: string;
};

/** English is the default and always listed first; Russian remains the source language. */
export const LOCALES: LocaleInfo[] = [
  { code: "en", native: "English", english: "English", dir: "ltr", intl: "en-US", speech: "en-US" },
  { code: "ru", native: "Русский", english: "Russian", dir: "ltr", intl: "ru-RU", speech: "ru-RU" },
  { code: "de", native: "Deutsch", english: "German", dir: "ltr", intl: "de-DE", speech: "de-DE" },
  { code: "fr", native: "Français", english: "French", dir: "ltr", intl: "fr-FR", speech: "fr-FR" },
  { code: "es", native: "Español", english: "Spanish", dir: "ltr", intl: "es-ES", speech: "es-ES" },
  { code: "pt-BR", native: "Português (Brasil)", english: "Portuguese (Brazil)", dir: "ltr", intl: "pt-BR", speech: "pt-BR" },
  { code: "pl", native: "Polski", english: "Polish", dir: "ltr", intl: "pl-PL", speech: "pl-PL" },
  { code: "tr", native: "Türkçe", english: "Turkish", dir: "ltr", intl: "tr-TR", speech: "tr-TR" },
  { code: "zh-CN", native: "简体中文", english: "Chinese (Simplified)", dir: "ltr", intl: "zh-CN", speech: "zh-CN" },
  { code: "ja-JP", native: "日本語", english: "Japanese", dir: "ltr", intl: "ja-JP", speech: "ja-JP" },
  { code: "ar", native: "العربية", english: "Arabic", dir: "rtl", intl: "ar-SA", speech: "ar-SA" },
];

export const DEFAULT_LOCALE = "en";
export const FALLBACK_LOCALE = "en";

export type Locale = (typeof LOCALES)[number]["code"];

const CODES = new Set(LOCALES.map((l) => l.code));

export function isLocale(value: unknown): value is Locale {
  return typeof value === "string" && CODES.has(value);
}

export function localeInfo(code: string): LocaleInfo {
  return (
    LOCALES.find((l) => l.code === code) ??
    LOCALES.find((l) => l.code === DEFAULT_LOCALE) ??
    LOCALES[0]
  );
}

/** Resolve a browser language tag (ru, en-GB, pt, zh-Hans-CN…) to a supported locale. */
export function matchLocale(tag: string): Locale | null {
  if (!tag) return null;
  const lower = tag.toLowerCase().replace("_", "-");
  const exact = LOCALES.find((l) => l.code.toLowerCase() === lower);
  if (exact) return exact.code as Locale;
  const base = lower.split("-")[0];
  const byBase: Record<string, Locale> = {
    ru: "ru",
    en: "en",
    de: "de",
    fr: "fr",
    es: "es",
    pt: "pt-BR",
    pl: "pl",
    tr: "tr",
    zh: "zh-CN",
    ja: "ja-JP",
    ar: "ar",
  };
  return byBase[base] ?? null;
}

/**
 * Fresh installs always start in English (the standard system language), even
 * when the browser reports another language. Pass explicit language tags only
 * when a caller really wants to map them (e.g. a saved preference migration).
 */
export function detectLocale(languages?: readonly string[]): Locale {
  for (const tag of languages ?? []) {
    const matched = matchLocale(tag);
    if (matched) return matched;
  }
  return DEFAULT_LOCALE;
}
