import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent as ReactKeyboardEvent,
} from "react";
import {
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  BatteryFull,
  Bell,
  Check,
  CodeXml,
  FilePenLine,
  FolderOpen,
  Globe,
  Lock,
  Mic,
  Minus,
  Moon,
  Search,
  SlidersHorizontal,
  Square,
  Sun,
  Trash2,
  Volume2,
  Wifi,
  X,
  Zap,
} from "lucide-react";
import { Crab, Folder, Icon, Star, type Id } from "../icons";
import {
  CATALOG,
  CATEGORIES,
  PRESETS,
  PRESET_APPS,
  matchPreset,
  type AppCategory,
  type PresetId,
} from "../appCatalog";
import type { SetupDraft } from "../settings";
import { LOCALES, useI18n } from "../i18n";
import "./welcome.css";

const STEP_KEYS = ["Язык", "Приложения", "Тема", "Готово"] as const;

type Props = {
  draft: SetupDraft;
  replay: boolean;
  initialStep?: number;
  leaving: boolean;
  motion: boolean;
  onChange: (patch: Partial<SetupDraft>) => void;
  /** `openSettings` asks the shell to open Ruston Settings after the finish animation. */
  onComplete: (openSettings?: boolean) => void;
  onCancel: () => void;
  onExited: () => void;
};

function usePrefersReducedMotion() {
  const [reduced, setReduced] = useState(() => {
    if (typeof window === "undefined" || !window.matchMedia) return false;
    return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  });
  useEffect(() => {
    if (typeof window === "undefined" || !window.matchMedia) return;
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReduced(mq.matches);
    mq.addEventListener?.("change", update);
    return () => mq.removeEventListener?.("change", update);
  }, []);
  return reduced;
}

export default function Welcome({
  draft,
  replay,
  initialStep = 0,
  leaving,
  motion,
  onChange,
  onComplete,
  onCancel,
  onExited,
}: Props) {
  const { t, info } = useI18n();
  const systemReduced = usePrefersReducedMotion();
  const reduced = systemReduced || !motion;
  const [step, setStep] = useState(() => Math.min(3, Math.max(0, initialStep)));
  const [direction, setDirection] = useState<1 | -1>(1);
  const rootRef = useRef<HTMLDivElement>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const firstRender = useRef(true);

  // Exit timing lives here so the overlay can play its leaving transition and then unmount.
  useEffect(() => {
    if (!leaving) return;
    const ms = reduced ? 190 : 540;
    const id = window.setTimeout(onExited, ms);
    return () => window.clearTimeout(id);
  }, [leaving, reduced, onExited]);

  // Move focus to the new step heading (not on first paint, so the intro stays quiet).
  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }
    // Each step starts at its own top; the language list is often scrolled on small screens.
    if (scrollRef.current) scrollRef.current.scrollTop = 0;
    const id = window.requestAnimationFrame(() =>
      headingRef.current?.focus({ preventScroll: true }),
    );
    return () => window.cancelAnimationFrame(id);
  }, [step]);

  function go(next: number, openSettings = false) {
    if (leaving) return;
    if (next > 3) {
      onComplete(openSettings);
      return;
    }
    if (next < 0) return;
    setDirection(next > step ? 1 : -1);
    setStep(next);
  }

  function onKeyDown(e: ReactKeyboardEvent<HTMLDivElement>) {
    if (leaving) {
      e.preventDefault();
      return;
    }
    if (e.key === "Escape" && replay) {
      e.preventDefault();
      onCancel();
      return;
    }
    const target = e.target as HTMLElement | null;
    const interactive = target?.closest("button, input, textarea, select, a, [role='radio']");
    if (e.key === "Enter" && !interactive) {
      e.preventDefault();
      go(step + 1);
      return;
    }
    if (e.key === "Tab" && rootRef.current) {
      const nodes = Array.from(
        rootRef.current.querySelectorAll<HTMLElement>(
          'button:not([disabled]), input:not([disabled]), [href], [tabindex]:not([tabindex="-1"])',
        ),
      ).filter((el) => el.offsetParent !== null && !el.hasAttribute("inert"));
      if (!nodes.length) return;
      const first = nodes[0];
      const last = nodes[nodes.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    }
  }

  const progress = (step + 1) / 4;
  const primaryLabel = step === 3 ? t("Войти в RustonOS") : t("Продолжить");

  return (
    <div
      ref={rootRef}
      className={[
        "w-root",
        draft.light ? "is-light" : "is-dark",
        leaving ? "is-leaving" : "",
        reduced ? "reduce-motion" : "",
      ].join(" ")}
      role="dialog"
      aria-modal="true"
      aria-labelledby="welcome-title"
      dir={info.dir}
      onKeyDown={onKeyDown}
    >
      <div className="w-backdrop" aria-hidden="true">
        <div className="w-photo" />
        <div className="w-tint w-tint-dark" />
        <div className="w-tint w-tint-light" />
        <div className="w-glow w-glow-a" />
        <div className="w-glow w-glow-b" />
        <div className="w-sun" />
        <div className="w-grain" />
        <div className="w-vignette" />
      </div>

      <div className="w-frame">
        <div className="w-top">
          <div className="w-brand">
            <span className="w-brand-mark">
              <Crab />
            </span>
            <span className="w-brand-name">RustonOS</span>
            <span className="w-brand-sep" aria-hidden="true" />
            <span className="w-brand-tag">{t("Настройка системы")}</span>
          </div>
          {replay ? (
            <button
              type="button"
              className="w-close"
              onClick={onCancel}
              disabled={leaving}
              aria-label={t("Закрыть настройку")}
              title={t("Закрыть настройку")}
            >
              <X size={18} />
            </button>
          ) : (
            <span className="w-top-spacer" />
          )}
        </div>

        <div className="w-progress">
          <ol className="w-steps">
            {STEP_KEYS.map((key, i) => {
              const label = t(key);
              const state = i === step ? "active" : i < step ? "done" : "todo";
              return (
                <li key={key} className={state} aria-current={i === step ? "step" : undefined}>
                  <span className="w-step-num">{state === "done" ? <Check size={13} /> : i + 1}</span>
                  <span className="w-step-label">{label}</span>
                </li>
              );
            })}
          </ol>
          <span className="w-step-count">{t("Шаг {n} из {total}", { n: step + 1, total: 4 })}</span>
          <span className="w-bar" aria-hidden="true">
            <i style={{ transform: `scaleX(${progress})` }} />
          </span>
        </div>

        <div className="w-layout">
          <section className="w-panel">
            <div className="w-panel-scroll" ref={scrollRef}>
              <div
                key={step}
                className={`w-step ${direction < 0 ? "back" : "forward"}`}
              >
                <h1 id="welcome-title" className="w-title" ref={headingRef} tabIndex={-1}>
                  {step === 0 && t("Выберите язык системы")}
                  {step === 1 && t("Что установить?")}
                  {step === 2 && t("Выберите тему")}
                  {step === 3 && t("Всё готово")}
                </h1>

                {step === 0 && (
                  <LanguageStep
                    value={draft.locale}
                    onSelect={(locale) => onChange({ locale })}
                  />
                )}
                {step === 1 && (
                  <AppsStep
                    installed={draft.installed}
                    onInstalled={(installed) => onChange({ installed })}
                  />
                )}
                {step === 2 && (
                  <ThemeStep light={draft.light} onPick={(light) => onChange({ light })} />
                )}
                {step === 3 && (
                  <ReadyStep
                    draft={draft}
                    onEnter={() => go(4)}
                    onOpenSettings={() => go(4, true)}
                  />
                )}
              </div>
            </div>

            <div className="w-actions">
              {step > 0 ? (
                <button
                  type="button"
                  className="w-btn ghost"
                  onClick={() => go(step - 1)}
                  disabled={leaving}
                >
                  <ArrowLeft size={17} className="rtl-flip" />
                  {t("Назад")}
                </button>
              ) : (
                <span className="w-actions-spacer" />
              )}
              {step < 3 ? (
                <button
                  type="button"
                  className="w-btn primary"
                  onClick={() => go(step + 1)}
                  disabled={leaving}
                >
                  {primaryLabel}
                  <ArrowRight size={17} className="rtl-flip" />
                </button>
              ) : (
                <span className="w-actions-end" />
              )}
            </div>
          </section>

          <DesktopPreview draft={draft} step={step} />
        </div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Step 1 — Language                                                   */
/* ------------------------------------------------------------------ */

function LanguageStep({
  value,
  onSelect,
}: {
  value: string;
  onSelect: (locale: SetupDraft["locale"]) => void;
}) {
  const { t } = useI18n();
  const [query, setQuery] = useState("");
  const q = query.trim().toLowerCase();
  const list = useMemo(
    () =>
      LOCALES.filter((l) => {
        if (!q) return true;
        return (
          l.native.toLowerCase().includes(q) ||
          l.english.toLowerCase().includes(q) ||
          l.code.toLowerCase().includes(q)
        );
      }),
    [q],
  );

  return (
    <>
      <p className="w-sub">{t("Интерфейс, даты и приложения переведутся сразу. Язык можно сменить позже в настройках.")}</p>

      <label className="w-search">
        <Search size={17} aria-hidden="true" />
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={t("Найти язык")}
          aria-label={t("Найти язык")}
          autoComplete="off"
          spellCheck={false}
        />
      </label>

      <div className="w-lang-grid" role="radiogroup" aria-label={t("Выберите язык системы")}>
        {list.map((l) => (
          <label className="w-lang" key={l.code}>
            <input
              type="radio"
              name="welcome-locale"
              value={l.code}
              checked={value === l.code}
              onChange={() => onSelect(l.code as SetupDraft["locale"])}
            />
            <span className="w-lang-code" aria-hidden="true">
              {l.code.split("-")[0].toUpperCase()}
            </span>
            <span className="w-lang-copy" lang={l.code} dir={l.dir}>
              <b>{l.native}</b>
              <small>{l.english}</small>
            </span>
            <span className="w-lang-check" aria-hidden="true">
              <Check size={18} strokeWidth={2.6} />
            </span>
          </label>
        ))}
      </div>
      {!list.length && <p className="w-empty">{t("Язык не найден")}</p>}
    </>
  );
}

/* ------------------------------------------------------------------ */
/* Step 2 — Apps                                                       */
/* ------------------------------------------------------------------ */

function AppsStep({
  installed,
  onInstalled,
}: {
  installed: Id[];
  onInstalled: (installed: Id[]) => void;
}) {
  const { t, appNames } = useI18n();
  const preset = matchPreset(installed);
  const core = CATALOG.filter((a) => a.core);
  const optional = CATALOG.filter((a) => !a.core);

  function applyPreset(id: PresetId) {
    onInstalled([...PRESET_APPS[id]]);
  }

  function toggle(id: Id) {
    const next = installed.includes(id)
      ? installed.filter((x) => x !== id)
      : CATALOG.filter((a) => installed.includes(a.id) || a.id === id).map((a) => a.id);
    onInstalled(next);
  }

  return (
    <>
      <p className="w-sub">
        {t("Отметьте приложения, которые нужны с первого дня. Остальные можно добавить позже в настройках или Rustic Store.")}
      </p>

      <div className="w-presets" role="group" aria-label={t("Набор приложений")}>
        {PRESETS.map((p) => (
          <button
            key={p.id}
            type="button"
            className="w-preset"
            aria-pressed={preset === p.id}
            onClick={() => applyPreset(p.id)}
          >
            <b>{t(p.label)}</b>
            <small>{t(p.hint)}</small>
          </button>
        ))}
      </div>

      <div className="w-meta-row">
        <span className="w-count" aria-live="polite">
          {t("Выбрано: {n} из {total}", { n: installed.length, total: CATALOG.length })}
        </span>
        {preset === "custom" && <span className="w-badge-custom">{t("Свой набор")}</span>}
      </div>

      <p className="w-core-note">
        Здесь — встроенные приложения оболочки. Полный каталог из 73 внешних программ и альтернатив
        (RSCode / Zed / Lapce, rusty-painter / Pixelorama, ArtCraft и др.) открывается в Rustic Store
        во вкладке «Список RustonOS · 73»; в образе ничего не предустанавливается.
      </p>

      <div className="w-core">
        <div className="w-core-head">
          <b>{t("Базовое")}</b>
          <Lock size={13} aria-hidden="true" />
        </div>
        <div className="w-core-list">
          {core.map((a) => (
            <span className="w-core-item" key={a.id}>
              <span className="w-app-icon">
                <Icon id={a.id} />
              </span>
              <span>{appNames[a.id]}</span>
            </span>
          ))}
        </div>
        <p className="w-core-note">{t("Эти приложения нужны для работы системы и всегда установлены.")}</p>
      </div>

      {CATEGORIES.map((cat) => {
        const apps = optional.filter((a) => a.category === (cat.id as AppCategory));
        if (!apps.length) return null;
        return (
          <div key={cat.id}>
            <h2 className="w-group-title">{t(cat.label)}</h2>
            <div className="w-app-grid">
              {apps.map((a) => {
                const on = installed.includes(a.id);
                return (
                  <button
                    key={a.id}
                    type="button"
                    className="w-app"
                    aria-pressed={on}
                    onClick={() => toggle(a.id)}
                  >
                    <span className="w-app-icon">
                      <Icon id={a.id} />
                    </span>
                    <span className="w-app-copy">
                      <b>{appNames[a.id]}</b>
                      <small>{t(a.desc)}</small>
                    </span>
                    <span className="w-check" aria-hidden="true">
                      <Check size={15} strokeWidth={3} />
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        );
      })}
    </>
  );
}

/* ------------------------------------------------------------------ */
/* Step 3 — Theme                                                      */
/* ------------------------------------------------------------------ */

function ThemeStep({ light, onPick }: { light: boolean; onPick: (light: boolean) => void }) {
  const { t } = useI18n();
  return (
    <>
      <p className="w-sub">
        {t("Оформление применяется сразу. Позже тему можно переключить в быстрых настройках.")}
      </p>
      <div className="w-theme-grid" role="radiogroup" aria-label={t("Выберите тему")}>
        {[
          {
            value: false,
            label: t("Тёмная"),
            desc: t("Тихий вечер, глубокие тени и тёплые блики заката."),
            icon: <Moon size={17} />,
            art: "dark" as const,
          },
          {
            value: true,
            label: t("Светлая"),
            desc: t("Тёплый рассвет, мягкое стекло и чистые светлые поверхности."),
            icon: <Sun size={17} />,
            art: "light" as const,
          },
        ].map((opt) => (
          <label className={`w-theme-card ${opt.art}`} key={opt.art}>
            <input
              type="radio"
              name="welcome-theme"
              checked={light === opt.value}
              onChange={() => onPick(opt.value)}
            />
            <span className={`w-theme-art ${opt.art}`} aria-hidden="true">
              <span className="w-theme-art-photo" />
              <span className="w-theme-art-veil" />
              <span className="w-theme-art-bar" />
              <span className="w-theme-art-win">
                <i />
                <i />
              </span>
              <span className="w-theme-art-dock">
                <i />
                <i />
                <i />
                <i />
              </span>
            </span>
            <span className="w-theme-meta">
              <span className="w-theme-name">
                <span className="w-theme-icon">{opt.icon}</span>
                <b>{opt.label}</b>
              </span>
              <span className="w-theme-mark" aria-hidden="true">
                <Check size={16} strokeWidth={2.8} />
              </span>
            </span>
            <span className="w-theme-desc">{opt.desc}</span>
          </label>
        ))}
      </div>
    </>
  );
}

/* ------------------------------------------------------------------ */
/* Step 4 — Ready                                                      */
/* ------------------------------------------------------------------ */

function ReadyStep({
  draft,
  onEnter,
  onOpenSettings,
}: {
  draft: SetupDraft;
  onEnter: () => void;
  onOpenSettings: () => void;
}) {
  const { t, appNames, info } = useI18n();
  const selected = CATALOG.filter((a) => draft.installed.includes(a.id));
  const shown = selected.slice(0, 8);

  return (
    <div className="w-ready">
      <div className="w-ready-hero">
        <span className="w-ready-mark">
          <span className="w-celebrate" aria-hidden="true">
            {Array.from({ length: 10 }, (_, i) => (
              <i key={i} style={{ "--i": i } as CSSProperties} />
            ))}
          </span>
          <span className="w-ready-medal" aria-hidden="true">
            <Star />
          </span>
        </span>
        <p className="w-sub w-ready-sub">
          {t("RustonOS настроен. Рабочий стол уже ждёт вас.")}
        </p>
      </div>

      <dl className="w-summary">
        <div className="w-summary-row">
          <dt>{t("Язык")}</dt>
          <dd>
            <span className="w-summary-value" lang={info.code} dir={info.dir}>
              {info.native}
            </span>
            <span className="w-summary-note">{info.english}</span>
          </dd>
        </div>
        <div className="w-summary-row">
          <dt>{t("Приложения")}</dt>
          <dd>
            <span className="w-summary-icons" aria-hidden="true">
              {shown.map((a) => (
                <span className="w-summary-icon" key={a.id} title={appNames[a.id]}>
                  <Icon id={a.id} />
                </span>
              ))}
            </span>
            <span className="w-summary-value">
              {t("Приложений: {n}", { n: selected.length })}
            </span>
          </dd>
        </div>
        <div className="w-summary-row">
          <dt>{t("Тема")}</dt>
          <dd>
            <span className="w-summary-value">
              {draft.light ? t("Светлая") : t("Тёмная")}
            </span>
          </dd>
        </div>
      </dl>

      <p className="w-ready-note">{t("Набор приложений и язык можно изменить в Ruston Settings.")}</p>

      <div className="w-ready-cta">
        <button type="button" className="w-btn primary w-btn-big" onClick={onEnter}>
          {t("Войти в RustonOS")}
          <ArrowRight size={18} className="rtl-flip" />
        </button>
        <button
          type="button"
          className="w-btn ghost w-ready-settings"
          onClick={onOpenSettings}
        >
          <SlidersHorizontal size={16} />
          {t("Открыть Ruston Settings")}
        </button>
        <span className="w-ready-hint">
          <kbd>Enter</kbd> {t("Нажмите Enter, чтобы войти")}
        </span>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Live desktop preview                                                */
/* ------------------------------------------------------------------ */

const AI_ACTIONS = [
  ["Организовать файлы", FolderOpen, "#ffb562"],
  ["Написать код", CodeXml, "#aa9afe"],
  ["Найти документ", Search, "#78beff"],
  ["Проверить систему", Zap, "#ffce66"],
  ["Создать заметку", FilePenLine, "#6edab3"],
  ["Открыть сайт", Globe, "#78ceff"],
] as const;

const SHORTCUTS = ["Домашняя", "Документы", "Корзина"] as const;

/** Mirrors the shell's pinned dock apps (App.tsx): Files, Browser, Store, Clock; Settings last. */
const DOCK_PINNED: Id[] = ["files", "browser", "store", "clock"];

function DesktopPreview({ draft, step }: { draft: SetupDraft; step: number }) {
  const { t, appNames, formatDate, formatTime } = useI18n();
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 30_000);
    return () => window.clearInterval(id);
  }, []);

  const ordered = CATALOG.filter((a) => draft.installed.includes(a.id)).map((a) => a.id);
  const pinned = DOCK_PINNED.filter((id) => ordered.includes(id));
  const extras = ordered
    .filter((id) => id !== "settings" && !DOCK_PINNED.includes(id))
    .slice(0, Math.max(0, 8 - pinned.length));
  const dock: ("menu" | Id)[] = [
    "menu",
    ...pinned,
    ...extras,
    ...(ordered.includes("settings") ? (["settings"] as Id[]) : []),
  ];
  // The shell opens Rustic AI on a fresh desktop, so it appears only when AI is installed.
  const showAi = ordered.includes("ai");

  const day = formatDate(now, { weekday: "short", day: "numeric", month: "short" })
    .replace(".", "")
    .replace(",", "");
  const time = formatTime(now, { hour: "2-digit", minute: "2-digit", hour12: false });
  const langInfo = LOCALES.find((l) => l.code === draft.locale) ?? LOCALES[0];

  return (
    <div className="w-preview" role="group" aria-label={t("Предпросмотр рабочего стола")}>
      <div className="w-preview-head" aria-hidden="true">
        <span className="w-preview-dot" />
        {t("Предпросмотр рабочего стола")}
      </div>
      <div className="w-preview-stage">
        <div className="w-preview-glow" aria-hidden="true" />
        <div className="w-screen" aria-hidden="true">
          <div className="w-desk">
            <div className="w-wall" />

            <div className="w-taskbar">
              <span className="w-tb-brand">
                <Crab />
              </span>
              <span className="w-tb-spacer" />
              <span className="w-tb-ico">
                <Search />
              </span>
              <span className="w-tb-ico">
                <Wifi />
              </span>
              <span className="w-tb-ico">
                <Volume2 />
              </span>
              <span className="w-tb-ico">
                <BatteryFull />
              </span>
              <span className="w-tb-ico">
                <SlidersHorizontal />
              </span>
              <span className="w-tb-ico">
                <Bell />
              </span>
              <span className="w-tb-date">
                <span>{day}</span>
                <b>{time}</b>
              </span>
            </div>

            <div className="w-shortcuts">
              {SHORTCUTS.map((key, i) => (
                <span className="w-shortcut" key={key}>
                  <span className="w-shortcut-icon">
                    {i === 2 ? (
                      <Trash2 className="w-shortcut-trash" fill="#ddd9" strokeWidth={1.5} />
                    ) : (
                      <Folder home={i === 0} />
                    )}
                  </span>
                  <span className="w-shortcut-label">{t(key)}</span>
                </span>
              ))}
            </div>

            {showAi && (
              <div className="w-ai">
                <div className="w-ai-bar">
                  <span className="w-ai-mini">
                    <Star />
                  </span>
                  <span className="w-ai-title">{appNames.ai}</span>
                  <span className="w-ai-grow" />
                  <span className="w-ai-ctl">
                    <Minus />
                  </span>
                  <span className="w-ai-ctl">
                    <Square />
                  </span>
                  <span className="w-ai-ctl">
                    <X />
                  </span>
                </div>
                <div className="w-ai-body">
                  <div className="w-ai-welcome">
                    <span className="w-ai-spark">
                      <Star />
                    </span>
                    <b className="w-ai-h">{t("Чем могу помочь?")}</b>
                    <div className="w-ai-actions">
                      {AI_ACTIONS.map(([key, I, color]) => (
                        <span className="w-ai-action" key={key}>
                          <I color={color} />
                          {t(key)}
                        </span>
                      ))}
                    </div>
                  </div>
                  <div className="w-ai-ask">
                    <span className="w-ai-ph">{t("Спроси что-нибудь...")}</span>
                    <span className="w-ai-ask-ico">
                      <Mic />
                    </span>
                    <span className="w-ai-send">
                      <ArrowUp />
                    </span>
                  </div>
                  <div className="w-ai-foot">
                    <span className="w-ai-status">
                      <i />
                      {t("Локальный режим")}
                    </span>
                    <span className="w-ai-grow" />
                    <kbd>Super</kbd>
                    <span>+</span>
                    <kbd>Space</kbd>
                  </div>
                </div>
              </div>
            )}

            <div className="w-dock">
              {dock.map((id) => (
                <span
                  className={
                    "w-dock-item" + (id === "files" || id === "settings" ? " split" : "")
                  }
                  key={id}
                >
                  <span className="w-dock-icon">
                    <Icon id={id} />
                    {id === "ai" && showAi && <i className="w-dock-dot" />}
                  </span>
                </span>
              ))}
            </div>
          </div>
        </div>
      </div>
      <div className="w-preview-foot" aria-hidden="true">
        <span className="w-preview-chip">{t("Язык")}: {langInfo.native}</span>
        <span className="w-preview-chip">
          {t("Тема")}: {draft.light ? t("Светлая") : t("Тёмная")}
        </span>
        <span className="w-preview-chip">{t("Приложений: {n}", { n: ordered.length })}</span>
      </div>
      <span className="w-sr-only" aria-live="polite">
        {step === 1
          ? t("Приложений: {n}", { n: ordered.length })
          : step === 2
            ? `${t("Тема")}: ${draft.light ? t("Светлая") : t("Тёмная")}`
            : ""}
      </span>
    </div>
  );
}
