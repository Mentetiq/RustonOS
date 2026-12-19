import { createContext, useContext, useEffect, useRef, useState } from "react";
import {
  Bell,
  Wifi,
  Volume2,
  VolumeX,
  BatteryFull,
  SlidersHorizontal,
  ChevronDown,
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
} from "lucide-react";
import { names, ids, Icon, Star, Crab, Folder, type Id } from "./icons";
import { Content } from "./apps";
import { rememberClip } from "./clip";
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
export function saved<T>(key: string, value: T) {
  const [v, set] = useState<T>(() => {
    try {
      return JSON.parse(localStorage[key]) ?? value;
    } catch {
      return value;
    }
  });
  useEffect(() => {
    localStorage[key] = JSON.stringify(v);
  }, [key, v]);
  return [v, set] as const;
}
export type Doc = { name: string; text: string; trash?: boolean };
const defaults = {
  light: false,
  hue: 0,
  motion: true,
  size: 48,
  volume: 65,
  brightness: 100,
};
type OS = {
  open: (id: Id, arg?: string) => void;
  docs: Doc[];
  update: (d: Doc[]) => void;
  opt: typeof defaults;
  change: (o: Partial<typeof defaults>) => void;
  notify: (s: string) => void;
  run: Id[];
  close: (id: Id) => void;
  now: Date;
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
export default function App() {
  const [opt, setOpt] = saved("rustic-options", defaults),
    [docs, update] = saved<Doc[]>("rustic-docs", [
      {
        name: "Добро пожаловать.md",
        text: "# RusticOS\nFast. Native. Intelligent.\n\nОткройте Rustic AI сочетанием Super + Space.\nЗаметки сохраняются в этом браузере.",
      },
      {
        name: "main.rs",
        text: 'fn main() {\n    println!("Hello, RusticOS!");\n}',
      },
    ]);
  const [wins, setWins] = useState<Win[]>([
      { id: "ai", x: 0, y: 0, min: false, max: false, desk: 1, serial: 0 },
    ]),
    [desk, setDesk] = useState(1),
    [panel, panelSet] = useState(""),
    [query, setQuery] = useState(""),
    [now, tick] = useState(new Date()),
    [alerts, setAlerts] = useState(["RusticOS v0.1 · Рабочий стол готов"]),
    [toast, setToast] = useState("");
  const serial = useRef(1),
    timer = useRef(0);
  const change = (o: Partial<typeof opt>) => setOpt((v) => ({ ...v, ...o }));
  function notify(s: string) {
    setAlerts((a) => [s, ...a]);
    setToast(s);
    clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setToast(""), 2800);
  }
  const patch = (id: Id, o: Partial<Win>) =>
    setWins((a) => a.map((w) => (w.id === id ? { ...w, ...o } : w)));
  const close = (id: Id) => setWins((a) => a.filter((w) => w.id !== id));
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
  function open(id: Id, arg?: string) {
    panelSet("");
    if (id === "zip") {
      const link = document.createElement("a");
      link.href = "./RusticOS.zip";
      link.download = "RusticOS.zip";
      link.click();
      return;
    }
    if (id === "search") {
      setQuery(arg || "");
      panelSet("menu");
      return;
    }
    const sn = serial.current++;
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
  }
  const visible = wins.filter((w) => !w.min && w.desk === desk),
    active = visible[visible.length - 1]?.id;
  useEffect(() => {
    let t = setInterval(() => tick(new Date()), 1000);
    return () => clearInterval(t);
  }, []);
  useEffect(() => {
    function key(e: KeyboardEvent) {
      if (e.key === "Escape") panelSet("");
      if ((e.metaKey || e.altKey || e.ctrlKey) && e.code === "Space") {
        e.preventDefault();
        open("ai");
      }
      if ((e.metaKey || e.ctrlKey) && e.key === "k") {
        e.preventDefault();
        open("search");
      }
    }
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [desk]);
  useEffect(() => {
    function onCopy(e: ClipboardEvent) {
      const el = document.activeElement as
        | HTMLInputElement
        | HTMLTextAreaElement
        | null;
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
  const results = ids.filter((id) =>
    match(names[id] + " " + id + " " + (keywords[id] ?? "")),
  );
  const found = docs.filter((d) => !d.trash && match(d.name + " " + d.text));
  const read = (d: Doc) =>
    open(d.name.endsWith(".rs") ? "code" : "notes", d.name);
  return (
    <System.Provider
      value={{
        open,
        docs,
        update,
        opt,
        change,
        notify,
        run: wins.map((w) => w.id),
        close,
        now,
      }}
    >
      <main
        className={opt.light ? "light" : ""}
        style={
          {
            filter: `brightness(${opt.brightness}%)`,
            "--icon": opt.size + "px",
            "--accent": ["#ffa476", "#72d9ff", "#d7a1ff"][opt.hue],
          } as React.CSSProperties
        }
        onPointerDown={() => panelSet("")}
        onContextMenu={(e) => {
          e.preventDefault();
          toggle("desktop");
        }}
      >
        <div
          className={"wall " + (opt.motion ? "live" : "")}
          style={{ filter: `hue-rotate(${[0, 190, 290][opt.hue]}deg)` }}
        />
        <header onPointerDown={(e) => e.stopPropagation()}>
          <button className="brand" onClick={() => toggle("menu")}>
            <Crab />
            RusticOS
          </button>
          <i />
          <button className="deskBtn" onClick={() => toggle("desk")}>
            Рабочий стол {desk}
            <ChevronDown size={14} />
          </button>
          <button className="date" onClick={() => open("calendar")}>
            {now
              .toLocaleDateString("ru", {
                weekday: "short",
                day: "numeric",
                month: "short",
              })
              .replace(".", "")
              .replace(",", "")}{" "}
            <b>
              {now.toLocaleTimeString("ru", {
                hour: "2-digit",
                minute: "2-digit",
              })}
            </b>
          </button>
          <div className="grow" />
          <button onClick={() => open("search")} title="Поиск">
            <Search size={17} />
          </button>
          <button className="status" onClick={() => toggle("quick")}>
            <Wifi size={18} />
            {opt.volume ? <Volume2 size={18} /> : <VolumeX size={18} />}
            <BatteryFull size={21} />
            <SlidersHorizontal size={17} />
          </button>
          <i />
          <button
            className="bell"
            onClick={() => toggle("bell")}
            title="Уведомления"
          >
            <Bell size={17} />
            {alerts.length > 0 && <em />}
          </button>
        </header>
        <section className="shortcuts">
          {["Домашняя", "Документы", "Корзина"].map((s, i) => (
            <button key={s} onClick={() => open("files", s)}>
              <span>
                {i === 2 ? (
                  <Trash2 size={42} fill="#ddd9" strokeWidth={1.5} />
                ) : (
                  <Folder home={!i} />
                )}
              </span>
              {s}
            </button>
          ))}
        </section>
        {wins.map((w, i) => {
          const ai = w.id === "ai";
          return (
            <section
              key={w.id}
              className={
                "window glass " +
                (ai ? "assistant " : "") +
                (w.max ? "max" : "")
              }
              style={{
                display: w.min || w.desk !== desk ? "none" : "flex",
                zIndex: i + 1,
                left: `calc(50% + ${w.x}px)`,
                top: `calc(50% - 26px + ${w.y}px)`,
              }}
              onContextMenu={(e) => e.stopPropagation()}
              onPointerDown={(e) => {
                e.stopPropagation();
                focus(w.id);
              }}
            >
              <div
                className="titlebar"
                onDoubleClick={() => patch(w.id, { max: !w.max })}
                onPointerDown={(e) => {
                  if ((e.target as HTMLElement).closest("button")) return;
                  e.currentTarget.setPointerCapture(e.pointerId);
                  drag.current = { x: e.clientX - w.x, y: e.clientY - w.y };
                }}
                onPointerMove={(e) => {
                  if (w.max || !e.currentTarget.hasPointerCapture(e.pointerId))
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
                {names[w.id]}
                <div className="grow" />
                <button
                  title="Свернуть"
                  onClick={() => patch(w.id, { min: true })}
                >
                  <Minus />
                </button>
                <button
                  title="Развернуть"
                  onClick={() => patch(w.id, { max: !w.max })}
                >
                  <Square size={13} />
                </button>
                <button title="Закрыть" onClick={() => close(w.id)}>
                  <X />
                </button>
              </div>
              <Content key={w.serial} id={w.id} arg={w.arg} />
            </section>
          );
        })}
        <nav className="glass" onPointerDown={(e) => e.stopPropagation()}>
          {(["menu", ...ids.slice(0, 9)] as const).map((id) => (
            <div
              key={id}
              className={id === "files" || id === "settings" ? "split" : ""}
            >
              <button
                data-label={id === "menu" ? "Приложения" : names[id]}
                aria-label={id === "menu" ? "Приложения" : names[id]}
                onClick={() =>
                  id === "menu"
                    ? toggle("menu")
                    : active === id && !panel
                      ? patch(id, { min: true })
                      : open(id)
                }
              >
                <Icon id={id} />
                {wins.some((w) => w.id === id && w.desk === desk) && <small />}
              </button>
            </div>
          ))}
        </nav>
        {panel && (
          <>
            <div className="shield" />
            <aside
              className={"glass " + panel}
              onPointerDown={(e) => e.stopPropagation()}
            >
              {panel === "menu" ? (
                <>
                  <label className="search">
                    <Search size={18} />
                    <input
                      autoFocus
                      placeholder="Поиск приложений и файлов"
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
                  <div className="apps">
                    {results.map((id) => (
                      <button key={id} onClick={() => open(id)}>
                        <Icon id={id} />
                        {names[id].replace("Rustic ", "")}
                      </button>
                    ))}
                  </div>
                  {query &&
                    found.map((d) => (
                      <button key={d.name} onClick={() => read(d)}>
                        {d.name}
                      </button>
                    ))}
                  {!results.length && !found.length && "Ничего не найдено"}
                </>
              ) : panel === "desk" ? (
                [1, 2, 3].map((n) => (
                  <button
                    key={n}
                    onClick={() => {
                      setDesk(n);
                      panelSet("");
                    }}
                  >
                    <LayoutGrid size={18} />
                    Рабочий стол {n} {n === desk && <Check size={16} />}
                  </button>
                ))
              ) : panel === "quick" ? (
                <>
                  <h3>Быстрые настройки</h3>
                  <label>
                    <Sun />
                    <input
                      type="range"
                      min={35}
                      value={opt.brightness}
                      onChange={(e) => change({ brightness: +e.target.value })}
                    />
                  </label>
                  <label>
                    <Volume2 />
                    <input
                      type="range"
                      value={opt.volume}
                      onChange={(e) => change({ volume: +e.target.value })}
                    />
                  </label>
                  <button onClick={() => change({ light: !opt.light })}>
                    {opt.light ? "Тёмная" : "Светлая"} тема
                  </button>
                  <button onClick={() => open("settings")}>
                    Все настройки
                  </button>
                </>
              ) : panel === "bell" ? (
                <>
                  <h3>Уведомления</h3>
                  {alerts.length ? (
                    <>
                      {alerts.map((a, i) => (
                        <p key={i}>{a}</p>
                      ))}
                      <button onClick={() => setAlerts([])}>Очистить</button>
                    </>
                  ) : (
                    "Нет уведомлений"
                  )}
                </>
              ) : (
                <>
                  <button onClick={() => open("settings")}>
                    Настроить рабочий стол
                  </button>
                  <button
                    onClick={() =>
                      document.fullscreenElement
                        ? document.exitFullscreen()
                        : document.documentElement
                            .requestFullscreen()
                            .catch(() => notify("Полный экран недоступен"))
                    }
                  >
                    <Maximize size={16} /> Полный экран
                  </button>
                  <button onClick={() => open("zip")}>
                    <Download size={16} /> Скачать ZIP
                  </button>
                </>
              )}
            </aside>
          </>
        )}
        {toast && <div className="toast glass">{toast}</div>}
      </main>
    </System.Provider>
  );
}
