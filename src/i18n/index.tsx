import {
  createContext,
  useContext,
  useLayoutEffect,
  useMemo,
  type ReactNode,
} from "react";
import { localeInfo, type Locale, type LocaleInfo } from "./locales";
import { names as appSourceNames, ids as allIds, type Id } from "../icons";
import ru from "./messages/ru";
import en from "./messages/en";
import de from "./messages/de";
import deApps from "./messages/de-apps";
import fr from "./messages/fr";
import frApps from "./messages/fr-apps";
import es from "./messages/es";
import esApps from "./messages/es-apps";
import ptBR from "./messages/pt-BR";
import ptBRApps from "./messages/pt-BR-apps";
import pl from "./messages/pl";
import plApps from "./messages/pl-apps";
import tr from "./messages/tr";
import trApps from "./messages/tr-apps";
import zhCN from "./messages/zh-CN";
import zhCNApps from "./messages/zh-CN-apps";
import jaJP from "./messages/ja-JP";
import jaJPApps from "./messages/ja-JP-apps";
import ar from "./messages/ar";
import arApps from "./messages/ar-apps";

export type Dict = Record<string, string>;
export type Vars = Record<string, string | number>;

const DICTS: Record<string, Dict> = {
  ru,
  en,
  de: { ...de, ...deApps },
  fr: { ...fr, ...frApps },
  es: { ...es, ...esApps },
  "pt-BR": { ...ptBR, ...ptBRApps },
  pl: { ...pl, ...plApps },
  tr: { ...tr, ...trApps },
  "zh-CN": { ...zhCN, ...zhCNApps },
  "ja-JP": { ...jaJP, ...jaJPApps },
  ar: { ...ar, ...arApps },
};

/** Translate a source (Russian) string. Falls back to English, then to the source. */
export function translate(locale: string, key: string, vars?: Vars): string {
  // Russian is the source language: a missing override means the key itself is the copy.
  const raw =
    locale === "ru"
      ? (ru[key] ?? key)
      : (DICTS[locale]?.[key] ?? en[key] ?? key);
  if (!vars) return raw;
  return raw.replace(/\{(\w+)\}/g, (_, name: string) =>
    vars[name] === undefined ? `{${name}}` : String(vars[name]),
  );
}

export type I18n = {
  locale: Locale;
  info: LocaleInfo;
  dir: "ltr" | "rtl";
  t: (key: string, vars?: Vars) => string;
  appNames: Record<Id, string>;
  formatDate: (value: Date | string | number, opts?: Intl.DateTimeFormatOptions) => string;
  formatTime: (value: Date | string | number, opts?: Intl.DateTimeFormatOptions) => string;
  formatNumber: (value: number, opts?: Intl.NumberFormatOptions) => string;
};

const I18nContext = createContext<I18n | null>(null);

// Utilities outside React (fmtSize, fmtDuration) read the active locale from here.
let activeIntl = "en-US";
let activeLocale = "en";

export function activeIntlLocale() {
  return activeIntl;
}

export function activeLanguage() {
  return activeLocale;
}

export function I18nProvider({ locale, children }: { locale: Locale; children: ReactNode }) {
  const value = useMemo<I18n>(() => {
    const info = localeInfo(locale);
    activeIntl = info.intl;
    activeLocale = info.code;
    const t = (key: string, vars?: Vars) => translate(info.code, key, vars);
    const appNames = Object.fromEntries(
      allIds.map((id) => [id, t(appSourceNames[id])]),
    ) as Record<Id, string>;
    const formatDate = (v: Date | string | number, opts?: Intl.DateTimeFormatOptions) =>
      new Intl.DateTimeFormat(info.intl, opts).format(new Date(v));
    const formatTime = (v: Date | string | number, opts?: Intl.DateTimeFormatOptions) =>
      new Intl.DateTimeFormat(info.intl, opts).format(new Date(v));
    const formatNumber = (v: number, opts?: Intl.NumberFormatOptions) =>
      new Intl.NumberFormat(info.intl, opts).format(v);
    return {
      locale: info.code as Locale,
      info,
      dir: info.dir,
      t,
      appNames,
      formatDate,
      formatTime,
      formatNumber,
    };
  }, [locale]);

  useLayoutEffect(() => {
    const root = document.documentElement;
    root.lang = value.locale;
    root.dir = value.dir;
    root.dataset.locale = value.locale;
    document.title = value.t("RustonOS — Рабочий стол");
  }, [value]);

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n(): I18n {
  const ctx = useContext(I18nContext);
  if (!ctx) throw new Error("useI18n must be used inside I18nProvider");
  return ctx;
}

export function useT() {
  return useI18n().t;
}

/** Format a size for the current UI language. Kept here so every app shares it. */
export function formatBytes(bytes: number, locale = activeIntl): string {
  const units = ["B", "KB", "MB", "GB", "TB"];
  let value = Math.max(0, Number.isFinite(bytes) ? bytes : 0);
  let unit = 0;
  while (value >= 1024 && unit < units.length - 1) {
    value /= 1024;
    unit++;
  }
  const digits = unit === 0 || value >= 100 ? 0 : 1;
  const num = new Intl.NumberFormat(locale, {
    maximumFractionDigits: digits,
    minimumFractionDigits: value < 10 && unit > 0 ? digits : 0,
  }).format(value);
  return `${num} ${units[unit]}`;
}

export { LOCALES, localeInfo, detectLocale, matchLocale, isLocale } from "./locales";
export type { Locale, LocaleInfo } from "./locales";
