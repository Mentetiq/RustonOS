import {
  Compass,
  Terminal,
  CodeXml,
  Music2,
  Settings,
  ShoppingBag,
  Calculator,
  Clock,
  Activity,
  Image,
  CalendarDays,
  Search,
  Download,
  Clapperboard,
  Palette,
  ClipboardList,
  LockKeyhole,
  Package,
  Camera,
} from "lucide-react";
import catalogData from "../apps/catalog.json";

type RawCatalogApp = { id: string; name: string };

/**
 * Display names for every app. Real catalog apps come from apps/catalog.json
 * and keep their upstream names; only our own system components are renamed.
 * Legacy ids stay in the map so old saved windows/localStorage never crash.
 */
const capFirst = (s: string) => (s ? s[0].toUpperCase() + s.slice(1) : s);

const catalogNames: Record<string, string> = Object.fromEntries(
  (catalogData as { apps: RawCatalogApp[] }).apps.map((a) => [a.id, capFirst(a.name)]),
);

export const catalogIds: string[] = Object.keys(catalogNames);

const legacyNames: Record<string, string> = {
  rustyard: "Rustyard",
  settings: "Settings",
  clock: "Clock",
  qwark: "Qwark",
  rustyfiles: "Rustyfiles",
  files: "Rustic Files",
  browser: "Rustic Browser",
  terminal: "Rustic Terminal",
  ai: "Rustic AI",
  code: "Rustic Code",
  notes: "Rustic Notes",
  store: "Rustyard",
  calculator: "Калькулятор",
  monitor: "Rustic Monitor",
  gallery: "Rustic Gallery",
  calendar: "Календарь",
  media: "Rustic Media",
  paint: "Rustic Paint",
  clipboard: "Clipboard",
  vault: "Rustic Vault",
  archive: "Archive",
  screenshot: "Screenshot",
  search: "Поиск",
  zip: "Скачать ZIP",
};

export const names: Record<string, string> = {
  ...catalogNames,
  ...legacyNames,
};

export type Id = string;
export const ids = Object.keys(names) as Id[];

export function Star() {
  return (
    <svg viewBox="0 0 72 66" width="100%" height="100%" aria-hidden>
      <defs>
        <linearGradient id="shine" x2=".75" y2="1">
          <stop stopColor="#ffe5a6" />
          <stop offset=".52" stopColor="#ffa571" />
          <stop offset="1" stopColor="#ff633a" />
        </linearGradient>
      </defs>
      <g fill="url(#shine)">
        <path d="M31 7 Q33 7 34 12 C38 28 41 30 55 34 Q62 36 55 38 C40 42 38 45 34 60 Q32 68 30 60 C26 45 23 42 8 38 Q1 36 8 34 C23 30 26 27 30 11 Q30 8 31 7" />
        <path d="M57 0Q59 11 70 13Q59 15 57 26Q55 15 44 13Q55 11 57 0M59 44Q60 51 68 53Q60 54 59 62Q57 54 50 53Q57 51 59 44" />
      </g>
    </svg>
  );
}
export function Crab() {
  return (
    <svg width="27" height="24" viewBox="-3 -1 38 28" fill="currentColor">
      <path d="M6 13Q7 6 16 6T26 13L31 17L31 21L26 17L29 23L26 23L22 18L23 24H20L18 19H14L12 24H9L10 18L6 23H3L6 17L1 21V17Z" />
      <path d="M9 13Q-2 11 3 1L5 6L10 4L7 9L11 10M23 13Q34 11 29 1L27 6L22 4L25 9L21 10" />
      <circle cx="12.5" cy="12" r="1.6" fill="#33252a" />
      <circle cx="19.5" cy="12" r="1.6" fill="#33252a" />
    </svg>
  );
}
export function Folder({ home = false }: { home?: boolean }) {
  return (
    <svg viewBox="0 0 56 52" width="100%" height="100%">
      <defs>
        <linearGradient id="front" x2="0" y2="1">
          <stop stopColor="#89daff" />
          <stop offset="1" stopColor="#2885ee" />
        </linearGradient>
      </defs>
      <path fill="#2380df" d="M2 43V10Q2 5 7 5H20L26 10H49Q54 10 54 15V43Z" />
      <rect x="5" y="13" width="46" height="25" rx="3" fill="#d5f4ff" />
      <rect x="2" y="16" width="52" height="32" rx="5" fill="url(#front)" />
      {home && (
        <path
          fill="#fff"
          opacity=".9"
          d="M17 31L28 21L39 31H36V41H30V34H26V41H20V31Z"
        />
      )}
    </svg>
  );
}
const designs: Record<string, readonly [typeof Compass, string]> = {
  files: [Compass, "#58e4ff,#0755ee"],
  browser: [Compass, "#58e4ff,#0755ee"],
  terminal: [Terminal, "#444652,#101017"],
  code: [CodeXml, "#52acff,#2551d4"],
  music: [Music2, "#ff8492,#ec144b"],
  settings: [Settings, "#b6bdc8,#505769"],
  store: [ShoppingBag, "#ffbd58,#fa5121"],
  calculator: [Calculator, "#565663,#111"],
  clock: [Clock, "#777,#212330"],
  monitor: [Activity, "#54dfa4,#066760"],
  gallery: [Image, "#ff9e7d,#bd3289"],
  calendar: [CalendarDays, "#fd928e,#e83232"],
  media: [Clapperboard, "#ff9a6a,#e23d62"],
  paint: [Palette, "#ff8fd4,#7a3fe0"],
  clipboard: [ClipboardList, "#93c5fd,#3558d4"],
  vault: [LockKeyhole, "#f5cb63,#a15c16"],
  archive: [Package, "#c6a37a,#7a4e2a"],
  screenshot: [Camera, "#b7f06b,#3f8a2a"],
  argus: [Activity, "#4cc2ff,#1f2228"],
  prism: [Download, "#8f8cff,#3b2bd6"],
  rustyfiles: [Activity, "#ffb347,#1f2228"],
  zip: [Download, "#7a9eff,#5758ed"],
  search: [Search, "#b0bcce,#353745"],
};

const catalogLogo = new Set(catalogIds);

/** Upstream logos that were sourced as SVG (vector). */
const SVG_LOGOS = new Set([
  "argus",
  "wezterm",
  "clock",
  "apexshot",
  "blue-recorder",
  "lapce",
  "prism",
  "rustdesk",
  "rustontun",
  "theta",
  "ferrokey",
  "fontcraft",
]);

/** Real catalog apps use their upstream logos from public/settings/assets/logos. */
export function catalogLogoUrl(id: string): string | null {
  if (!catalogLogo.has(id)) return null;
  return `./settings/assets/logos/${id}.${SVG_LOGOS.has(id) ? "svg" : "png"}`;
}

const brandIcons: Partial<Record<Id, string>> = {
  argus: "./apps/argus-48.svg",
  prism: "./apps/prism.png",
  rustyfiles: "./apps/rustyfiles.png",
};

export function Icon({ id }: { id: Id | "menu" }) {
  const logo = id !== "menu" ? catalogLogoUrl(id) : null;
  if (logo)
    return (
      <span className="tile brandTile">
        <img src={logo} alt="" draggable={false} />
      </span>
    );
  const src = id !== "menu" ? brandIcons[id] : undefined;
  if (src)
    return (
      <span className="tile brandTile">
        <img src={src} alt="" draggable={false} />
      </span>
    );
  if (id === "files")
    return (
      <span className="folder">
        <Folder />
      </span>
    );
  if (id === "ai" || id === "qwark")
    return <span className="tile aiIcon">{logo ? <img src={logo} alt="" /> : <Star />}</span>;
  if (id === "menu")
    return (
      <span className="tile gridIcon">
        {Array.from({ length: 9 }, (_, i) => (
          <i key={i} />
        ))}
      </span>
    );
  if (id === "notes") return <span className="tile paper" />;
  const design = designs[id];
  if (!design) return <span className="tile" />;
  const [I, color] = design;
  return (
    <span className="tile" style={{ background: `linear-gradient(${color})` }}>
      <I
        size="72%"
        strokeWidth={id === "browser" ? 1.5 : 2.3}
        fill={id === "music" ? "white" : "none"}
      />
    </span>
  );
}
