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
  /** Russian description (from apps/catalog.json). */
  desc: string;
  /** English description shown in non-Russian locales. */
  descEn: string;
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

const DISPLAY_NAME: Record<string, string> = {
  rustyard: "Rustyard",
  settings: "Settings",
  clock: "Clock",
  rustyfiles: "Rustyfiles",
};

const capFirst = (s: string) => (s ? s[0].toUpperCase() + s.slice(1) : s);

/** Short Russian descriptions shown in the Russian UI. */
export const DESC_RU: Record<string, string> = {
  rustyfiles: "Файловый менеджер с предпросмотром изображений, вкладками и просмотром архивов",
  wezterm: "Терминал с GPU-ускорением и мультиплексором",
  firefox: "Веб-браузер (Firefox ESR из пакетов Debian)",
  qwark: "Локальный ИИ-ассистент с командами и поддержкой Ollama",
  zed: "Быстрый совместный редактор кода",
  rscode: "Альтернатива VS Code на Rust",
  lapce: "Быстрый редактор кода с удалённой разработкой",
  rustyard: "Магазин и пакетный менеджер Rustyard для Rust-приложений",
  settings: "Настройки системы: вид, язык, док и приложения",
  argus: "Диспетчер задач и монитор системы (референс для нашего Monitor)",
  ruffle: "Плеер Flash- и SWF-контента",
  "music-cli": "Терминальный Hi-Res музыкальный плеер на Rust",
  "rusty-painter": "Рисование: кисти, слои и холст",
  pixelorama: "Редактор пиксель-арта и анимации (Godot/GDScript)",
  clipcat: "Менеджер буфера обмена с историей и лаунчером",
  apexshot: "Скриншоты, запись экрана, аннотации, OCR и QR",
  skim: "Нечёткий поиск и интерактивный фильтр в терминале",
  rofi: "Лаунчер приложений и переключатель окон",
  skykeep: "Клиент iCloud: заметки, напоминания, календарь, контакты, диск и фото",
  clock: "Часы, таймер, секундомер и будильники с часовыми поясами",
  kalker: "Научный калькулятор с комплексными числами и единицами",
  "blue-recorder": "Запись экрана со звуком и выбором области",
  "pop-os-upgrade": "Помощник обновления системы RustonOS",
  rusnapshot: "Менеджер снимков и восстановления для Linux",
  timeshift: "Точки восстановления и снимки системы",
  smartmontools: "Диагностика дисков и мониторинг SMART",
  theta: "ИИ-агент для кода, встраивается в редактор (в работе)",
  rustontun: "VPN, прокси и туннели на Rust (в работе)",
  prism: "Менеджер загрузок с паузой, продолжением и историей",
  artcraft: "Набор из 17 творческих приложений и Studio на Rust",
  fontcraft: "Редактор шрифтов и дизайн типографики",
  photocraft: "Слоистый редактор изображений и ретушь фото",
  vectorcraft: "Редактор векторной графики",
  filmcraft: "Видеоредактор и композитинг",
  lightcraft: "Цветокоррекция и работа со светом",
  pdfcraft: "Просмотр, редактирование и инструменты для PDF",
  effectcraft: "Визуальные эффекты и моушн-дизайн",
  designcraft: "Вёрстка и дизайн интерфейсов",
  anicraft: "2D-анимация и покадровый редактор",
  texturecraft: "Рисование текстур для 3D-ассетов",
  materialcraft: "Процедурные материалы в нодовом редакторе",
  wordcraft: "Текстовый процессор и документы",
  gridcraft: "Таблицы и анализ данных",
  deckcraft: "Презентации и слайд-редактор",
  cadcraft: "САПР и техническое черчение",
  soundcraft: "Цифровая звуковая станция и аудиоредактор",
  figcraft: "Схемы, диаграммы и блок-схемы",
  typst: "Система вёрстки и компилятор PDF",
  "clash-verge-rev": "Прокси-клиент с профилями и правилами (ядро Mihomo)",
  yoinks: "Скачивание видео и медиа из терминала",
  "rustic-backup": "Шифрованные дедуплицированные бэкапы",
  rustyrar: "Менеджер RAR- и ZIP-архивов на Rust",
  rustdesk: "Удалённый доступ и рабочий стол",
  odilia: "Экранный диктор для Linux",
  ferrokey: "Экранная клавиатура с настраиваемой раскладкой",
};

/** Short English descriptions (other locales fall back to English). */
export const DESC_EN: Record<string, string> = {
  rustyfiles: "File manager with image previews, tabs and archive browsing",
  wezterm: "GPU-accelerated terminal emulator and multiplexer",
  firefox: "Web browser from Debian packages (Firefox ESR)",
  qwark: "Local AI assistant with commands and Ollama support",
  zed: "High-performance collaborative code editor",
  rscode: "VS Code alternative written in Rust",
  lapce: "Fast code editor with remote development",
  rustyard: "Rustyard Store: Rust app catalog and package manager",
  settings: "System settings: appearance, language, dock and apps",
  argus: "Task manager and system monitor (Windows release; ideas for our Monitor)",
  ruffle: "Flash and SWF content player",
  "music-cli": "Hi-Res terminal music player written in Rust",
  "rusty-painter": "Drawing and painting app with brushes, layers and canvas",
  pixelorama: "Pixel-art sprite editor and animation tool (Godot/GDScript)",
  clipcat: "Clipboard manager with history and launcher",
  apexshot: "Screenshots, screen recording, annotations, OCR and QR",
  skim: "Fuzzy finder and interactive filter for the terminal",
  rofi: "Application launcher and window switcher",
  skykeep: "iCloud client: Notes, Reminders, Calendar, Contacts, Drive and Photos",
  clock: "Clock, timer, stopwatch and alarms with time zones",
  kalker: "Scientific calculator with complex numbers and units",
  "blue-recorder": "Screen recorder with audio and region capture",
  "pop-os-upgrade": "System upgrade helper for RustonOS",
  rusnapshot: "Snapshot and recovery manager for Linux",
  timeshift: "System restore points and snapshot manager",
  smartmontools: "Disk health and SMART monitoring tools",
  theta: "AI coding agent that works inside the editor (in progress)",
  rustontun: "Native VPN, proxy and tunnel client (in progress)",
  prism: "Download manager with pause, resume and download history",
  artcraft: "Native creative suite written in Rust: seventeen Craft apps and Studio",
  fontcraft: "Font editor and type design tool",
  photocraft: "Layered image editor and photo retouching",
  vectorcraft: "Vector graphics editor",
  filmcraft: "Video editor and compositor",
  lightcraft: "Color grading and lighting tools",
  pdfcraft: "PDF viewer, editor and document toolkit",
  effectcraft: "Visual effects and motion toolkit",
  designcraft: "Layout and UI design tool",
  anicraft: "2D animation and frame-by-frame editor",
  texturecraft: "Texture painting for 3D assets",
  materialcraft: "Node-based procedural material editor",
  wordcraft: "Word processor and document editor",
  gridcraft: "Spreadsheet and data analysis",
  deckcraft: "Presentation and slide editor",
  cadcraft: "CAD and technical drawing",
  soundcraft: "Digital audio workstation and audio editor",
  figcraft: "Diagrams, flowcharts and schematics",
  typst: "Typesetting system and PDF document compiler",
  "clash-verge-rev": "Proxy client with profiles and rules (Mihomo core)",
  yoinks: "Download videos and media from the terminal",
  "rustic-backup": "Encrypted, deduplicated backup tool",
  rustyrar: "RAR and ZIP archive manager written in Rust",
  rustdesk: "Remote desktop client and server",
  odilia: "Screen reader for Linux desktops",
  ferrokey: "On-screen keyboard with customizable layouts",
};

export function appDescription(app: CatalogApp, locale: string): string {
  return locale === "ru" ? app.desc : app.descEn;
}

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
  name: DISPLAY_NAME[a.id] ?? capFirst(a.name),
  category: categoryOf(a),
  core: CORE_IDS.includes(a.id),
  desc: DESC_RU[a.id] ?? a.note,
  descEn: DESC_EN[a.id] ?? a.note,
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
