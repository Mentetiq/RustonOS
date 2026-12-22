/**
 * Клиент открытого каталога Rustyard (https://rustyard.store).
 * REST API: https://api.rustyard.store (CORS открыт, ключ не нужен, лимит 60 запросов/мин).
 * Если API недоступен, используются кэш в localStorage и офлайн-снимок каталога.
 */
import { RY_FALLBACK_DETAILS, RY_FALLBACK_POPULAR } from "./rustyardFallback";
import { activeIntlLocale, activeLanguage, translate } from "./i18n";

export const RY_API = "https://api.rustyard.store";
export const RY_SITE = "https://rustyard.store";
export const RY_REPO = "https://github.com/rustyardorg/rustyard";

export type RyOs = "windows" | "macos" | "linux";
export type RyRelation = "direct" | "partial";

export type RyReplace = {
  name: string;
  id: string | null;
  relation: RyRelation;
  notes: string | null;
  compared_on: RyOs | null;
  checked: string | null;
};

export type RyApp = {
  id: string;
  name: string;
  kind: "application" | "library" | "framework" | string;
  gui: boolean;
  description: string;
  category: string | null;
  replaces: RyReplace[];
  platforms: RyOs[];
  latest_version: string | null;
  released_at: string | null;
  stars: number;
  license: string | null;
  rust_percent: number;
  partly_rust: boolean;
  unofficial: string | null;
  new_project: boolean;
  archived: boolean;
  repository: string;
  homepage: string | null;
  packages: Record<string, string>;
  page: string;
  install: string;
  alternative_to?: { name: string; relation: RyRelation } | null;
};

export type RyFile = { name: string; url: string; size: number; sha256: string | null };
export type RyTest = {
  platform: string;
  os: RyOs;
  arch: string;
  version: string;
  outcome: string;
  tested_at: string;
  detail?: string | null;
};
export type RyAppDetail = RyApp & {
  binaries: string[];
  files: RyFile[];
  tested: RyTest[];
};
export type RyCategory = { id: string; apps: number };

/** Приложения из Rustyard, для которых в RustonOS есть встроенная веб-версия. */
export const RY_BUILTIN: Record<string, { logo: string }> = {
  argus: { logo: "./apps/argus-48.svg" },
  prism: { logo: "./apps/prism.png" },
  rustyfiles: { logo: "./apps/rustyfiles.png" },
};

export const RY_OS_LABEL: Record<RyOs, string> = {
  windows: "Windows",
  macos: "macOS",
  linux: "Linux",
};

export const RY_CATEGORY_LABEL: Record<string, string> = {
  development: "Разработка",
  productivity: "Продуктивность",
  system: "Система",
  terminal: "Терминал",
  server: "Сервер",
  data: "Данные",
  social: "Соцсети",
  games: "Игры",
};

export const RY_CATEGORY_ORDER = [
  "development",
  "productivity",
  "system",
  "terminal",
  "server",
  "data",
  "social",
  "games",
];

const RY_CATEGORIES_FALLBACK: RyCategory[] = [
  { id: "development", apps: 170 },
  { id: "productivity", apps: 112 },
  { id: "system", apps: 50 },
  { id: "terminal", apps: 114 },
  { id: "server", apps: 48 },
  { id: "data", apps: 15 },
  { id: "social", apps: 8 },
  { id: "games", apps: 1 },
];

const CACHE_KEY = "rustic-rustyard-cache";
const TTL = 6 * 60 * 60 * 1000;

function loadCache(): Record<string, { at: number; data: unknown }> {
  try {
    const v = JSON.parse(localStorage.getItem(CACHE_KEY) || "{}");
    return v && typeof v === "object" ? v : {};
  } catch {
    return {};
  }
}
function putCache(url: string, data: unknown) {
  try {
    const c = loadCache();
    c[url] = { at: Date.now(), data };
    const keys = Object.keys(c);
    if (keys.length > 60) {
      keys
        .sort((a, b) => c[a].at - c[b].at)
        .slice(0, keys.length - 60)
        .forEach((k) => delete c[k]);
    }
    localStorage.setItem(CACHE_KEY, JSON.stringify(c));
  } catch {
    /* переполнение localStorage не критично */
  }
}
function getCache<T>(url: string, allowStale = false): T | null {
  try {
    const e = loadCache()[url];
    if (!e) return null;
    if (!allowStale && Date.now() - e.at > TTL) return null;
    return e.data as T;
  } catch {
    return null;
  }
}

async function ryFetch<T>(url: string): Promise<T> {
  const res = await fetch(url, {
    signal: AbortSignal.timeout(5000),
    headers: { Accept: "application/json" },
  });
  if (!res.ok) {
    let msg = "HTTP " + res.status;
    try {
      const j = await res.json();
      if (j && typeof j.error === "string") msg = j.error;
    } catch {
      /* ignore */
    }
    throw new Error(msg);
  }
  return (await res.json()) as T;
}

function osFilter(list: RyApp[], os?: string) {
  return os && ["windows", "macos", "linux"].includes(os)
    ? list.filter((a) => a.platforms.includes(os as RyOs))
    : list;
}

function fallbackAll(): RyApp[] {
  const map = new Map<string, RyApp>();
  for (const a of RY_FALLBACK_POPULAR) map.set(a.id, a);
  for (const d of Object.values(RY_FALLBACK_DETAILS)) map.set(d.id, d);
  return [...map.values()];
}

export async function rySearch(opts: {
  q?: string;
  os?: string;
  category?: string;
  limit?: number;
}): Promise<{ items: RyApp[]; offline: boolean }> {
  const params = new URLSearchParams();
  params.set("q", opts.q ?? "");
  if (opts.os) params.set("os", opts.os);
  if (opts.category) params.set("category", opts.category);
  params.set("limit", String(opts.limit ?? 24));
  const url = `${RY_API}/v1/search?${params.toString()}`;
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const data = await ryFetch<{ items: RyApp[] }>(url);
      if (!Array.isArray(data.items)) throw new Error("bad response");
      putCache(url, data);
      return { items: data.items, offline: false };
    } catch {
      if (attempt < 1) await new Promise((r) => setTimeout(r, 250));
    }
  }
  {
    const stale = getCache<{ items: RyApp[] }>(url, true);
    if (stale && Array.isArray(stale.items)) return { items: stale.items, offline: true };
    const tokens = (opts.q ?? "").toLowerCase().split(/\s+/).filter(Boolean);
    let items = fallbackAll();
    if (opts.category) items = items.filter((a) => a.category === opts.category);
    items = osFilter(items, opts.os);
    if (tokens.length)
      items = items.filter((a) => {
        const hay = (
          a.name +
          " " +
          a.id +
          " " +
          a.description +
          " " +
          a.replaces.map((r) => r.name).join(" ")
        ).toLowerCase();
        const compact = hay.replace(/\s+/g, "");
        return tokens.every(
          (t) => hay.includes(t) || compact.includes(t.replace(/\s+/g, "")),
        );
      });
    items = [...items].sort((a, b) => b.stars - a.stars).slice(0, opts.limit ?? 24);
    return { items, offline: true };
  }
}

export async function ryCategories(): Promise<{ items: RyCategory[]; offline: boolean }> {
  const url = `${RY_SITE}/api/v1/categories.json`;
  try {
    const data = await ryFetch<{ items: RyCategory[] }>(url);
    if (!Array.isArray(data.items)) throw new Error("bad response");
    putCache(url, data);
    const order = (id: string) => {
      const i = RY_CATEGORY_ORDER.indexOf(id);
      return i < 0 ? 99 : i;
    };
    return {
      items: [...data.items].sort((a, b) => order(a.id) - order(b.id)),
      offline: false,
    };
  } catch {
    const stale = getCache<{ items: RyCategory[] }>(url, true);
    return { items: stale?.items ?? RY_CATEGORIES_FALLBACK, offline: true };
  }
}

export async function ryApp(
  id: string,
  summary?: RyApp,
): Promise<{ app: RyAppDetail; offline: boolean }> {
  const url = `${RY_API}/v1/apps/${encodeURIComponent(id)}`;
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      const data = await ryFetch<RyAppDetail>(url);
      if (!data || data.id !== id) throw new Error("bad response");
      putCache(url, data);
      return { app: data, offline: false };
    } catch {
      if (attempt < 2) await new Promise((r) => setTimeout(r, 250));
    }
  }
  {
    const stale = getCache<RyAppDetail>(url, true);
    if (stale) return { app: stale, offline: true };
    const bundled = RY_FALLBACK_DETAILS[id];
    if (bundled) return { app: bundled, offline: true };
    const base = summary ?? fallbackAll().find((a) => a.id === id);
    if (base)
      return {
        app: { ...base, binaries: [], files: [], tested: [] },
        offline: true,
      };
    throw new Error("Приложение не найдено в офлайн-каталоге");
  }
}

/** Логотип: локальный для встроенных приложений, иначе аватар владельца репозитория на GitHub. */
export function ryLogo(app: Pick<RyApp, "id" | "repository">) {
  if (RY_BUILTIN[app.id]) return RY_BUILTIN[app.id].logo;
  const m = /github\.com\/([^/]+)\//.exec(app.repository || "");
  return m ? `https://github.com/${m[1]}.png?size=96` : "";
}

export function ryNumber(n: number) {
  const loc = activeIntlLocale();
  if (n >= 10000)
    return (
      new Intl.NumberFormat(loc, {
        maximumFractionDigits: n >= 100000 ? 0 : 1,
      }).format(n / 1000) +
      " " +
      translate(activeLanguage(), "тыс.")
    );
  return new Intl.NumberFormat(loc).format(n);
}

export function ryFileMatchesOs(name: string, os?: string) {
  if (!os || os === "all") return true;
  const n = name.toLowerCase();
  if (os === "windows") return /\.(exe|msi|zip)$/.test(n) || /win/.test(n);
  if (os === "macos") return /\.(dmg|pkg)$/.test(n) || /mac|darwin/.test(n);
  if (os === "linux") return /\.(appimage|deb|rpm|tar\.gz|tgz)$/.test(n) || /linux/.test(n);
  return true;
}
