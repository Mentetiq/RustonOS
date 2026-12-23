import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  Bell,
  Wifi,
  Volume2,
  VolumeX,
  BatteryFull,
  SlidersHorizontal,
  Settings as SettingsIcon,
  Minus,
  Square,
  X,
  Trash2,
  Search,
  Sun,
  Download,
  Check,
  Maximize,
  LayoutGrid,
  ChevronDown,
  WifiOff,
  BatteryLow,
  Minimize2,
  Power,
  Lock,
  LockOpen,
  BellOff,
  Moon,
  RotateCcw,
  PowerOff,
  ArrowUpCircle,
  CheckCircle2,
  MessageSquare,
  Phone,
  BellRing,
} from "lucide-react";
import { Icon, Star, Crab, type Id } from "./icons";
import { Content } from "./apps";
import { rememberClip } from "./clip";
import { I18nProvider, useI18n, type I18n } from "./i18n";
import {
  CATALOG,
  CATALOG_BY_ID,
  CATALOG_IDS,
  CATEGORIES,
  EMBEDDED_IDS,
  isCatalogApp,
  normalizeInstalled,
} from "./appCatalog";
import {
  defaultOptions,
  draftOf,
  normalizeOptions,
  type Options,
  type SetupDraft,
  type StartIcon,
  type WidgetsUi,
} from "./settings";
import Welcome from "./onboarding/Welcome";
import { CLOCK_ATTENTION_EVENT, ensureClockRuntime } from "./clock/runtime";
import "./shell.css";
import { NowContext } from "./now";
import {
  playNoticeSound,
  startRingtone,
  stopRingtone,
  unlockAudio,
  type SoundKind,
} from "./sound";
import { formatUptime, gbFromKb, powerAction, useSystemInfo, type PowerAction } from "./system";
import { useUpdates } from "./updates";

const keywords: Partial<Record<Id, string>> = {
  files: "файлы документы проводник",
  browser: "браузер интернет сайт",
  settings: "настройки параметры",
  music: "музыка плеер аудио",
  notes: "заметки блокнот",
  terminal: "терминал консоль командная строка",
  store: "магазин приложения",
  ai: "ии ассистент помощник",
  calculator: "калькулятор",
  clock: "часы будильник таймер",
  monitor: "монитор диспетчер задач производительность",
  gallery: "галерея обои изображения фото",
  calendar: "календарь",
  media: "медиа видео плеер кино фильм",
  paint: "рисование графика редактор холст",
  clipboard: "буфер обмена история",
  vault: "пароли хранилище сейф",
  archive: "архив архивы zip распаковка",
  screenshot: "скриншот снимок экрана запись",
  argus: "диспетчер задач процессы производительность task manager",
  prism: "загрузки менеджер загрузок скачивание download manager idm",
  rustyfiles: "файловый менеджер проводник файлы file manager",
  search: "поиск найти",
  zip: "скачать исходники проекта",
};

export function saved<T>(
  key: string,
  value: T | (() => T),
  normalize?: (raw: unknown) => T,
) {
  const [v, set] = useState<T>(() => {
    const fallback = () =>
      typeof value === "function" ? (value as () => T)() : value;
    try {
      const raw = localStorage.getItem(key);
      if (raw == null) return fallback();
      const parsed = JSON.parse(raw);
      if (parsed == null) return fallback();
      return normalize ? normalize(parsed) : (parsed as T);
    } catch {
      return fallback();
    }
  });
  useEffect(() => {
    try {
      localStorage[key] = JSON.stringify(v);
    } catch {
      /* private mode / quota — keep working in memory */
    }
  }, [key, v]);
  return [v, set] as const;
}

export type Doc = { name: string; text: string; trash?: boolean };

/** A notification entry: what the toast shows and the bell panel keeps. */
export type NoticeCategory =
  | "system"
  | "message"
  | "call"
  | "alarm"
  | "download"
  | "update"
  | "error";
export type NoticeAction = { label: string; app?: Id; tab?: string };
export type Notice = {
  id: string;
  /** App the notification came from (icon); null means RustonOS itself. */
  app: Id | null;
  title: string;
  body: string;
  at: number;
  tone: SoundKind;
  category: NoticeCategory;
  /** Persistent: no auto-hide (calls, alarms). */
  sticky?: boolean;
  actions?: NoticeAction[];
};
export type NotifyOptions = {
  app?: Id;
  title?: string;
  tone?: SoundKind;
  category?: NoticeCategory;
  sticky?: boolean;
  actions?: NoticeAction[];
};

const CATEGORY_LABEL: Record<NoticeCategory, string> = {
  system: "Система",
  message: "Сообщения",
  call: "Звонки",
  alarm: "Будильник",
  download: "Загрузки",
  update: "Обновления",
  error: "Ошибки",
};

function NoticeCard({
  notice,
  compact,
  hidden,
  onClose,
  onAction,
  progress,
}: {
  notice: Notice;
  compact?: boolean;
  hidden?: boolean;
  onClose?: () => void;
  onAction?: (action: NoticeAction) => void;
  progress?: number;
}) {
  const { t, formatTime, appNames } = useI18n();
  const appName = notice.app ? appNames[notice.app] : "RustonOS";
  return (
    <article className={"notice tone-" + notice.tone + (compact ? " flat" : "")}>
      <div className="nHead">
        <span className={"nIcon" + (notice.app ? "" : " own")}>
          {notice.app ? <Icon id={notice.app} /> : <Crab />}
        </span>
        <span className="nMeta">
          <b>{appName}</b>
          <time>{formatTime(new Date(notice.at), { hour: "2-digit", minute: "2-digit" })}</time>
        </span>
        {onClose && (
          <button
            type="button"
            className="nClose"
            onClick={onClose}
            aria-label={t("Закрыть")}
          >
            <X size={13} />
          </button>
        )}
      </div>
      <div className="nTitle">{hidden ? t("Новое уведомление") : notice.title}</div>
      {!hidden && notice.body && <p>{notice.body}</p>}
      {!hidden && notice.actions && notice.actions.length > 0 && onAction && (
        <div className="nActions">
          {notice.actions.map((action, i) => (
            <button
              key={action.label + i}
              type="button"
              className={"nAction" + (i > 0 ? " ghost" : "")}
              onClick={() => onAction(action)}
            >
              {action.label}
            </button>
          ))}
        </div>
      )}
      {progress !== undefined && (
        <span className="nProgress" style={{ animationDuration: `${progress}s` }} />
      )}
    </article>
  );
}

function initialDocs(t: I18n["t"]): Doc[] {
  return [
    {
      name: t("Добро пожаловать.md"),
      text: t(
        "# RustonOS\nFast. Native. Intelligent.\n\nОткройте Rustic AI сочетанием Super + Space.\nЗаметки сохраняются в этом браузере.",
      ),
    },
    {
      name: "main.rs",
      text: 'fn main() {\n    println!("Hello, RustonOS!");\n}',
    },
  ];
}

type OS = {
  open: (id: Id, arg?: string) => void;
  docs: Doc[];
  update: (d: Doc[]) => void;
  opt: Options;
  change: (o: Partial<Options>) => void;
  notify: (s: string, opts?: NotifyOptions) => void;
  run: Id[];
  close: (id: Id) => void;
  installed: Id[];
  setup: (mode?: "full" | "apps") => void;
  appNames: Record<Id, string>;
};
export const System = createContext<OS>(null!);
export const useOS = () => useContext(System);

type Win = {
  id: Id;
  x: number;
  y: number;
  min: boolean;
  max: boolean;
  desk: number;
  arg?: string;
  serial: number;
};

function StartGlyph({ icon }: { icon: StartIcon }) {
  if (icon === "gear") return <SettingsIcon size={20} />;
  if (icon === "star") {
    return (
      <span className="startStar">
        <Star />
      </span>
    );
  }
  if (icon === "grid") {
    return (
      <span className="startGrid" aria-hidden>
        {Array.from({ length: 9 }, (_, i) => (
          <i key={i} />
        ))}
      </span>
    );
  }
  return <Crab />;
}

function minutesOf(hhmm: string): number {
  const [h, m] = hhmm.split(":").map((v) => parseInt(v, 10));
  if (!Number.isFinite(h) || !Number.isFinite(m)) return -1;
  return h * 60 + m;
}

function inTimeRange(now: Date, start: string, end: string): boolean {
  const s = minutesOf(start);
  const e = minutesOf(end);
  if (s < 0 || e < 0 || s === e) return false;
  const cur = now.getHours() * 60 + now.getMinutes();
  return s < e ? cur >= s && cur < e : cur >= s || cur < e;
}

function comboMatches(e: KeyboardEvent, combo: string): boolean {
  const raw = combo.trim().toLowerCase();
  if (!raw) return false;
  const parts = raw.split("+").map((p) => p.trim()).filter(Boolean);
  if (parts.length === 0) return false;
  const mods = new Set(["ctrl", "control", "alt", "shift", "super", "meta", "win", "cmd"]);
  let key = "";
  for (const p of parts) {
    if (mods.has(p)) continue;
    key = p;
  }
  if (!key) return false;
  const needCtrl = parts.includes("ctrl") || parts.includes("control");
  const needAlt = parts.includes("alt");
  const needShift = parts.includes("shift");
  const needMeta =
    parts.includes("super") || parts.includes("meta") || parts.includes("win") || parts.includes("cmd");
  if (
    e.ctrlKey !== needCtrl ||
    e.altKey !== needAlt ||
    e.shiftKey !== needShift ||
    e.metaKey !== needMeta
  ) {
    return false;
  }
  const k = e.key.toLowerCase();
  const code = e.code.toLowerCase();
  const norm = (v: string) =>
    v === " " || v === "spacebar" ? "space" : v === "esc" ? "escape" : v === "del" ? "delete" : v;
  const target = norm(key);
  return norm(k) === target || code === target || code === `key${target}` || code === `digit${target}`;
}

function MonitorWidget({
  w,
  simulateOffline,
  t,
}: {
  w: WidgetsUi;
  simulateOffline: boolean;
  t: I18n["t"];
}) {
  const { info, source } = useSystemInfo(Math.max(1, w.monitorRefresh) * 1000);
  const usedKb = Math.max(0, info.memTotalKb - info.memAvailableKb);
  return (
    <div
      className={"deskWidget widget-monitor size-" + w.monitorSize}
      style={{ left: w.monitorX + "%", top: w.monitorY + "%" }}
    >
      <b>
        {t("Система")}
        {source === "native" && <span className="widgetLive" title="rustonos-sysd" />}
      </b>
      {w.monitorCpu && (
        <span>
          {t("Ядра CPU")}: {info.cpus || "—"}
          {info.cpuPercent !== null ? ` · ${info.cpuPercent.toFixed(0)}%` : ""}
        </span>
      )}
      {w.monitorMemory && (
        <span>
          {t("Память")}:{" "}
          {info.memTotalKb > 0
            ? `${gbFromKb(usedKb)} / ${gbFromKb(info.memTotalKb)} ${t("ГБ")}`
            : "—"}
        </span>
      )}
      {w.monitorDisk && <span>{t("Время работы")}: {formatUptime(info.uptime)}</span>}
      {w.monitorNetwork && (
        <span>
          {t("Сеть")}:{" "}
          {simulateOffline || !navigator.onLine ? t("офлайн") : t("в сети")}
        </span>
      )}
    </div>
  );
}

function CalendarWidget({
  now,
  t,
  x,
  y,
  size,
}: {
  now: Date;
  t: I18n["t"];
  x: number;
  y: number;
  size: string;
}) {
  const year = now.getFullYear();
  const month = now.getMonth();
  const first = new Date(year, month, 1);
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const offset = (first.getDay() + 6) % 7;
  const cells: (number | null)[] = [];
  for (let i = 0; i < offset; i++) cells.push(null);
  for (let d = 1; d <= daysInMonth; d++) cells.push(d);
  while (cells.length % 7 !== 0) cells.push(null);
  return (
    <div
      className={"deskWidget widget-calendar size-" + size}
      style={{ left: x + "%", top: y + "%" }}
    >
      <b>
        {now.toLocaleDateString(undefined, { month: "long", year: "numeric" })}
      </b>
      <div className="calGrid">
        {cells.map((d, i) => (
          <span key={i} className={d === now.getDate() ? "today" : ""}>
            {d ?? ""}
          </span>
        ))}
      </div>
      <small>
        {t("Сегодня")}: {now.toLocaleDateString()}
      </small>
    </div>
  );
}

type Session = {
  draft: SetupDraft;
  replay: boolean;
  initialStep: number;
  leaving: boolean;
};

export default function App() {
  const [stored, setStored] = saved<Options>(
    "rustic-options",
    defaultOptions,
    normalizeOptions,
  );
  const [session, setSession] = useState<Session | null>(() => {
    const forced =
      typeof location !== "undefined" &&
      new URLSearchParams(location.search).has("welcome");
    return stored.onboarded && !forced
      ? null
      : {
          draft: draftOf(stored),
          replay: stored.onboarded,
          initialStep: 0,
          leaving: false,
        };
  });

  function clearWelcomeParam() {
    if (typeof location === "undefined") return;
    if (new URLSearchParams(location.search).has("welcome")) {
      history.replaceState(null, "", location.pathname + location.hash);
    }
  }

  // During onboarding the draft is applied to the whole shell for live preview,
  // but nothing is persisted until the user finishes.
  const effective: Options = session ? { ...stored, ...session.draft } : stored;

  const changeStored = useCallback((patch: Partial<Options>) => {
    setStored((prev) => ({ ...prev, ...patch }));
  }, [setStored]);

  function changeDraft(patch: Partial<SetupDraft>) {
    setSession((s) => (s ? { ...s, draft: { ...s.draft, ...patch } } : s));
  }

  function startSetup(mode: "full" | "apps" = "full") {
    setSession((s) =>
      s ?? {
        draft: draftOf(stored),
        replay: true,
        initialStep: mode === "apps" ? 1 : 0,
        leaving: false,
      },
    );
  }

  function cancelSetup() {
    if (!session || !session.replay || session.leaving) return;
    clearWelcomeParam();
    setSession(null);
  }

  function completeSetup() {
    if (!session || session.leaving) return;
    const committed: Options = {
      ...stored,
      ...session.draft,
      installed: normalizeInstalled(session.draft.installed),
      onboarded: true,
    };
    setStored(committed);
    setSession({ ...session, leaving: true });
  }

  return (
    <I18nProvider locale={effective.locale}>
      <Shell
        effective={effective}
        session={session}
        onChangeStored={changeStored}
        onChangeDraft={changeDraft}
        onStartSetup={startSetup}
        onCompleteSetup={completeSetup}
        onCancelSetup={cancelSetup}
        onWelcomeExited={() => {
          clearWelcomeParam();
          setSession(null);
        }}
      />
    </I18nProvider>
  );
}

type ShellProps = {
  effective: Options;
  session: Session | null;
  onChangeStored: (patch: Partial<Options>) => void;
  onChangeDraft: (patch: Partial<SetupDraft>) => void;
  onStartSetup: (mode?: "full" | "apps") => void;
  onCompleteSetup: (openSettings?: boolean) => void;
  onCancelSetup: () => void;
  onWelcomeExited: () => void;
};

function Shell({
  effective,
  session,
  onChangeStored,
  onChangeDraft,
  onStartSetup,
  onCompleteSetup,
  onCancelSetup,
  onWelcomeExited,
}: ShellProps) {
  const { t, appNames, formatDate, formatTime, locale } = useI18n();
  const opt = effective;

  const [docs, update] = saved<Doc[]>("rustic-docs", () => initialDocs(t));
  const [wins, setWins] = useState<Win[]>(() =>
      session || !opt.installed.includes("qwark")
        ? []
        : [{ id: "qwark", x: 0, y: 0, min: false, max: false, desk: 1, serial: 0 }],
    ),
    [desk, setDesk] = useState(1),
    [panel, panelSet] = useState(""),
    [query, setQuery] = useState(""),
    [now, tick] = useState(new Date()),
    [notices, setNotices] = useState<Notice[]>(() =>
      session
        ? []
        : [
            {
              id: "boot",
              app: null,
              title: t("rustonos-alpha · Рабочий стол готов"),
              body: "",
              at: Date.now(),
              tone: "info",
              category: "system",
            },
          ],
    ),
    [toasts, setToasts] = useState<Notice[]>([]),
    [bellFilter, setBellFilter] = useState<"all" | NoticeCategory>("all"),
    [tbOpen, setTbOpen] = useState(false),
    [trayOpen, setTrayOpen] = useState(false),
    [privateMode, setPrivateMode] = useState(false),
    [locked, setLocked] = useState(false),
    [launching, setLaunching] = useState<Id | null>(null),
    [powerBusy, setPowerBusy] = useState<PowerAction | null>(null),
    [fps, setFps] = useState(0);
  const serial = useRef(1),
    launchTimer = useRef(0),
    noticeSeq = useRef(0),
    toastTimers = useRef<Record<string, number>>({});
  // Set when Welcome finishes through "Open Ruston Settings"; consumed once
  // the exit animation ends and the shell is interactive again.
  const openSettingsAfterSetup = useRef(false);
  const installed = opt.installed;
  const isAvailable = (id: Id) =>
    id === "search" ||
    id === "zip" ||
    EMBEDDED_IDS.has(id) ||
    (CATALOG_IDS.includes(id) && installed.includes(id));
  const { info: sysInfo, source: sysSource } = useSystemInfo(4000);
  const updates = useUpdates();

  const doLock = useCallback(() => {
    panelSet("");
    setTrayOpen(false);
    setLocked(true);
  }, []);

  const change = useCallback((o: Partial<Options>) => onChangeStored(o), [onChangeStored]);

  const dismissToast = useCallback((id: string) => {
    setToasts((list) => list.filter((n) => n.id !== id));
    window.clearTimeout(toastTimers.current[id]);
    delete toastTimers.current[id];
  }, []);

  const holdToast = useCallback((id: string) => {
    window.clearTimeout(toastTimers.current[id]);
  }, []);

  const resumeToast = useCallback(
    (id: string) => {
      window.clearTimeout(toastTimers.current[id]);
      toastTimers.current[id] = window.setTimeout(
        () => dismissToast(id),
        Math.max(1, opt.ui.notifications.toastDuration) * 1000,
      );
    },
    [dismissToast, opt.ui.notifications.toastDuration],
  );

  const notify = useCallback(
    (s: string, opts: NotifyOptions = {}) => {
      const n = opt.ui.notifications;
      const notice: Notice = {
        id: `n${Date.now()}-${noticeSeq.current++}`,
        app: opts.app ?? null,
        title: opts.title ?? s,
        body: opts.title ? s : "",
        at: Date.now(),
        tone: opts.tone ?? "info",
        category: opts.category ?? "system",
        ...(opts.sticky ? { sticky: true } : {}),
        ...(opts.actions?.length ? { actions: opts.actions } : {}),
      };
      setNotices((list) => [notice, ...list].slice(0, 40));
      const dnd =
        n.dnd ||
        (n.dndSchedule && inTimeRange(new Date(), n.dndStart, n.dndEnd)) ||
        (n.fullscreenDnd && !!document.fullscreenElement);
      if (!n.toasts || dnd) return;
      // Calls and alarms are looped by the ringtone effect, not played once.
      if (n.sound && notice.category !== "call" && notice.category !== "alarm") {
        playNoticeSound(opt.volume / 100, notice.tone);
      }
      setToasts((list) => [notice, ...list].slice(0, 3));
      if (notice.sticky) return;
      window.clearTimeout(toastTimers.current[notice.id]);
      toastTimers.current[notice.id] = window.setTimeout(
        () => dismissToast(notice.id),
        Math.max(1, n.toastDuration) * 1000,
      );
    },
    [dismissToast, opt.ui.notifications, opt.volume],
  );

  // Loop the ringtone while a call or alarm card is on screen.
  const looping = toasts.find((n) => n.category === "call") ?? toasts.find((n) => n.category === "alarm");
  const loopingId = looping?.id;
  const loopingKind = looping?.category;
  useEffect(() => {
    if (!loopingId || !opt.ui.notifications.sound) {
      stopRingtone();
      return;
    }
    startRingtone(opt.volume / 100, loopingKind === "alarm" ? "alarm" : "call");
    return () => stopRingtone();
  }, [loopingId, loopingKind, opt.ui.notifications.sound, opt.volume]);

  function demoNotice(kind: "message" | "call" | "alarm") {
    if (kind === "message") {
      notify(t("Так выглядит уведомление о сообщении."), {
        app: "qwark",
        title: t("Новое сообщение"),
        category: "message",
        tone: "message",
      });
    } else if (kind === "call") {
      notify("RustonOS", {
        title: t("Входящий звонок"),
        category: "call",
        tone: "call",
        sticky: true,
        actions: [{ label: t("Принять") }, { label: t("Отклонить") }],
      });
    } else {
      notify(t("Пора вставать"), {
        app: "clock",
        title: t("Будильник"),
        category: "alarm",
        tone: "alarm",
        sticky: true,
        actions: [{ label: t("Открыть"), app: "clock" }],
      });
    }
  }

  // Chromium only allows audio after a user gesture: unlock on the first one.
  useEffect(() => {
    const unlock = () => unlockAudio();
    window.addEventListener("pointerdown", unlock, { once: true });
    window.addEventListener("keydown", unlock, { once: true });
    return () => {
      window.removeEventListener("pointerdown", unlock);
      window.removeEventListener("keydown", unlock);
    };
  }, []);

  // Announce available package updates once per count (toast + bell + badge).
  const lastUpdateNotice = useRef(-1);
  useEffect(() => {
    if (updates.source !== "native") return;
    const n = updates.info.packages.length;
    if (n > 0 && lastUpdateNotice.current !== n) {
      lastUpdateNotice.current = n;
      notify(t("Пакетов к обновлению: {n}", { n }), {
        app: "rustyard",
        title: t("Обновления системы"),
        category: "update",
        actions: [{ label: t("Открыть"), app: "rustyard", tab: "updates" }],
      });
    }
  }, [updates.source, updates.info.packages.length, notify, t]);

  const doPower = useCallback(
    async (action: PowerAction) => {
      if (action === "lock") {
        doLock();
        return;
      }
      setPowerBusy(action);
      panelSet("");
      try {
        await powerAction(action);
        notify(
          action === "reboot" ? t("Перезагрузка…") : t("Выключение…"),
        );
      } catch {
        notify(t("Питание доступно только внутри образа RustonOS."));
      } finally {
        setPowerBusy(null);
      }
    },
    [doLock, notify, t],
  );

  function minimizeAll() {
    setWins((a) => a.map((w) => (w.desk === desk ? { ...w, min: true } : w)));
  }

  const patch = (id: Id, o: Partial<Win>) =>
    setWins((a) => a.map((w) => (w.id === id ? { ...w, ...o } : w)));
  const close = useCallback((id: Id) => setWins((a) => a.filter((w) => w.id !== id)), []);

  function focus(id: Id) {
    panelSet("");
    setWins((a) => [
      ...a.filter((w) => w.id !== id),
      ...a.filter((w) => w.id === id),
    ]);
  }

  function toggle(p: string) {
    setQuery("");
    panelSet((v) => (p === v ? "" : p));
  }

  const open = useCallback(
    (id: Id, arg?: string) => {
      panelSet("");
      if (id === "zip") {
        const link = document.createElement("a");
        link.href = "./RustonOS.zip";
        link.download = "RustonOS.zip";
        link.click();
        return;
      }
      if (id === "search") {
        setQuery(arg || "");
        panelSet("menu");
        return;
      }
      if (!isAvailable(id)) {
        notify(
          t("Приложение «{name}» не установлено. Добавьте его в настройки или Rustic Store.", {
            name: appNames[id],
          }),
        );
        return;
      }
      const sn = serial.current++;
      // Trigger the dock launch bounce for this app.
      setLaunching(id);
      window.clearTimeout(launchTimer.current);
      launchTimer.current = window.setTimeout(() => setLaunching(null), 620);
      setWins((a) => {
        const w = a.find((w) => w.id === id);
        return [
          ...a.filter((w) => w.id !== id),
          {
            x: 0,
            y: 0,
            max: false,
            serial: sn,
            ...w,
            id,
            desk,
            min: false,
            ...(arg !== undefined ? { arg, serial: sn } : {}),
          },
        ];
      });
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [desk, installed, notify, t, appNames],
  );

  const visible = wins.filter((w) => !w.min && w.desk === desk),
    active = visible[visible.length - 1]?.id;

  // The Rust Clock engine runs even when its window is closed. When an alarm
  // or timer fires, bring the Clock window to the current desktop and front,
  // even if Clock was later removed from the installed app set.
  const openClockAttention = useRef<() => void>(() => {});
  openClockAttention.current = () => {
    panelSet("");
    const sn = serial.current++;
    setWins((a) => {
      const w = a.find((item) => item.id === "clock");
      return [
        ...a.filter((item) => item.id !== "clock"),
        {
          x: 0,
          y: 0,
          max: false,
          serial: sn,
          ...w,
          id: "clock",
          desk,
          min: false,
        },
      ];
    });
  };

  useEffect(() => {
    const onClockAttention = () => {
      openClockAttention.current();
      // The Clock rings itself; this entry only surfaces the event in the
      // notification centre with a shortcut to the app (no doubled audio).
      notify(t("Пора вставать"), {
        app: "clock",
        title: t("Будильник"),
        category: "system",
        actions: [{ label: t("Открыть"), app: "clock" }],
      });
    };
    window.addEventListener(CLOCK_ATTENTION_EVENT, onClockAttention);
    // Boot the background engine (and pass the current locale) once the shell
    // is mounted. The listener is attached first so startup rings are not lost.
    void ensureClockRuntime(locale).catch(() => {
      // ClockApp shows a retry state if the WASM module cannot be loaded.
    });
    return () => window.removeEventListener(CLOCK_ATTENTION_EVENT, onClockAttention);
  }, [locale, notify, t]);

  useEffect(() => {
    const tmr = setInterval(() => tick(new Date()), 1000);
    return () => clearInterval(tmr);
  }, []);

  useEffect(() => {
    if (!opt.ui.advanced.fpsOverlay) {
      setFps(0);
      return;
    }
    let frames = 0;
    let last = performance.now();
    let raf = 0;
    const loop = (t: number) => {
      frames += 1;
      if (t - last >= 500) {
        setFps(Math.round((frames * 1000) / (t - last)));
        frames = 0;
        last = t;
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [opt.ui.advanced.fpsOverlay]);

  useEffect(() => {
    function key(e: KeyboardEvent) {
      if (session || locked) return;
      if (e.key === "Escape") {
        panelSet("");
        return;
      }
      // Alt+Tab cycles through the windows on the current desktop.
      if (e.altKey && e.key === "Tab" && !e.ctrlKey && !e.metaKey) {
        const visibleNow = wins
          .filter((w) => w.desk === desk && !w.min)
          .sort((a, b) => a.serial - b.serial);
        if (visibleNow.length) {
          e.preventDefault();
          const cur = visibleNow.find((w) => w.id === active);
          const idx = cur ? visibleNow.indexOf(cur) : visibleNow.length - 1;
          const next = visibleNow[(idx + (e.shiftKey ? -1 : 1) + visibleNow.length) % visibleNow.length];
          if (next) open(next.id);
        }
        return;
      }
      const sc = opt.ui.shortcuts;
      if (!sc.enabled) return;
      const activeWin = wins.find((w) => w.id === active && !w.min);
      const actions: [string, () => void][] = [
        [sc.aiAssistant, () => open("qwark")],
        [sc.search, () => open("search")],
        [sc.appsMenu, () => toggle("menu")],
        [sc.quickSettings, () => toggle("quick")],
        [sc.settings, () => open("settings")],
        [sc.files, () => open("rustyfiles")],
        [sc.terminal, () => open("wezterm")],
        [sc.calendar, () => open("skykeep")],
        [sc.notifications, () => toggle("bell")],
        [sc.showDesktop, minimizeAll],
        [sc.nextWorkspace, () => setDesk((d) => (d >= 3 ? 1 : d + 1))],
        [sc.prevWorkspace, () => setDesk((d) => (d <= 1 ? 3 : d - 1))],
        [
          sc.maximize,
          () => {
            if (activeWin) patch(activeWin.id, { max: !activeWin.max });
          },
        ],
        [
          sc.minimize,
          () => {
            if (activeWin) patch(activeWin.id, { min: true });
          },
        ],
        [
          sc.tileLeft,
          () => {
            if (activeWin && !activeWin.max) {
              patch(activeWin.id, { x: 370 - innerWidth / 2, y: 0 });
            }
          },
        ],
        [
          sc.tileRight,
          () => {
            if (activeWin && !activeWin.max) {
              patch(activeWin.id, { x: innerWidth / 2 - 370, y: 0 });
            }
          },
        ],
        [sc.privateHotkey, () => setPrivateMode((v) => !v)],
        [sc.clipboard, () => open("clipcat")],
        [sc.screenshot, () => open("apexshot")],
      ];
      for (const [combo, run] of actions) {
        if (combo && comboMatches(e, combo)) {
          e.preventDefault();
          run();
          return;
        }
      }
    }
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
    // `open` closes over current desk, installed apps and dictionary.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [desk, session, locked, installed, locale, t, opt.ui.shortcuts, wins, active]);

  // Lock screen: Enter/Escape/Space returns to the desktop.
  useEffect(() => {
    if (!locked) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Enter" || e.key === "Escape" || e.key === " ") {
        e.preventDefault();
        setLocked(false);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [locked]);

  useEffect(() => {
    function onCopy(e: ClipboardEvent) {
      const el = document.activeElement as
        | HTMLInputElement
        | HTMLTextAreaElement
        | null;
      // Never persist secrets from Rustic Vault (or copies explicitly marked
      // private) into the plaintext Clipboard history.
      const selection = window.getSelection();
      const anchor = selection?.anchorNode ?? null;
      const anchorEl =
        anchor && anchor.nodeType === Node.ELEMENT_NODE
          ? (anchor as Element)
          : anchor?.parentElement ?? null;
      if (
        el?.dataset.private ||
        el?.closest(".vault") ||
        anchorEl?.closest(".vault")
      ) {
        return;
      }
      let text = "";
      if (el && (el.tagName === "INPUT" || el.tagName === "TEXTAREA")) {
        const type = (el as HTMLInputElement).type;
        if (type !== "password" && typeof el.selectionStart === "number")
          text = el.value.slice(el.selectionStart ?? 0, el.selectionEnd ?? 0);
      }
      if (!text) text = window.getSelection()?.toString() ?? "";
      if (!text && e.clipboardData)
        text = e.clipboardData.getData("text/plain");
      if (text) rememberClip(text);
    }
    document.addEventListener("copy", onCopy);
    return () => document.removeEventListener("copy", onCopy);
  }, []);

  const drag = useRef({ x: 0, y: 0 });
  const match = (s: string) => s.toLowerCase().includes(query.toLowerCase());
  const launcherApps = CATALOG_IDS.filter((id) => installed.includes(id));
  const bellList = bellFilter === "all" ? notices : notices.filter((n) => n.category === bellFilter);
  const searchableIds = Array.from(new Set([...CATALOG_IDS, "search", "zip"]));
  const results = searchableIds.filter(
    (id) =>
      isAvailable(id) &&
      match(
        appNames[id] +
          " " +
          id +
          " " +
          (CATALOG_BY_ID[id]?.note ?? "") +
          " " +
          (keywords[id] ? t(keywords[id]!) : ""),
      ),
  );
  const found = docs.filter((d) => !d.trash && match(d.name + " " + d.text));
  const read = (d: Doc) => open("rscode", d.name);

  function handleWelcomeExited() {
    const wasReplay = session?.replay;
    const openSettings = openSettingsAfterSetup.current;
    openSettingsAfterSetup.current = false;
    const removed = wins.some(
      (w) => isCatalogApp(w.id) && !installed.includes(w.id),
    );
    onWelcomeExited();
    if (removed)
      setWins((a) =>
        a.filter((w) => !(isCatalogApp(w.id) && !installed.includes(w.id))),
      );
    if (openSettings) open("settings");
    notify(
      t(
        wasReplay
          ? "Настройки применены."
          : "RustonOS настроен. Добро пожаловать!",
      ),
    );
  }

  function handleComplete(openSettings = false) {
    openSettingsAfterSetup.current = openSettings;
    onCompleteSetup(openSettings);
  }

  // Док показывает ВСЕ установленные приложения в порядке каталога GitHub.
  // Ядро (rustyfiles, Rustyard, Settings) всегда в списке и не отключается.
  const dockApps = launcherApps;

  const ui = opt.ui;
  const a = ui.appearance;
  const ac = ui.accessibility;
  const dtUi = ui.dateTime;
  const dsp = ui.display;
  const notif = ui.notifications;
  const pad2 = (n: number) => String(n).padStart(2, "0");
  const day =
    dtUi.dateFormat === "ymd"
      ? `${now.getFullYear()}-${pad2(now.getMonth() + 1)}-${pad2(now.getDate())}`
      : dtUi.dateFormat === "dmy"
        ? formatDate(now, { weekday: "short", day: "numeric", month: "short" })
            .replace(".", "")
            .replace(",", "")
        : `${pad2(now.getDate())}.${pad2(now.getMonth() + 1)}.${now.getFullYear()}`;
  const clock = formatTime(now, {
    hour: "2-digit",
    minute: "2-digit",
    hour12: dtUi.format === "12h",
    ...(opt.taskbar.seconds || dtUi.seconds
      ? { second: "2-digit" as const }
      : {}),
  });
  const tb = opt.taskbar;
  const tbThick = Math.max(tb.size, 46);
  const accentColor =
    a.accentMode === "custom" && /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(a.accentCustom)
      ? a.accentCustom
      : ["#ffa476", "#72d9ff", "#d7a1ff"][opt.hue];
  const nightActive =
    dsp.nightLight &&
    (!dsp.nightSchedule || inTimeRange(now, dsp.nightStart, dsp.nightEnd));
  const brightnessValue = (opt.brightness / 100) * (dsp.gamma / 100);
  let displayFilter = `brightness(${brightnessValue}) contrast(${dsp.contrast / 100}) saturate(${dsp.saturation / 100})`;
  if (dsp.colorFilter === "grayscale") displayFilter += " grayscale(1)";
  else if (dsp.colorFilter === "invert") displayFilter += " invert(1)";
  else if (dsp.colorFilter === "protanopia") displayFilter += " saturate(0.65) hue-rotate(-18deg)";
  else if (dsp.colorFilter === "deuteranopia") displayFilter += " saturate(0.65) hue-rotate(12deg)";
  else if (dsp.colorFilter === "tritanopia") displayFilter += " saturate(0.75) hue-rotate(36deg)";
  const tileRadius = a.iconShape === "circle" ? "50%" : a.iconShape === "square" ? "10%" : "25%";
  const tbClass = [
    `tb-${tb.position}`,
    tb.glass ? "tb-glass" : "tb-solid",
    tb.border ? "tb-border" : "tb-noborder",
    `apps-${tb.appsPlacement}`,
    `dock-${tb.dockPosition}`,
    `dock-align-${tb.dockAlign}`,
    `indicator-${tb.appIndicator}`,
    tb.floating ? "tb-floating" : "",
    tb.autoHide ? "tb-autohide" : "",
    tb.autoHide && tbOpen ? "tb-revealed" : "",
    tb.startLabel ? "start-label" : "",
    tb.dockMagnify ? "dock-magnify" : "dock-nomagnify",
  ]
    .filter(Boolean)
    .join(" ");
  const shellClass = [
    opt.light ? "light" : "",
    tbClass,
    `density-${a.density}`,
    `winanim-${a.windowOpenStyle}`,
    `titlebar-style-${a.titlebarStyle}`,
    `titlebar-buttons-${a.titlebarButtons}`,
    `wallpaper-${a.wallpaperFit}`,
    ui.desktop.shortcutSide === "right" ? "shortcuts-right" : "",
    ac.highContrast ? "high-contrast" : "",
    ac.underlineLinks ? "underline-links" : "",
    ac.reduceTransparency ? "reduce-transparency" : "",
    ac.reduceAnimations || a.reduceMotion ? "reduce-anims" : "",
    ac.scrollbarAlways ? "scrollbar-always" : "",
    ac.largerTargets ? "larger-targets" : "",
    ac.alwaysFocus ? "always-focus" : "",
    ui.advanced.layoutDebug ? "layout-debug" : "",
    ui.advanced.slowAnimations ? "slow-animations" : "",
  ]
    .filter(Boolean)
    .join(" ");
  const clockWidget = tb.showClock && tb.clockAnchor !== "taskbar";
  const tbClearTop = tb.position === "top" ? tb.size : 0;
  const tbClearBottom = tb.position === "bottom" ? tb.size : 0;
  const tbClearLeft = tb.position === "left" ? tbThick : 0;
  const tbClearRight = tb.position === "right" ? tbThick : 0;
  const clockDrag = useRef<{ offX: number; offY: number; x: number; y: number; moved: boolean } | null>(null);
  const clockJustDragged = useRef(false);
  function clockDown(e: React.PointerEvent<HTMLButtonElement>) {
    if (tb.clockAnchor !== "free") return;
    e.stopPropagation();
    const rect = e.currentTarget.getBoundingClientRect();
    clockJustDragged.current = false;
    clockDrag.current = {
      offX: e.clientX - (rect.left + rect.width / 2),
      offY: e.clientY - (rect.top + rect.height / 2),
      x: tb.clockX,
      y: tb.clockY,
      moved: false,
    };
    e.currentTarget.setPointerCapture(e.pointerId);
  }
  function clockMove(e: React.PointerEvent<HTMLButtonElement>) {
    const d = clockDrag.current;
    if (!d || !e.currentTarget.hasPointerCapture(e.pointerId)) return;
    const x = Math.min(98, Math.max(2, ((e.clientX - d.offX) / innerWidth) * 100));
    const y = Math.min(97, Math.max(3, ((e.clientY - d.offY) / innerHeight) * 100));
    d.x = Math.round(x);
    d.y = Math.round(y);
    d.moved = true;
    clockJustDragged.current = true;
    e.currentTarget.style.left = `${d.x}%`;
    e.currentTarget.style.top = `${d.y}%`;
  }
  function clockUp(e: React.PointerEvent<HTMLButtonElement>) {
    const d = clockDrag.current;
    if (!d) return;
    clockDrag.current = null;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    if (d.moved) {
      change({
        taskbar: {
          ...opt.taskbar,
          preset: "custom",
          clockAnchor: "free",
          clockX: d.x,
          clockY: d.y,
        },
      });
    }
  }

  function hotAction(action: string) {
    if (!action || action === "none") return;
    if (action === "quick") toggle("quick");
    else if (action === "apps") toggle("menu");
    else if (action === "desktop") minimizeAll();
    else if (action === "notifications") toggle("bell");
    else if (action === "calendar") open("skykeep");
  }
  function updateWidget(patch: Partial<WidgetsUi>) {
    change({
      ui: {
        ...opt.ui,
        widgets: { ...opt.ui.widgets, ...patch },
      },
    });
  }

  const runIds = useMemo(() => wins.map((w) => w.id), [wins]);
  const systemValue = useMemo<OS>(
    () => ({
      open,
      docs,
      update,
      opt,
      change,
      notify,
      run: runIds,
      close,
      installed,
      setup: onStartSetup,
      appNames,
    }),
    [
      open,
      docs,
      update,
      opt,
      change,
      notify,
      runIds,
      close,
      installed,
      onStartSetup,
      appNames,
    ],
  );

  return (
    <System.Provider value={systemValue}>
      <>
        <div
          className="shell-root"
          inert={session ? true : undefined}
          aria-hidden={session ? true : undefined}
        >
          <NowContext.Provider value={now}>
          <main
            className={shellClass}
            style={
              {
                filter: displayFilter,
                "--icon": opt.size + "px",
                "--accent": accentColor,
                "--tb-size": tb.size + "px",
                "--tb-clear-top": tbClearTop + "px",
                "--tb-clear-bottom": tbClearBottom + "px",
                "--tb-clear-left": tbClearLeft + "px",
                "--tb-clear-right": tbClearRight + "px",
                "--ui-radius": a.radius + "px",
                "--ui-blur": a.blur + "px",
                "--ui-opacity": (a.opacity / 100).toFixed(2),
                "--anim-factor": String(a.animationSpeed / 100),
                "--inactive-opacity": (a.inactiveOpacity / 100).toFixed(2),
                "--wall-dim": String(a.wallpaperDim / 100),
                "--wall-blur": a.wallpaperBlur + "px",
                "--wall-vignette": String(a.wallpaperVignette / 100),
                "--tile-radius": tileRadius,
                "--tb-opacity": (tb.opacity / 100).toFixed(2),
                "--tb-radius": tb.radius + "px",
                "--tb-sat": tb.saturation + "%",
                "--tb-margin": tb.margin + "px",
                "--tb-app-icon": tb.appIconSize + "px",
                "--tray-icon": tb.trayIconSize + "px",
                "--dock-gap": tb.dockGap + "px",
                "--dock-radius": tb.dockRadius + "px",
                "--dock-opacity": (tb.dockOpacity / 100).toFixed(2),
                "--dock-scale": String(tb.dockHoverScale / 100),
                "--focus-ring": ac.focusRing + "px",
                "--text-scale": (ac.textScale / 100).toFixed(2),
                "--cursor-size": ac.cursorSize + "px",
              } as React.CSSProperties
            }
            onWheel={(e) => {
              if (!ui.desktop.scrollSwitch && !ui.shortcuts.wheelSwitch) return;
              const target = e.target as HTMLElement;
              if (target.closest(".window, aside, nav, header, .deskWidget, .clockWidget")) return;
              const dir = e.deltaY > 0 ? 1 : -1;
              setDesk((d) => ((d - 1 + dir + 3) % 3) + 1);
            }}
            onPointerDown={() => panelSet("")}
            onContextMenu={(e) => {
              e.preventDefault();
              toggle("desktop");
            }}
          >
            <div
              className={"wall " + (opt.motion && !a.reduceMotion ? "live" : "")}
              style={{
                filter: `hue-rotate(${[0, 190, 290][opt.hue]}deg) brightness(${1 - a.wallpaperDim / 100}) blur(${a.wallpaperBlur}px)`,
              }}
            />
            <div
              className="nightLight"
              style={{ opacity: nightActive ? (dsp.nightWarmth / 100) * 1.1 : 0 }}
            />
            {tb.autoHide && (
              <div
                className={`tbEdge edge-${tb.position}`}
                onPointerEnter={() => setTbOpen(true)}
              />
            )}
            <header
              className="taskbar"
              onPointerDown={(e) => e.stopPropagation()}
              onPointerLeave={() => {
                if (tb.autoHide) setTbOpen(false);
              }}
            >
              {tb.showStart && (
                <button
                  className="brand"
                  onClick={() => toggle("menu")}
                  aria-label="RustonOS"
                  title="RustonOS"
                >
                  <StartGlyph icon={tb.startIcon} />
                  {tb.startLabel && <span className="brandLabel">RustonOS</span>}
                </button>
              )}
              {tb.showWorkspaceSwitch && (
                <div className="workspaceSwitch" role="group" aria-label={t("Рабочий стол")}>
                  {[1, 2, 3].map((n) => (
                    <button
                      key={n}
                      className={n === desk ? "on" : ""}
                      onClick={() => setDesk(n)}
                    >
                      {n}
                    </button>
                  ))}
                </div>
              )}
              {tb.showTaskList && (
                <div className="taskList" role="group" aria-label={t("Окна")}>
                  {wins
                    .filter((w) => w.desk === desk)
                    .map((w) => (
                      <button
                        key={w.id}
                        className={active === w.id && !w.min ? "on" : ""}
                        title={appNames[w.id]}
                        onClick={() => {
                          if (w.min) patch(w.id, { min: false });
                          focus(w.id);
                        }}
                      >
                        <Icon id={w.id} />
                        <span>{appNames[w.id].replace("Rustic ", "")}</span>
                      </button>
                    ))}
                </div>
              )}
              {tb.appsPlacement === "taskbar" && (
                <div
                  className="taskbarApps"
                  role="group"
                  aria-label={t("Приложения")}
                >
                  {dockApps.map((id) => (
                    <button
                      key={id}
                      data-label={appNames[id]}
                      aria-label={appNames[id]}
                      onClick={() =>
                        active === id && !panel
                          ? patch(id, { min: true })
                          : open(id)
                      }
                    >
                      <Icon id={id} />
                      {wins.some((w) => w.id === id && w.desk === desk) && (
                        <small />
                      )}
                    </button>
                  ))}
                </div>
              )}
              <div className="grow" />
              {tb.showSearch && (
                <button
                  className="tbSearch"
                  onClick={() => open("search")}
                  title={t("Поиск")}
                >
                  <Search size={17} />
                </button>
              )}
              {tb.showTray && (
                <div className="tray" role="group" aria-label={t("Трей")}>
                  {tb.trayHiddenIcons && (
                    <button
                      className="trayMore"
                      onClick={() => setTrayOpen((v) => !v)}
                      title={t("Скрытые значки")}
                    >
                      <ChevronDown size={15} />
                    </button>
                  )}
                  {(!tb.trayHiddenIcons || trayOpen) && (
                    <>
                      {tb.showNetwork && (
                        <span className="trayIco" title={t("Сеть")}>
                          {ui.advanced.simulateOffline ? (
                            <WifiOff size={18} />
                          ) : (
                            <Wifi size={18} />
                          )}
                        </span>
                      )}
                      {tb.showVolume && (
                        <span className="trayIco" title={t("Громкость")}>
                          {opt.volume ? <Volume2 size={18} /> : <VolumeX size={18} />}
                        </span>
                      )}
                      {tb.showBattery && (
                        <span className="trayIco" title={t("Батарея")}>
                          {ui.advanced.simulateLowBattery ? (
                            <BatteryLow size={21} />
                          ) : (
                            <BatteryFull size={21} />
                          )}
                        </span>
                      )}
                    </>
                  )}
                  {tb.showQuick && (
                    <button
                      className="status"
                      onClick={() => toggle("quick")}
                      title={t("Быстрые настройки")}
                    >
                      <SlidersHorizontal size={17} />
                    </button>
                  )}
                  {tb.showNotifications && (
                    <button
                      className="bell"
                      onClick={() => toggle("bell")}
                      title={t("Уведомления")}
                    >
                      <Bell size={17} />
                      {notices.length > 0 && <em />}
                    </button>
                  )}
                  {tb.showQuick && (
                    <button
                      className={"powerMini" + (panel === "power" ? " on" : "")}
                      onClick={() => toggle("power")}
                      title={t("Питание")}
                      aria-label={t("Питание")}
                    >
                      <Power size={17} />
                    </button>
                  )}
                  {tb.showDesktopButton && (
                    <button
                      className="trayDesk"
                      onClick={minimizeAll}
                      title={t("Свернуть всё")}
                    >
                      <Minimize2 size={17} />
                    </button>
                  )}
                  {tb.showClock && tb.clockAnchor === "taskbar" && (
                    <button className="date" onClick={() => open("skykeep")}>
                      {tb.showDate && <span>{day}</span>} <b>{clock}</b>
                    </button>
                  )}
                </div>
              )}
            </header>
            {clockWidget && (
              <button
                className={
                  `clockWidget anchor-${tb.clockAnchor}` +
                  (tb.clockCard ? " card" : "") +
                  (tb.clockAnchor === "free" ? " free" : "")
                }
                style={
                  tb.clockAnchor === "free"
                    ? {
                        left: `${tb.clockX}%`,
                        top: `${tb.clockY}%`,
                        fontSize: `${tb.clockSize}px`,
                      }
                    : { fontSize: `${tb.clockSize}px` }
                }
                onPointerDown={clockDown}
                onPointerMove={clockMove}
                onPointerUp={clockUp}
                onPointerCancel={clockUp}
                onClick={() => {
                  if (clockJustDragged.current) {
                    clockJustDragged.current = false;
                    return;
                  }
                  open("skykeep");
                }}
              >
                {tb.showDate && <span className="clockWidgetDate">{day}</span>}
                <b className="clockWidgetTime">{clock}</b>
              </button>
            )}
            {ui.widgets.enabled && ui.widgets.notesEnabled && (
              <div
                className={"deskWidget widget-notes size-" + ui.widgets.notesSize}
                style={{ left: ui.widgets.notesX + "%", top: ui.widgets.notesY + "%" }}
              >
                <b>{t("Заметка")}</b>
                <textarea
                  key={opt.locale + "notes"}
                  defaultValue={ui.widgets.notesText}
                  spellCheck={false}
                  onBlur={(e) => updateWidget({ notesText: e.target.value })}
                />
              </div>
            )}
            {ui.widgets.enabled && ui.widgets.calendarEnabled && (
              <CalendarWidget
                now={now}
                t={t}
                x={ui.widgets.calendarX}
                y={ui.widgets.calendarY}
                size={ui.widgets.calendarSize}
              />
            )}
            {ui.widgets.enabled && ui.widgets.monitorEnabled && (
              <MonitorWidget
                w={ui.widgets}
                simulateOffline={ui.advanced.simulateOffline}
                t={t}
              />
            )}
            {ui.desktop.hotCorners &&
              (
                [
                  ["tl", ui.desktop.hotCornerTL],
                  ["tr", ui.desktop.hotCornerTR],
                  ["bl", ui.desktop.hotCornerBL],
                  ["br", ui.desktop.hotCornerBR],
                ] as const
              ).map(([corner, action]) => (
                <div
                  key={corner}
                  className={"hotCorner " + corner}
                  onPointerEnter={() => hotAction(action)}
                />
              ))}
            {wins.map((w, i) => {
              const ai = w.id === "qwark";
              return (
                <section
                  key={w.id}
                  className={
                    "window glass " +
                    (ai ? "assistant " : "") +
                    (w.max ? "max " : "") +
                    (w.id !== active ? "inactive" : "")
                  }
                  style={{
                    display: w.min || w.desk !== desk ? "none" : "flex",
                    zIndex: i + 1,
                    left: `calc(50% + ${w.x}px)`,
                    top: `calc(50% - 26px + ${w.y}px)`,
                  }}
                  onContextMenu={(e) => e.stopPropagation()}
                  onPointerEnter={() => {
                    if (ui.desktop.focusFollowsMouse && !w.min && w.id !== active) {
                      focus(w.id);
                    }
                  }}
                  onPointerDown={(e) => {
                    e.stopPropagation();
                    focus(w.id);
                  }}
                >
                  <div
                    className="titlebar"
                    onDoubleClick={() =>
                      patch(
                        w.id,
                        ui.desktop.doubleClickTitle === "minimize"
                          ? { min: true }
                          : { max: !w.max },
                      )
                    }
                    onPointerDown={(e) => {
                      if ((e.target as HTMLElement).closest("button")) return;
                      e.currentTarget.setPointerCapture(e.pointerId);
                      drag.current = {
                        x: e.clientX - w.x,
                        y: e.clientY - w.y,
                      };
                    }}
                    onPointerMove={(e) => {
                      if (
                        w.max ||
                        !e.currentTarget.hasPointerCapture(e.pointerId)
                      )
                        return;
                      const bound = (a: number, b: number) =>
                        Math.min(Math.max(a, -b), b);
                      patch(w.id, {
                        x: bound(e.clientX - drag.current.x, innerWidth / 2 - 90),
                        y: bound(
                          e.clientY - drag.current.y,
                          Math.max(
                            0,
                            (innerHeight -
                              e.currentTarget.parentElement!.offsetHeight) /
                              2 -
                              65,
                          ),
                        ),
                      });
                    }}
                  >
                    <span className="mini">
                      {ai ? <Star /> : <Icon id={w.id} />}
                    </span>
                    <span className="winTitle">{appNames[w.id]}</span>
                    <div className="grow" />
                    <button
                      title={t("Свернуть")}
                      aria-label={t("Свернуть")}
                      onClick={() => patch(w.id, { min: true })}
                    >
                      <Minus />
                    </button>
                    <button
                      title={t("Развернуть")}
                      aria-label={t("Развернуть")}
                      onClick={() => patch(w.id, { max: !w.max })}
                    >
                      <Square size={13} />
                    </button>
                    <button
                      title={t("Закрыть")}
                      aria-label={t("Закрыть")}
                      onClick={() => close(w.id)}
                    >
                      <X />
                    </button>
                  </div>
                  <Content key={w.serial} id={w.id} arg={w.arg} />
                </section>
              );
            })}
            {tb.appsPlacement === "dock" && (
              <nav
                className="glass dock"
                onPointerDown={(e) => e.stopPropagation()}
                aria-label={t("Приложения")}
              >
                <button
                  className={"dockBtn dockStart" + (panel === "menu" ? " is-active" : "")}
                  aria-label={t("Приложения")}
                  aria-expanded={panel === "menu"}
                  onClick={() => toggle("menu")}
                >
                  <span className="dockIco">
                    <Icon id="menu" />
                  </span>
                  <span className="dockTip" role="tooltip">
                    <b>{t("Все приложения")}</b>
                    <small>{installed.length} {t("установлено")}</small>
                  </span>
                </button>
                <span className="dockSep" aria-hidden />
                {dockApps.map((id, idx) => {
                  const win = wins.find((w) => w.id === id);
                  const isRunning = !!win && win.desk === desk;
                  const isActive = active === id && !panel;
                  const isMin = isRunning && win?.min;
                  const split = id === "settings" && idx > 0;
                  return (
                    <span
                      key={id}
                      className={"dockSlot" + (split ? " split" : "")}
                    >
                      <button
                        className={
                          "dockBtn" +
                          (isRunning ? " is-running" : "") +
                          (isActive ? " is-active" : "") +
                          (isMin ? " is-min" : "") +
                          (launching === id ? " is-launching" : "")
                        }
                        aria-label={appNames[id]}
                        aria-pressed={isRunning}
                        onClick={() =>
                          isActive ? patch(id, { min: true }) : open(id)
                        }
                        onContextMenu={(e) => {
                          e.preventDefault();
                          e.stopPropagation();
                          if (isRunning) close(id);
                          else open(id);
                        }}
                      >
                        <span className="dockIco">
                          <Icon id={id} />
                        </span>
                        <span className="dockTip" role="tooltip">
                          <b>{appNames[id]}</b>
                          {isRunning && (
                            <small>{isMin ? t("Свернуто") : t("Открыто")}</small>
                          )}
                        </span>
                        <span className="dockDot" aria-hidden />
                      </button>
                    </span>
                  );
                })}
              </nav>
            )}
            {panel && (
              <>
                <div className="shield" />
                <aside
                  className={"glass " + panel}
                  onPointerDown={(e) => e.stopPropagation()}
                >
                  {panel === "menu" ? (
                    <>
                      <div className="menuHead">
                        <b>{query ? t("Результаты поиска") : t("Все приложения")}</b>
                        <span className="muted">
                          {query ? results.length : launcherApps.length}
                        </span>
                      </div>
                      <label className="search">
                        <Search size={18} />
                        <input
                          autoFocus
                          placeholder={t("Поиск приложений и файлов")}
                          value={query}
                          onChange={(e) => setQuery(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === "Enter") {
                              if (results[0]) open(results[0]);
                              else if (found[0]) read(found[0]);
                            }
                          }}
                        />
                      </label>
                      {query ? (
                        <div className="apps">
                          {results.map((id) => (
                            <button key={id} onClick={() => open(id)}>
                              <Icon id={id} />
                              <span>{appNames[id].replace("Rustic ", "")}</span>
                            </button>
                          ))}
                        </div>
                      ) : (
                        <div className="menuGroups">
                          {CATEGORIES.map((c) => {
                            const list = launcherApps.filter(
                              (id) =>
                                CATALOG.find((a) => a.id === id)?.category === c.id,
                            );
                            if (!list.length) return null;
                            return (
                              <section key={c.id} className="menuGroup">
                                <h4>{t(c.label)}</h4>
                                <div className="apps">
                                  {list.map((id) => (
                                    <button key={id} onClick={() => open(id)}>
                                      <Icon id={id} />
                                      <span>{appNames[id].replace("Rustic ", "")}</span>
                                    </button>
                                  ))}
                                </div>
                              </section>
                            );
                          })}
                        </div>
                      )}
                      {query &&
                        found.map((d) => (
                          <button key={d.name} className="menuDoc" onClick={() => read(d)}>
                            {d.name}
                          </button>
                        ))}
                      {query && !results.length && !found.length && (
                        <div className="uc-empty">{t("Ничего не найдено")}</div>
                      )}
                    </>
                  ) : panel === "power" ? (
                    <>
                      <h3>{t("Питание")}</h3>
                      <div className="powerGrid">
                        <button onClick={() => doPower("lock")}>
                          <Lock size={18} />
                          <span>{t("Заблокировать")}</span>
                        </button>
                        <button
                          onClick={() => doPower("reboot")}
                          disabled={powerBusy !== null}
                        >
                          <RotateCcw size={18} />
                          <span>{powerBusy === "reboot" ? t("Перезагрузка…") : t("Перезагрузить")}</span>
                        </button>
                        <button
                          className="danger"
                          onClick={() => doPower("poweroff")}
                          disabled={powerBusy !== null}
                        >
                          <PowerOff size={18} />
                          <span>{powerBusy === "poweroff" ? t("Выключение…") : t("Выключить")}</span>
                        </button>
                        <button onClick={() => { panelSet(""); setLocked(true); }}>
                          <LockOpen size={18} />
                          <span>{t("Экран блокировки")}</span>
                        </button>
                      </div>
                      <div className="powerHint muted">
                        {t("В образе RustonOS команды выполняет системный демон на Rust.")}
                      </div>
                    </>
                  ) : panel === "quick" ? (
                    <>
                      <div className="quickHead">
                        <div>
                          <b>{t("Быстрые настройки")}</b>
                          <small>
                            {sysSource === "native"
                              ? `${sysInfo.hostname} · Rust sysd`
                              : `RustonOS · ${t("веб-режим")}`}
                          </small>
                        </div>
                        <button
                          className="quickPower"
                          onClick={() => toggle("power")}
                          title={t("Питание")}
                          aria-label={t("Питание")}
                        >
                          <Power size={16} />
                        </button>
                      </div>
                      <div className="quickSliders">
                        <label className="qSlider">
                          <Sun size={17} />
                          <input
                            type="range"
                            min={35}
                            value={opt.brightness}
                            onChange={(e) =>
                              change({ brightness: +e.target.value })
                            }
                          />
                          <span>{opt.brightness}%</span>
                        </label>
                        <label className="qSlider">
                          <Volume2 size={17} />
                          <input
                            type="range"
                            value={opt.volume}
                            onChange={(e) => change({ volume: +e.target.value })}
                          />
                          <span>{opt.volume}%</span>
                        </label>
                      </div>
                      <button
                        className="quickUpdateRow"
                        onClick={() => {
                          localStorage.setItem("rustyard-tab", "updates");
                          open("rustyard");
                          panelSet("");
                        }}
                      >
                        <ArrowUpCircle size={17} />
                        <span>{t("Обновления")}</span>
                        {updates.info.packages.length > 0 ? (
                          <b className="quickBadge">{updates.info.packages.length}</b>
                        ) : updates.source === "native" ? (
                          <CheckCircle2 size={15} className="quickOk" />
                        ) : null}
                      </button>
                      <div className="quickGrid">
                        <button
                          className={!opt.light ? "on" : ""}
                          onClick={() => change({ light: !opt.light })}
                        >
                          {opt.light ? <Sun size={17} /> : <Moon size={17} />}
                          <span>{t(opt.light ? "Светлая тема" : "Тёмная тема")}</span>
                        </button>
                        <button
                          className={dsp.nightLight ? "on" : ""}
                          onClick={() =>
                            change({
                              ui: {
                                ...opt.ui,
                                display: { ...dsp, nightLight: !dsp.nightLight },
                              },
                            })
                          }
                        >
                          <Moon size={17} />
                          <span>{t("Ночной свет")}</span>
                        </button>
                        <button
                          className={notif.dnd ? "on" : ""}
                          onClick={() =>
                            change({
                              ui: {
                                ...opt.ui,
                                notifications: { ...notif, dnd: !notif.dnd },
                              },
                            })
                          }
                        >
                          <BellOff size={17} />
                          <span>{t("Не беспокоить")}</span>
                        </button>
                        <button onClick={doLock}>
                          <Lock size={17} />
                          <span>{t("Заблокировать")}</span>
                        </button>
                      </div>
                      <div className="desks">
                        {[1, 2, 3].map((n) => (
                          <button
                            key={n}
                            className={n === desk ? "on" : ""}
                            onClick={() => {
                              setDesk(n);
                              panelSet("");
                            }}
                          >
                            <LayoutGrid size={15} />
                            {t("Рабочий стол {n}", { n })}
                            {n === desk && <Check size={15} />}
                          </button>
                        ))}
                      </div>
                      <div className="quickFoot">
                        <button onClick={() => open("settings")}>
                          <SettingsIcon size={16} />
                          {t("Все настройки")}
                        </button>
                        <span className="muted">{formatUptime(sysInfo.uptime)}</span>
                      </div>
                    </>
                  ) : panel === "bell" ? (
                    <>
                      <div className="bellHead">
                        <h3>{t("Уведомления")}</h3>
                        <div className="bellTools">
                          <button
                            type="button"
                            aria-pressed={notif.sound}
                            title={t("Звук уведомлений")}
                            onClick={() => {
                              const next = { ...notif, sound: !notif.sound };
                              change({ ui: { ...opt.ui, notifications: next } });
                              if (!notif.sound) playNoticeSound(opt.volume / 100);
                            }}
                          >
                            {notif.sound ? <Volume2 size={15} /> : <VolumeX size={15} />}
                          </button>
                          <button
                            type="button"
                            title={t("Очистить все")}
                            disabled={!notices.length}
                            onClick={() => setNotices([])}
                          >
                            <Trash2 size={15} />
                          </button>
                        </div>
                      </div>
                      {notices.length > 0 && (
                        <div className="bellFilters">
                          {(["all", "message", "call", "alarm", "update", "system"] as const)
                            .filter(
                              (f) =>
                                f === "all" ||
                                notices.some((n) => n.category === f),
                            )
                            .map((f) => (
                              <button
                                key={f}
                                type="button"
                                className={bellFilter === f ? "on" : ""}
                                onClick={() => setBellFilter(f)}
                              >
                                {f === "all" ? t("Все") : t(CATEGORY_LABEL[f])}
                              </button>
                            ))}
                        </div>
                      )}
                      {bellList.length ? (
                        <div className="noticeHistory">
                          {bellList.map((n) => (
                            <NoticeCard
                              key={n.id}
                              notice={n}
                              compact
                              onClose={() =>
                                setNotices((list) => list.filter((x) => x.id !== n.id))
                              }
                              onAction={(action) => {
                                if (action.tab) {
                                  localStorage.setItem("rustyard-tab", action.tab);
                                }
                                if (action.app) open(action.app);
                                panelSet("");
                              }}
                            />
                          ))}
                        </div>
                      ) : (
                        <div className="bellEmpty">{t("Нет уведомлений")}</div>
                      )}
                      <div className="bellDemo">
                        <span className="muted">{t("Проверить")}</span>
                        <button type="button" onClick={() => demoNotice("message")}>
                          <MessageSquare size={13} /> {t("Сообщение")}
                        </button>
                        <button type="button" onClick={() => demoNotice("call")}>
                          <Phone size={13} /> {t("Звонок")}
                        </button>
                        <button type="button" onClick={() => demoNotice("alarm")}>
                          <BellRing size={13} /> {t("Будильник")}
                        </button>
                      </div>
                    </>
                  ) : (
                    <>
                      <button onClick={() => open("settings")}>
                        {t("Настроить рабочий стол")}
                      </button>
                      <button
                        onClick={() =>
                          document.fullscreenElement
                            ? document.exitFullscreen()
                            : document.documentElement
                                .requestFullscreen()
                                .catch(() =>
                                  notify(t("Полный экран недоступен")),
                                )
                        }
                      >
                        <Maximize size={16} /> {t("Полный экран")}
                      </button>
                      <button onClick={() => open("zip")}>
                        <Download size={16} /> {t("Скачать ZIP")}
                      </button>
                    </>
                  )}
                </aside>
              </>
            )}
            {toasts.length > 0 && (
              <div
                className={"noticeStack pos-" + notif.position}
                style={{ opacity: notif.opacity / 100 }}
                aria-live="polite"
              >
                {toasts.map((n) => (
                  <div
                    key={n.id}
                    className={"noticeWrap tanim-" + notif.animation}
                    onMouseEnter={n.sticky ? undefined : () => holdToast(n.id)}
                    onMouseLeave={n.sticky ? undefined : () => resumeToast(n.id)}
                  >
                    <NoticeCard
                      notice={n}
                      hidden={!notif.showPreview}
                      onClose={() => dismissToast(n.id)}
                      onAction={(action) => {
                        if (action.tab) {
                          localStorage.setItem("rustyard-tab", action.tab);
                        }
                        if (action.app) open(action.app);
                        dismissToast(n.id);
                      }}
                      progress={n.sticky ? undefined : notif.toastDuration}
                    />
                  </div>
                ))}
              </div>
            )}
            {privateMode && (
              <div className="privateOverlay">
                <b>{t("Приватный режим")}</b>
                <span>{t("Содержимое скрыто. Нажмите, чтобы вернуться.")}</span>
                <button onClick={() => setPrivateMode(false)}>{t("Выйти")}</button>
              </div>
            )}
            {ui.advanced.fpsOverlay && fps > 0 && (
              <div className="fpsOverlay">{fps} FPS</div>
            )}
            {locked && (
              <div
                className="lockScreen"
                role="dialog"
                aria-modal="true"
                aria-label={t("Экран блокировки")}
                onClick={() => setLocked(false)}
              >
                <div className="lockGlow" />
                <div className="lockTime">
                  {formatTime(now, { hour: "2-digit", minute: "2-digit" })}
                </div>
                <div className="lockDate">
                  {formatDate(now, { weekday: "long", day: "numeric", month: "long" })}
                </div>
                <div className="lockUser">
                  <span className="lockAvatar">R</span>
                  <b>ruston</b>
                </div>
                <div className="lockHint">
                  <LockOpen size={16} />
                  {t("Нажмите или нажмите Enter, чтобы разблокировать")}
                </div>
              </div>
            )}
          </main>
          </NowContext.Provider>
        </div>

        {session && (
          <Welcome
            draft={session.draft}
            replay={session.replay}
            initialStep={session.initialStep}
            leaving={session.leaving}
            motion={opt.motion}
            onChange={onChangeDraft}
            onComplete={handleComplete}
            onCancel={onCancelSetup}
            onExited={handleWelcomeExited}
          />
        )}
      </>
    </System.Provider>
  );
}
