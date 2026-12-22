import { ids, names, type Id } from "./icons";

export type AppCategory = "system" | "work" | "create" | "rustyard";

export type CatalogApp = {
  id: Id;
  category: AppCategory;
  core: boolean;
  desc: string;
};

/** All apps that can be selected during onboarding. `search` and `zip` are utilities, not apps. */
export const CATALOG: CatalogApp[] = [
  { id: "files", category: "system", core: true, desc: "Файлы, документы и корзина" },
  { id: "browser", category: "system", core: true, desc: "Интернет и стартовая страница Rustyard" },
  { id: "store", category: "system", core: true, desc: "Rustic Store × Rustyard: каталог приложений" },
  { id: "settings", category: "system", core: true, desc: "Персонализация, язык и набор приложений" },
  { id: "terminal", category: "system", core: false, desc: "Командная оболочка с базовыми командами" },
  { id: "monitor", category: "system", core: false, desc: "Открытые окна и сведения о системе" },
  { id: "ai", category: "work", core: false, desc: "Ассистент, команды и локальная Ollama" },
  { id: "code", category: "work", core: false, desc: "Редактор кода с подсветкой и экспортом" },
  { id: "notes", category: "work", core: false, desc: "Заметки и текстовые документы" },
  { id: "calendar", category: "work", core: false, desc: "Месяц, неделя и события" },
  { id: "calculator", category: "work", core: false, desc: "Быстрые вычисления" },
  { id: "clock", category: "system", core: true, desc: "Часы, таймер, секундомер и будильник" },
  { id: "archive", category: "work", core: false, desc: "ZIP-архивы: создать и открыть" },
  { id: "clipboard", category: "work", core: false, desc: "История буфера обмена" },
  { id: "vault", category: "work", core: false, desc: "Хранилище паролей с шифрованием" },
  { id: "screenshot", category: "work", core: false, desc: "Снимок и запись экрана" },
  { id: "music", category: "create", core: false, desc: "Музыкальный плеер с плейлистом" },
  { id: "gallery", category: "create", core: false, desc: "Обои и изображения" },
  { id: "media", category: "create", core: false, desc: "Видеоплеер с плейлистом" },
  { id: "paint", category: "create", core: false, desc: "Рисование на холсте и экспорт PNG" },
  { id: "argus", category: "rustyard", core: false, desc: "Диспетчер задач из Rustyard" },
  { id: "prism", category: "rustyard", core: false, desc: "Менеджер загрузок из Rustyard" },
  { id: "rustyfiles", category: "rustyard", core: false, desc: "Файловый менеджер из Rustyard" },
];

export const CATALOG_IDS = CATALOG.map((a) => a.id);
export const CORE_IDS: Id[] = CATALOG.filter((a) => a.core).map((a) => a.id);

export const CATEGORIES: { id: AppCategory; label: string }[] = [
  { id: "system", label: "Система" },
  { id: "work", label: "Работа и учёба" },
  { id: "create", label: "Творчество и медиа" },
  { id: "rustyard", label: "Rustyard" },
];

export type PresetId = "minimal" | "comfort" | "all";

export const PRESETS: { id: PresetId; label: string; hint: string }[] = [
  { id: "minimal", label: "Минимум", hint: "Только самое нужное" },
  { id: "comfort", label: "Комфорт", hint: "Работа, творчество и помощник" },
  { id: "all", label: "Всё", hint: "Все 23 приложения" },
];

const MINIMAL: Id[] = [
  "files",
  "browser",
  "store",
  "settings",
  "terminal",
  "notes",
  "calculator",
  "clock",
];

const COMFORT: Id[] = [
  ...MINIMAL,
  "ai",
  "code",
  "music",
  "gallery",
  "calendar",
  "monitor",
  "media",
];

export const PRESET_APPS: Record<PresetId, Id[]> = {
  minimal: MINIMAL,
  comfort: COMFORT,
  all: CATALOG_IDS,
};

/** Keep order stable, drop unknown ids and always include core apps. */
export function normalizeInstalled(value: unknown, fallback: Id[] = PRESET_APPS.comfort): Id[] {
  const known = new Set<Id>(CATALOG_IDS);
  const picked = new Set<Id>();
  if (Array.isArray(value)) {
    for (const item of value) {
      if (typeof item === "string" && known.has(item as Id)) picked.add(item as Id);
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

export { ids, names };
