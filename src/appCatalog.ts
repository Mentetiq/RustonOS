import catalogData from "../apps/catalog.json";
import type { Id } from "./icons";

export type AppCategory = "system" | "work" | "create" | "network";

export type CatalogRecipe = {
  kind?: string;
  packages?: string[];
  id?: string;
  crate?: string;
} | null;

export type CatalogApp = {
  /** Catalog number from apps/catalog.json (1..73). */
  n: number;
  id: Id;
  name: string;
  category: AppCategory;
  /** Locked core: always installed, cannot be disabled or removed. */
  core: boolean;
  /** Short kind/category line shown in onboarding. */
  desc: string;
  /** Raw note from apps/catalog.json (Russian). */
  note: string;
  kind: string;
  url: string | null;
  license: string;
  cmd: string | null;
  recipe: CatalogRecipe;
  selectable: boolean;
};

type RawApp = {
  n: number;
  id: string;
  name: string;
  url: string | null;
  slot?: string | null;
  category: string;
  license: string;
  kind: string;
  recipe: CatalogRecipe;
  cmd: string | null;
  note: string;
};

const RAW = (catalogData as { apps: RawApp[] }).apps;

/** Core of RustonOS: locked, always installed, cannot be toggled off. */
export const CORE_IDS: Id[] = ["settings", "rustyfiles", "rustyard"];

/** Catalog apps that have a real embedded web build in this prototype. */
export const EMBEDDED_IDS = new Set<Id>([
  "settings",
  "rustyfiles",
  "rustyard",
  "argus",
  "prism",
  "clock",
  "qwark",
]);

/** Apps that are only shown in Store, not offered as desktop apps in Welcome. */
const NOT_SELECTABLE = new Set(["welcome"]);

/**
 * Catalog entries that are real desktop apps (or our own GitHub projects).
 * Libraries, servers and pure references stay in the Store catalog only.
 */
const SELECTABLE_KINDS = new Set(["app", "suite", "own"]);

const CATEGORY_MAP: Record<string, AppCategory> = {
  Система: "system",
  Обслуживание: "system",
  Доступность: "system",
  Библиотеки: "system",
  ИИ: "work",
  Разработка: "work",
  "Рабочий стол": "work",
  "Творчество и офис": "create",
  Творчество: "create",
  Медиа: "create",
  Сеть: "network",
  Безопасность: "network",
};

const KIND_LABEL: Record<string, string> = {
  own: "Наш проект на GitHub",
  suite: "Набор приложений с GitHub",
  app: "Приложение с GitHub",
  reference: "Приложение с GitHub",
};

const DISPLAY_NAME: Record<string, string> = {
  rustyard: "Rustyard",
  settings: "Settings",
  clock: "Clock",
  rustyfiles: "rustyfiles",
};

function categoryOf(raw: RawApp): AppCategory {
  if (CORE_IDS.includes(raw.id)) return "system";
  return CATEGORY_MAP[raw.category] ?? "system";
}

export const CATALOG: CatalogApp[] = RAW.filter(
  (a) =>
    (SELECTABLE_KINDS.has(a.kind) || a.id === "argus") &&
    !NOT_SELECTABLE.has(a.id),
).map((a) => ({
  n: a.n,
  id: a.id,
  name: DISPLAY_NAME[a.id] ?? a.name,
  category: categoryOf(a),
  core: CORE_IDS.includes(a.id),
  desc: CORE_IDS.includes(a.id) ? "Системный компонент RustonOS" : (KIND_LABEL[a.kind] ?? "Приложение с GitHub"),
  note: a.note,
  kind: a.kind,
  url: a.url,
  license: a.license,
  cmd: a.cmd,
  recipe: a.recipe,
  selectable: !CORE_IDS.includes(a.id),
}));

export const CATALOG_IDS: Id[] = CATALOG.map((a) => a.id);

export const CATALOG_BY_ID: Record<string, CatalogApp> = Object.fromEntries(
  CATALOG.map((a) => [a.id, a]),
);

export const CATEGORIES: { id: AppCategory; label: string }[] = [
  { id: "system", label: "Система" },
  { id: "work", label: "Работа и учёба" },
  { id: "create", label: "Творчество и медиа" },
  { id: "network", label: "Сеть" },
];

export type PresetId = "minimal" | "comfort" | "all";

export const PRESETS: { id: PresetId; label: string; hint: string }[] = [
  { id: "minimal", label: "Минимум", hint: "Только самое нужное" },
  { id: "comfort", label: "Комфорт", hint: "Работа, творчество и помощник" },
  { id: "all", label: "Всё", hint: "Все приложения" },
];

function ordered(ids: string[]): Id[] {
  const picked = new Set(ids);
  return CATALOG_IDS.filter((id) => picked.has(id));
}

const MINIMAL = ordered([
  ...CORE_IDS,
  "firefox",
  "wezterm",
]);

const COMFORT = ordered([
  ...MINIMAL,
  "qwark",
  "rscode",
  "prism",
  "clock",
  "skykeep",
  "kalker",
  "rusty-painter",
  "apexshot",
]);

export const PRESET_APPS: Record<PresetId, Id[]> = {
  minimal: MINIMAL,
  comfort: COMFORT,
  all: [...CATALOG_IDS],
};

/** Legacy saved ids from the old built-in mock apps (dropped). */
const LEGACY_IDS = new Set([
  "files",
  "browser",
  "terminal",
  "ai",
  "code",
  "notes",
  "monitor",
  "calendar",
  "calculator",
  "archive",
  "clipboard",
  "vault",
  "screenshot",
  "music",
  "gallery",
  "media",
  "paint",
  "store",
]);

/** Keep order stable, drop unknown/legacy ids and always include the core apps. */
export function normalizeInstalled(value: unknown, fallback: Id[] = PRESET_APPS.comfort): Id[] {
  const known = new Set<Id>(CATALOG_IDS);
  const picked = new Set<Id>();
  if (Array.isArray(value)) {
    for (const item of value) {
      if (typeof item === "string" && known.has(item as Id) && !LEGACY_IDS.has(item)) {
        picked.add(item as Id);
      }
    }
  } else {
    fallback.forEach((id) => picked.add(id));
  }
  CORE_IDS.forEach((id) => picked.add(id));
  return CATALOG_IDS.filter((id) => picked.has(id));
}

export function matchPreset(installed: Id[]): PresetId | "custom" {
  for (const preset of PRESETS) {
    const list = PRESET_APPS[preset.id];
    if (list.length === installed.length && list.every((id) => installed.includes(id))) {
      return preset.id;
    }
  }
  return "custom";
}

export function isCatalogApp(id: string): id is Id {
  return (CATALOG_IDS as string[]).includes(id);
}

export function isCoreApp(id: string): boolean {
  return CORE_IDS.includes(id);
}
