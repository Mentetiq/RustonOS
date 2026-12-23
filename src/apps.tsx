import {
  useEffect,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
} from "react";
import {
  FolderOpen,
  CodeXml,
  Search,
  Zap,
  FilePenLine,
  Globe,
  ArrowUp,
  Mic,
  ArrowLeft,
  ArrowRight,
  RotateCw,
  ExternalLink,
  Trash2,
  FileText,
  Plus,
  X,
  Download,
  Star as Bookmark,
  Check,
  Clapperboard,
  Brush,
  Eraser,
  Undo2,
  ClipboardPaste,
  LockKeyhole,
  LockOpen,
  Eye,
  EyeOff,
  Copy,
  Package,
  Archive as ArchiveIcon,
  Camera,
  Video,
  Circle,
  Square,
  KeyRound,
  ShieldCheck,
  Play,
} from "lucide-react";
import { unzipSync, zipSync } from "fflate";
import { saved, useOS, type Doc } from "./App";
import { ids, Star, Icon, type Id } from "./icons";
import { appDescription, CATALOG_BY_ID, CATALOG_IDS } from "./appCatalog";
import { useI18n } from "./i18n";
import {
  CLIP_EVENT,
  clearClips,
  readClips,
  rememberClip,
  uid,
  writeClips,
  type ClipItem,
} from "./clip";
import { copyText, downloadBlob, downloadBytes, fmtSize } from "./utils/browser";
import { useNow } from "./now";
import { requestStoreSearch } from "./links";
import { formatUptime, gbFromKb, useSystemInfo } from "./system";
import StoreApp from "./store";
import PrismApp from "./prism";
import ArgusApp from "./argus";
import RustyFilesApp from "./rustyfiles";
import RustyardHome from "./rustyardHome";
import ClockApp from "./clock/ClockApp";
import SettingsApp from "./settings/SettingsApp";

const te = new TextEncoder();
const td = new TextDecoder();
const actions = [
  ["Организовать файлы", FolderOpen, "#ffb562", "rustyfiles"],
  ["Написать код", CodeXml, "#aa9afe", "rscode"],
  ["Найти документ", Search, "#78beff", "search"],
  ["Проверить систему", Zap, "#ffce66", "argus"],
  ["Создать заметку", FilePenLine, "#6edab3", "typst"],
  ["Открыть сайт", Globe, "#78ceff", "firefox"],
] as const;
function AI() {
  const { open, opt, change, notify, docs, run, appNames } = useOS(),
    { t, info, formatDate } = useI18n(),
    [text, set] = useState(""),
    [log, write] = useState<string[]>([]),
    [busy, wait] = useState(false),
    [listening, listen] = useState(false);
  const model = localStorage.model,
    history = useRef<HTMLDivElement>(null);
  useEffect(() => {
    history.current?.scrollTo(0, history.current.scrollHeight);
  }, [log, busy]);

  /** Localized trigger words for an intent, stored as a comma-separated list per locale. */
  const words = (key: string) =>
    t(`__intent.${key}`)
      .toLowerCase()
      .split(/[,，、]/)
      .map((w) => w.trim())
      .filter(Boolean);
  async function send(s: string) {
    s = s.trim();
    if (!s || busy) return;
    set("");
    const q = s.toLowerCase();
    let answer = "";
    const app =
      (CATALOG_IDS.find(
        (id) => q.includes(id) || q.includes(appNames[id].toLowerCase()),
      ) as Id | undefined) ||
      (CATALOG_IDS.find((id) => words(id).some((w) => q.includes(w))) as
        | Id
        | undefined);
    const hasWord = (key: string) => words(key).some((w) => q.includes(w));
    const startsWithWord = (key: string) => words(key).some((w) => q.startsWith(w));
    if (hasWord("search") && startsWithWord("search")) {
      open("search", s.split(/\s+/).slice(1).join(" "));
      return;
    }
    if (hasWord("theme")) {
      const wantLight = hasWord("light");
      const wantDark = hasWord("dark");
      change({
        light: wantLight && !wantDark ? true : wantDark && !wantLight ? false : !opt.light,
      });
      answer = t("Тема изменена.");
    } else if (hasWord("system"))
      answer = t(
        "Открыто приложений: {apps}. Документов: {docs}. Логических ядер доступно браузеру: {cores}. Для подробностей откройте Rustic Monitor.",
        {
          apps: run.length,
          docs: docs.filter((d) => !d.trash).length,
          cores: navigator.hardwareConcurrency,
        },
      );
    else if (
      hasWord("open") &&
      q.match(/https?:\/\/|\.[a-z]{2,}/)
    ) {
      open("firefox", s.split(" ").pop());
      return;
    } else if (app && app !== "qwark") {
      open(app);
      return;
    } else if (hasWord("time")) answer = formatDate(new Date(), { dateStyle: "medium", timeStyle: "short" });
    else if (model) {
      wait(true);
      write([...log, s]);
      try {
        const res = await fetch("http://localhost:11434/api/chat", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            model,
            stream: false,
            messages: [...log, s].map((content, i) => ({
              role: i % 2 ? "assistant" : "user",
              content,
            })),
          }),
          signal: AbortSignal.timeout(90000),
        });
        answer = (await res.json()).message.content;
      } catch {
        answer = t(
          "Нет ответа от Ollama. Проверьте имя модели, запуск локального сервера и разрешение доступа из браузера.",
        );
      }
      wait(false);
    } else
      answer = t(
        "Я могу открыть приложение, найти файл, сменить тему или проверить систему. Например: «Открой терминал» или «Найди main». Для свободного диалога укажите модель Ollama в настройках.",
      );
    write([...log, s, answer]);
  }
  function voice() {
    const Rec =
      (window as any).SpeechRecognition ||
      (window as any).webkitSpeechRecognition;
    if (!Rec) return notify(t("Браузер не поддерживает распознавание речи"));
    const r = new Rec();
    r.lang = info.speech;
    r.onresult = (e: any) => set(e.results[0][0].transcript);
    r.onerror = () =>
      notify(t("Не удалось распознать речь. Проверьте доступ к микрофону."));
    r.onend = () => listen(false);
    listen(true);
    r.start();
  }
  return (
    <div className="aiBody">
      {!log.length ? (
        <div className="welcome">
          <div className="spark">
            <Star />
          </div>
          <h1>{t("Чем могу помочь?")}</h1>
          <div className="actions">
            {actions.map(([s, I, color, id]) => (
              <button key={id} onClick={() => open(id)}>
                <I size={19} color={color} />
                {t(s)}
              </button>
            ))}
          </div>
        </div>
      ) : (
        <div ref={history} className="chat">
          <button disabled={busy} onClick={() => write([])}>
            + {t("Новый диалог")}
          </button>
          {log.map((t, i) => (
            <p key={i}>{t}</p>
          ))}
          {busy && t("Думаю…")}
        </div>
      )}
      <form
        className="ask"
        onSubmit={(e) => {
          e.preventDefault();
          send(text);
        }}
      >
        <input
          value={text}
          onChange={(e) => set(e.target.value)}
          placeholder={t("Спроси что-нибудь...")}
        />
        <button
          type="button"
          disabled={listening}
          title={t("Голосовой ввод")}
          onClick={voice}
        >
          <Mic size={20} color={listening ? "orange" : "currentColor"} />
        </button>
        <button className="send" disabled={busy} aria-label={t("Отправить")}>
          <ArrowUp size={21} />
        </button>
      </form>
      <footer>
        <button onClick={() => open("settings")}>
          <i />
          {model ? "Ollama · " + model : t("Локальный режим")}
        </button>
        <span />
        <kbd>Super</kbd> + <kbd>Space</kbd>
      </footer>
    </div>
  );
}
function Files({ arg }: { arg?: string }) {
  const { docs, open, update } = useOS(),
    { t } = useI18n(),
    [dir, go] = useState(arg || "Домашняя"),
    [q, set] = useState("");
  const trash = dir === "Корзина",
    list = docs.filter(
      (d) =>
        !!d.trash === trash && d.name.toLowerCase().includes(q.toLowerCase()),
    );
  return (
    <div className="box two">
      <div className="side">
        {["Домашняя", "Документы", "Изображения", "Корзина"].map((n) => (
          <button
            key={n}
            className={dir === n ? "selected" : ""}
            onClick={() => (n === "Изображения" ? open("gallery") : go(n))}
          >
            {t(n)}
          </button>
        ))}
      </div>
      <div className="pane">
        <div className="row">
          <input
            placeholder={t("Поиск файлов")}
            value={q}
            onChange={(e) => set(e.target.value)}
          />
          {!trash && (
            <button onClick={() => open("notes", "new")}>
              <Plus />
              {t("Создать")}
            </button>
          )}
        </div>
        {dir === "Домашняя" && !q && (
          <>
            <button onClick={() => go("Документы")}>
              <FolderOpen color="skyblue" />
              {t("Документы")}
            </button>
            <button onClick={() => open("gallery")}>
              <FolderOpen color="skyblue" />
              {t("Изображения")}
            </button>
          </>
        )}
        {list.map((d) => (
          <div className="row" key={d.name}>
            <button
              className="grow"
              onClick={() =>
                !trash &&
                open(d.name.endsWith(".rs") ? "code" : "notes", d.name)
              }
            >
              <FileText />
              {d.name}
            </button>
            {trash && (
              <button
                onClick={() =>
                  update(
                    docs.map((x) => (x === d ? { ...x, trash: false } : x)),
                  )
                }
              >
                {t("Вернуть")}
              </button>
            )}
            <button
              title={t("Удалить")}
              onClick={() => {
                if (
                  confirm(
                    t(trash ? "Удалить файл навсегда?" : "Переместить в корзину?"),
                  )
                )
                  update(
                    trash
                      ? docs.filter((x) => x !== d)
                      : docs.map((x) => (x === d ? { ...x, trash: true } : x)),
                  );
              }}
            >
              <Trash2 size={17} />
            </button>
          </div>
        ))}
        {!list.length && t("Файлов нет")}
      </div>
    </div>
  );
}
function Editor({ arg, code }: { arg?: string; code: boolean }) {
  const { docs, update, open, notify } = useOS();
  const { t } = useI18n();
  const group = docs.filter((d) => !d.trash && d.name.endsWith(".rs") === code);
  const [doc, choose] = useState<Doc | undefined>(() =>
    arg ? group.find((d) => d.name === arg) : group[0],
  );
  const [name, title] = useState(doc?.name || ""),
    [text, set] = useState(doc?.text || ""),
    [preview, show] = useState(false);
  function pick(d?: Doc) {
    choose(d);
    title(d?.name || "");
    set(d?.text || "");
    show(false);
  }
  function save() {
    let n =
      name.trim() || (code ? "code" : t("Заметка {n}", { n: docs.length + 1 }));
    if (!n.includes(".")) n += code ? ".rs" : ".md";
    if (docs.some((d) => d.name === n && d.name !== doc?.name))
      return notify(t("Это имя уже занято"));
    const entry = { text, name: n };
    update([...docs.filter((d) => d.name !== doc?.name), entry]);
    pick(entry);
    notify(t("Сохранено: {name}", { name: n }));
  }
  return (
    <div className="box two">
      <div className="side">
        <button onClick={() => pick()}>
          <Plus /> {t("Новый")}
        </button>
        {group.map((d) => (
          <button key={d.name} onClick={() => pick(d)}>
            {d.name}
          </button>
        ))}
      </div>
      <div className="pane flex flex-col">
        <div className="row">
          <input
            value={name}
            onChange={(e) => title(e.target.value)}
            placeholder={t("Имя файла")}
          />
          {!code && (
            <button onClick={() => show(!preview)}>
              {preview ? t("Правка") : t("Просмотр")}
            </button>
          )}
          <button onClick={save}>{t("Сохранить")}</button>
        </div>
        {preview ? (
          <article>
            {text
              .split("\n")
              .map((l, i) =>
                l.startsWith("# ") ? (
                  <h2 key={i}>{l.slice(2)}</h2>
                ) : (
                  <p key={i}>{l}</p>
                ),
              )}
          </article>
        ) : (
          <textarea
            className={code ? "mono" : ""}
            autoFocus
            value={text}
            placeholder={code ? "fn main() { }" : t("Начните писать…")}
            onChange={(e) => set(e.target.value)}
          />
        )}
        <div className="row">
          <a
            download={name || "text.txt"}
            href={"data:text/plain;charset=utf-8," + encodeURIComponent(text)}
          >
            <Download size={17} /> {t("Скачать")}
          </a>
          <button onClick={() => open("ai")}>Rustic AI</button>
        </div>
      </div>
    </div>
  );
}
function Browser({ arg }: { arg?: string }) {
  const { t } = useI18n();
  const home = "https://rustyard.store",
    normalize = (s: string) =>
      /^https?:\/\//i.test(s)
        ? s
        : s.includes(".")
          ? "https://" + s
          : "https://www.google.com/search?q=" + encodeURIComponent(s);
  const [tabs, set] = saved("rustic-tabs", [home]),
    [i, index] = useState(0),
    [addr, type] = useState(tabs[0]),
    [past, back] = useState<string[]>([]),
    [future, forward] = useState<string[]>([]),
    [reload, refresh] = useState(0),
    [marks, save] = saved<string[]>("bookmarks", []),
    [list, show] = useState(false);
  const url = tabs[i];
  function go(u: string, hist = true) {
    if (hist) {
      back([...past, url]);
      forward([]);
    }
    set(tabs.map((t, n) => (n === i ? u : t)));
    type(u);
    show(false);
  }
  useEffect(() => {
    if (arg) go(normalize(arg));
  }, []);
  function select(n: number, arr: string[]) {
    index(n);
    type(arr[n]);
    set(arr);
    back([]);
    forward([]);
  }
  return (
    <div className="box browser">
      <div className="row overflow-auto">
        {tabs.map((t, n) => (
          <div key={n} className={"row " + (i === n ? "selected" : "")}>
            <button onClick={() => select(n, tabs)}>
              {t.split("/")[2]?.slice(0, 16)}
            </button>
            {tabs.length > 1 && (
              <button
                onClick={() =>
                  select(
                    0,
                    tabs.filter((_, j) => j !== n),
                  )
                }
              >
                <X size={14} />
              </button>
            )}
          </div>
        ))}
        <button onClick={() => select(tabs.length, [...tabs, home])}>
          <Plus />
        </button>
      </div>
      <form
        className="row"
        onSubmit={(e) => {
          e.preventDefault();
          go(normalize(addr));
        }}
      >
        <button
          type="button"
          disabled={!past.length}
          onClick={() => {
            forward([url, ...future]);
            go(past[past.length - 1], false);
            back(past.slice(0, -1));
          }}
        >
          <ArrowLeft />
        </button>
        <button
          type="button"
          disabled={!future.length}
          onClick={() => {
            back([...past, url]);
            go(future[0], false);
            forward(future.slice(1));
          }}
        >
          <ArrowRight />
        </button>
        <button type="button" onClick={() => refresh(reload + 1)}>
          <RotateCw />
        </button>
        <input value={addr} onChange={(e) => type(e.target.value)} />
        <button
          type="button"
          title={t("Закладка")}
          onClick={() =>
            save(
              marks.includes(url)
                ? marks.filter((m) => m !== url)
                : [...marks, url],
            )
          }
        >
          <Bookmark fill={marks.includes(url) ? "orange" : "none"} />
        </button>
        <a href={url} target="_blank" rel="noreferrer">
          <ExternalLink />
        </a>
      </form>
      <div className="row text-xs">
        <button onClick={() => show(!list)}>
          {t("Закладки ({n})", { n: marks.length })}
        </button>
        <a href={url} target="_blank" rel="noreferrer">
          {t("Сайт не встроился? Открыть отдельно ↗")}
        </a>
      </div>
      {list &&
        marks.map((m) => (
          <button key={m} onClick={() => go(m)}>
            {m}
          </button>
        ))}
      {url.replace(/\/+$/, "") === home ? (
        <RustyardHome onNavigate={(u) => go(normalize(u))} />
      ) : (
        <iframe
          title="Rustic Browser"
          key={reload + url}
          src={url}
          sandbox="allow-forms allow-scripts allow-popups allow-same-origin"
        />
      )}
    </div>
  );
}
function Terminal() {
  const { open, docs } = useOS(),
    { t, formatDate } = useI18n(),
    [out, print] = useState([
      t("RustonOS · Виртуальный терминал\nВведите help для списка команд."),
    ]),
    [line, set] = useState("");
  const ref = useRef<HTMLDivElement>(null);
  return (
    <div
      className="box mono console"
      ref={ref}
      onClick={() => ref.current?.querySelector("input")?.focus()}
    >
      {out.map((s, i) => (
        <p key={i}>{s}</p>
      ))}
      <form
        className="row"
        onSubmit={(e) => {
          e.preventDefault();
          const [cmd, ...args] = line.trim().split(" "),
            s = args.join(" "),
            files = docs.filter((d) => !d.trash);
          let result: Record<string, string> = {
            help: t(
              "ls · cat <файл> · date · echo · pwd · whoami · uname · clear · open <приложение>\n",
            ) + ids.join(", "),
            ls: files.map((d) => d.name).join("  "),
            cat: files.find((d) => d.name === s)?.text ?? t("Файл не найден"),
            date: formatDate(new Date(), { dateStyle: "medium", timeStyle: "medium" }),
            echo: s,
            pwd: "/home/rustic",
            whoami: "rustic",
            uname: "RustonOS Web 0.1",
          };
          if (cmd === "open" && ids.includes(s as Id)) {
            open(s as Id);
            result.open = t("Открыто: {name}", { name: s });
          }
          print(
            cmd === "clear"
              ? []
              : [
                  ...out,
                  "rustic ~ $ " + line,
                  result[cmd] ?? t("Неизвестная команда. Введите help"),
                ],
          );
          set("");
          requestAnimationFrame(() => ref.current?.scrollTo(0, 999999));
        }}
      >
        <span>rustic ~ $</span>
        <input autoFocus value={line} onChange={(e) => set(e.target.value)} />
      </form>
    </div>
  );
}
function Calculator() {
  const [v, set] = useState("0"),
    [a, mem] = useState(0),
    [op, action] = useState(""),
    [fresh, reset] = useState(true);
  function hit(c: string) {
    const b = Number(v);
    if (c === "C") {
      set("0");
      action("");
      reset(true);
    } else if ("÷×−+=".includes(c)) {
      const r =
        op === "+"
          ? a + b
          : op === "−"
            ? a - b
            : op === "×"
              ? a * b
              : op === "÷"
                ? a / b
                : b;
      mem(r);
      set(String(r));
      reset(true);
      action(c === "=" ? "" : c);
    } else if (c === "±") set(String(-b));
    else if (c === "%") set(String(b / 100));
    else {
      if (c === "." && !fresh && v.includes(".")) return;
      set((fresh || v === "0" ? (c === "." ? "0" : "") : v) + c);
      reset(false);
    }
  }
  return (
    <div className="box calc">
      <h2>{v}</h2>
      {Array.from("C±%÷789×456−123+0.=").map((c) => (
        <button key={c} onClick={() => hit(c)}>
          {c}
        </button>
      ))}
    </div>
  );
}
function Calendar() {
  const now = useNow(),
    { info, formatDate } = useI18n(),
    [offset, shift] = useState(0),
    first = new Date(now.getFullYear(), now.getMonth() + offset, 1),
    last = new Date(now.getFullYear(), now.getMonth() + offset + 1, 0);
  let weekStart = 1;
  try {
    const loc = new Intl.Locale(info.intl) as unknown as {
      weekInfo?: { firstDay: number };
      getWeekInfo?: () => { firstDay: number };
    };
    weekStart = (loc.weekInfo ?? loc.getWeekInfo?.())?.firstDay ?? 1;
  } catch {
    weekStart = 1;
  }
  const start = weekStart % 7;
  const lead = (first.getDay() - start + 7) % 7;
  const weekdays = Array.from({ length: 7 }, (_, i) =>
    formatDate(new Date(2023, 0, 1 + ((start + i) % 7)), { weekday: "short" }),
  );
  return (
    <div className="box cal">
      <div className="row">
        <button onClick={() => shift(offset - 1)}>
          <ArrowLeft className="rtl-flip" />
        </button>
        <button onClick={() => shift(0)}>
          {formatDate(first, { year: "numeric", month: "long" })}
        </button>
        <button onClick={() => shift(offset + 1)}>
          <ArrowRight className="rtl-flip" />
        </button>
      </div>
      {weekdays.map((s, i) => (
        <b key={i}>{s}</b>
      ))}
      {Array.from({ length: last.getDate() + lead }, (_, i) => {
        const d = i + 1 - lead;
        return (
          <span
            key={i}
            className={d === now.getDate() && !offset ? "selected" : ""}
          >
            {d > 0 ? d : ""}
          </span>
        );
      })}
    </div>
  );
}
function Music() {
  const { t } = useI18n();
  const [src, set] = useState(""),
    [name, title] = useState(t("Выберите аудиофайл")),
    { opt } = useOS(),
    audio = useRef<HTMLAudioElement>(null);
  useEffect(() => {
    if (audio.current) audio.current.volume = opt.volume / 100;
  }, [opt.volume, src]);
  useEffect(() => () => URL.revokeObjectURL(src), [src]);
  return (
    <div className="box center">
      <Icon id="music" />
      <h3>{name}</h3>
      <audio controls autoPlay ref={audio} src={src || undefined} />
      <input
        type="file"
        accept="audio/*"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) {
            set(URL.createObjectURL(f));
            title(f.name);
          }
        }}
      />
    </div>
  );
}
/* ───────────── Rustic Media ───────────── */
function MediaPlayer() {
  const { opt } = useOS();
  const { t } = useI18n();
  const [list, setList] = useState<{ name: string; url: string }[]>([]);
  const [cur, setCur] = useState(0);
  const video = useRef<HTMLVideoElement>(null);
  const urls = useRef<string[]>([]);
  useEffect(
    () => () => urls.current.forEach((u) => URL.revokeObjectURL(u)),
    [],
  );
  useEffect(() => {
    if (video.current) video.current.volume = opt.volume / 100;
  }, [opt.volume, cur]);
  const item = list[cur];
  return (
    <div className="box center media">
      {item ? (
        <>
          <video
            key={item.url}
            ref={video}
            src={item.url}
            controls
            autoPlay
            onEnded={() =>
              list.length > 1 && setCur((cur + 1) % list.length)
            }
          />
          <div className="row w-full">
            <button
              disabled={list.length < 2}
              onClick={() =>
                setCur((cur - 1 + list.length) % list.length)
              }
            >
              <ArrowLeft size={16} className="rtl-flip" /> {t("Пред.")}
            </button>
            <b className="media-name" title={item.name}>
              {item.name}
            </b>
            <button
              disabled={list.length < 2}
              onClick={() => setCur((cur + 1) % list.length)}
            >
              {t("След.")} <ArrowRight size={16} className="rtl-flip" />
            </button>
          </div>
        </>
      ) : (
        <>
          <span
            className="tile"
            style={{ background: "linear-gradient(#ff9a6a,#e23d62)" }}
          >
            <Clapperboard size="62%" />
          </span>
          <h3>{t("Видеоплеер")}</h3>
          <p className="media-hint">
            {t("Выберите один или несколько видеофайлов — они останутся на этом устройстве.")}
          </p>
        </>
      )}
      <label className="btnlike">
        <Video size={17} />
        {item ? t("Добавить видео") : t("Открыть видео")}
        <input
          className="filein"
          type="file"
          accept="video/*"
          multiple
          onChange={(e) => {
            const files = Array.from(e.target.files || []);
            e.target.value = "";
            if (!files.length) return;
            const next = files.map((f) => {
              const url = URL.createObjectURL(f);
              urls.current.push(url);
              return { name: f.name, url };
            });
            if (!list.length) setCur(0);
            setList((l) => [...l, ...next]);
          }}
        />
      </label>
      {list.length > 1 && (
        <div className="media-list">
          {list.map((f, i) => (
            <button
              key={f.url}
              className={i === cur ? "selected" : ""}
              onClick={() => setCur(i)}
            >
              {i === cur ? "▶ " : ""}
              {f.name}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

/* ───────────── Rustic Paint ───────────── */
const paintPalette = [
  "#ff7a45",
  "#ffd43b",
  "#51cf66",
  "#4dabf7",
  "#b197fc",
  "#ff6b9d",
  "#ffffff",
  "#1f2430",
];
function Paint() {
  const { notify } = useOS();
  const { t } = useI18n();
  const canvas = useRef<HTMLCanvasElement>(null);
  const drawing = useRef(false);
  const last = useRef({ x: 0, y: 0 });
  const history = useRef<ImageData[]>([]);
  const [color, setColor] = useState("#ff7a45");
  const [width, setWidth] = useState(8);
  const [tool, setTool] = useState<"brush" | "eraser">("brush");
  const [steps, setSteps] = useState(0);
  useEffect(() => {
    const c = canvas.current!;
    const ctx = c.getContext("2d")!;
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, c.width, c.height);
  }, []);
  function pos(e: ReactPointerEvent<HTMLCanvasElement>) {
    const c = canvas.current!;
    const r = c.getBoundingClientRect();
    return {
      x: (e.clientX - r.left) * (c.width / r.width),
      y: (e.clientY - r.top) * (c.height / r.height),
    };
  }
  function snapshot() {
    const c = canvas.current!;
    const ctx = c.getContext("2d")!;
    history.current.push(ctx.getImageData(0, 0, c.width, c.height));
    if (history.current.length > 8) history.current.shift();
    setSteps((n) => n + 1);
  }
  function down(e: ReactPointerEvent<HTMLCanvasElement>) {
    if (e.button !== 0) return;
    const c = canvas.current!;
    const ctx = c.getContext("2d")!;
    e.currentTarget.setPointerCapture(e.pointerId);
    snapshot();
    drawing.current = true;
    last.current = pos(e);
    ctx.fillStyle = tool === "eraser" ? "#ffffff" : color;
    ctx.beginPath();
    ctx.arc(last.current.x, last.current.y, width / 2, 0, Math.PI * 2);
    ctx.fill();
  }
  function move(e: ReactPointerEvent<HTMLCanvasElement>) {
    if (!drawing.current) return;
    const ctx = canvas.current!.getContext("2d")!;
    const p = pos(e);
    ctx.strokeStyle = tool === "eraser" ? "#ffffff" : color;
    ctx.lineWidth = width;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.beginPath();
    ctx.moveTo(last.current.x, last.current.y);
    ctx.lineTo(p.x, p.y);
    ctx.stroke();
    last.current = p;
  }
  function up() {
    drawing.current = false;
  }
  function undo() {
    const img = history.current.pop();
    if (!img) return;
    canvas.current!.getContext("2d")!.putImageData(img, 0, 0);
    setSteps((n) => n - 1);
  }
  function clear() {
    const c = canvas.current!;
    const ctx = c.getContext("2d")!;
    snapshot();
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, c.width, c.height);
    notify(t("Холст очищен"));
  }
  function save() {
    canvas.current!.toBlob((b) => {
      if (!b) return;
      downloadBlob("rustonos-paint-" + Date.now() + ".png", b);
      notify(t("Рисунок сохранён в PNG"));
    }, "image/png");
  }
  return (
    <div className="box paint">
      <div className="paint-bar">
        <button
          className={tool === "brush" ? "selected" : ""}
          onClick={() => setTool("brush")}
        >
          <Brush size={16} /> {t("Кисть")}
        </button>
        <button
          className={tool === "eraser" ? "selected" : ""}
          onClick={() => setTool("eraser")}
        >
          <Eraser size={16} /> {t("Ластик")}
        </button>
        <input
          type="color"
          value={color}
          title={t("Свой цвет")}
          aria-label={t("Свой цвет")}
          onChange={(e) => {
            setColor(e.target.value);
            setTool("brush");
          }}
        />
        <div className="swatches">
          {paintPalette.map((p) => (
            <button
              key={p}
              style={{ background: p }}
              title={p}
              aria-label={t("Цвет {color}", { color: p })}
              onClick={() => {
                setColor(p);
                setTool("brush");
              }}
            />
          ))}
        </div>
        <label className="paint-size" title={t("Толщина кисти")}>
          <Circle size={Math.min(22, Math.max(8, width))} />
          <input
            type="range"
            min={2}
            max={40}
            value={width}
            onChange={(e) => setWidth(+e.target.value)}
          />
        </label>
        <div className="grow" />
        <button disabled={!steps} onClick={undo}>
          <Undo2 size={16} /> {t("Отменить")}
        </button>
        <button onClick={clear}>
          <Trash2 size={16} /> {t("Очистить")}
        </button>
        <button onClick={save}>
          <Download size={16} /> PNG
        </button>
      </div>
      <canvas
        ref={canvas}
        className="paint-canvas"
        width={1000}
        height={520}
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={up}
        onPointerCancel={up}
      />
    </div>
  );
}

/* ───────────── Clipboard ───────────── */
function ClipboardApp() {
  const { notify } = useOS();
  const { t, formatDate } = useI18n();
  const [items, setItems] = useState<ClipItem[]>(readClips);
  const [q, setQ] = useState("");
  useEffect(() => {
    const sync = () => setItems(readClips());
    window.addEventListener(CLIP_EVENT, sync);
    return () => window.removeEventListener(CLIP_EVENT, sync);
  }, []);
  const shown = items.filter((i) =>
    i.text.toLowerCase().includes(q.toLowerCase()),
  );
  async function fromSystem() {
    try {
      if (!navigator.clipboard?.readText) throw new Error("no api");
      const txt = await navigator.clipboard.readText();
      if (!txt.trim()) return notify(t("Буфер обмена пуст"));
      rememberClip(txt);
      notify(t("Текст добавлен из буфера"));
    } catch {
      notify(t("Браузер не дал прочитать буфер обмена"));
    }
  }
  async function copy(txt: string) {
    notify(
      (await copyText(txt))
        ? t("Скопировано в буфер")
        : t("Не удалось скопировать"),
    );
  }
  const stamp = (value: number) =>
    formatDate(value, {
      day: "numeric",
      month: "short",
      hour: "2-digit",
      minute: "2-digit",
    });
  return (
    <div className="box clipapp">
      <h2>{t("Clipboard")}</h2>
      <p className="sub">
        {t("Всё, что вы копируете внутри RustonOS, попадает в эту историю. Данные хранятся только в этом браузере.")}
      </p>
      <div className="clip-tools">
        <input
          className="clip-search"
          placeholder={t("Поиск по истории")}
          value={q}
          onChange={(e) => setQ(e.target.value)}
        />
        <button onClick={fromSystem}>
          <ClipboardPaste size={16} /> {t("Из буфера")}
        </button>
        <button
          disabled={!items.length}
          onClick={() => {
            if (confirm(t("Очистить всю историю буфера обмена?"))) {
              clearClips();
              notify(t("История очищена"));
            }
          }}
        >
          <Trash2 size={16} /> {t("Очистить")}
        </button>
      </div>
      {shown.map((i) => (
        <div className="clip" key={i.id}>
          <div className="clip-head">
            <span>
              {stamp(i.at)} · {i.text.length} {t("симв.")}
            </span>
            <span className="clip-actions">
              <button title={t("Скопировать")} onClick={() => copy(i.text)}>
                <Copy size={15} />
              </button>
              <button
                title={t("Удалить")}
                onClick={() =>
                  writeClips(readClips().filter((x) => x.id !== i.id))
                }
              >
                <Trash2 size={15} />
              </button>
            </span>
          </div>
          <p>{i.text}</p>
        </div>
      ))}
      {!shown.length && (
        <div className="empty">
          {items.length
            ? t("Ничего не найдено")
            : t("История пуста. Скопируйте любой текст (Ctrl+C) или нажмите «Из буфера».")}
        </div>
      )}
    </div>
  );
}

/* ───────────── Rustic Vault ───────────── */
type VEntry = {
  id: string;
  service: string;
  login: string;
  password: string;
  note: string;
};
type VaultBlob = {
  v: number;
  salt: string;
  iv: string;
  data: string;
  /** PBKDF2 iterations; absent in legacy 150k blobs. */
  iterations?: number;
};
const VAULT_KDF_ITERATIONS = 600_000;
const VAULT_LEGACY_ITERATIONS = 150_000;
function b64(buf: ArrayBuffer | Uint8Array) {
  const u = buf instanceof Uint8Array ? buf : new Uint8Array(buf);
  let s = "";
  for (let i = 0; i < u.length; i += 0x8000)
    s += String.fromCharCode(...u.subarray(i, i + 0x8000));
  return btoa(s);
}
function unb64(s: string): Uint8Array<ArrayBuffer> {
  const bin = atob(s);
  const u = new Uint8Array(new ArrayBuffer(bin.length));
  for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
  return u;
}
async function vaultKey(
  password: string,
  salt: Uint8Array<ArrayBuffer>,
  iterations = VAULT_KDF_ITERATIONS,
) {
  const base = await crypto.subtle.importKey(
    "raw",
    te.encode(password),
    "PBKDF2",
    false,
    ["deriveKey"],
  );
  return crypto.subtle.deriveKey(
    { name: "PBKDF2", salt, iterations, hash: "SHA-256" },
    base,
    { name: "AES-GCM", length: 256 },
    false,
    ["encrypt", "decrypt"],
  );
}
async function sealVault(
  entries: VEntry[],
  key: CryptoKey,
  salt: string,
  iterations = VAULT_KDF_ITERATIONS,
): Promise<VaultBlob> {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const data = await crypto.subtle.encrypt(
    { name: "AES-GCM", iv },
    key,
    te.encode(JSON.stringify(entries)),
  );
  return { v: 1, salt, iv: b64(iv), data: b64(data), iterations };
}
function genPassword(n = 18) {
  const chars =
    "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789!@#$%^&*-_=+";
  const rnd = crypto.getRandomValues(new Uint32Array(n));
  return Array.from(rnd, (r) => chars[r % chars.length]).join("");
}
function Vault() {
  const { notify } = useOS();
  const { t } = useI18n();
  const [blob, setBlob] = saved<VaultBlob | null>("rustic-vault", null);
  const [key, setKey] = useState<CryptoKey | null>(null);
  const [entries, setEntries] = useState<VEntry[]>([]);
  const [pw, setPw] = useState("");
  const [pw2, setPw2] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const [draft, setDraft] = useState<VEntry | null>(null);
  const [show, setShow] = useState(false);
  const hasCrypto = typeof crypto !== "undefined" && !!crypto.subtle;

  async function commit(next: VEntry[]) {
    if (!key || !blob) return;
    setBusy(true);
    try {
      const nb = await sealVault(
        next,
        key,
        blob.salt,
        blob.iterations ?? VAULT_LEGACY_ITERATIONS,
      );
      setBlob(nb);
      setEntries(next);
    } catch {
      notify(t("Не удалось сохранить хранилище"));
    } finally {
      setBusy(false);
    }
  }

  async function create() {
    setErr("");
    if (!hasCrypto)
      return setErr(t("Шифрование доступно только на localhost или по HTTPS"));
    if (pw.length < 10) return setErr(t("Мастер-пароль — минимум 10 символов"));
    if (pw !== pw2) return setErr(t("Пароли не совпадают"));
    setBusy(true);
    try {
      const salt = crypto.getRandomValues(new Uint8Array(16));
      const k = await vaultKey(pw, salt);
      const nb = await sealVault([], k, b64(salt));
      setBlob(nb);
      setKey(k);
      setEntries([]);
      setDraft({ id: "", service: "", login: "", password: "", note: "" });
      setPw("");
      setPw2("");
      notify(t("Хранилище создано"));
    } catch {
      setErr(t("Не удалось создать хранилище"));
    } finally {
      setBusy(false);
    }
  }

  async function unlock() {
    setErr("");
    if (!blob) return;
    if (!hasCrypto)
      return setErr(t("Шифрование доступно только на localhost или по HTTPS"));
    if (!pw) return setErr(t("Введите мастер-пароль"));
    setBusy(true);
    try {
      const iterations =
        blob.iterations === VAULT_KDF_ITERATIONS
          ? VAULT_KDF_ITERATIONS
          : VAULT_LEGACY_ITERATIONS;
      let k = await vaultKey(pw, unb64(blob.salt), iterations);
      const pt = await crypto.subtle.decrypt(
        { name: "AES-GCM", iv: unb64(blob.iv) },
        k,
        unb64(blob.data),
      );
      const list = JSON.parse(td.decode(pt));
      if (!Array.isArray(list)) throw new Error("bad vault");
      // Seamlessly upgrade vaults created before the 600k-iteration KDF.
      if (iterations !== VAULT_KDF_ITERATIONS) {
        const upgraded = await vaultKey(
          pw,
          unb64(blob.salt),
          VAULT_KDF_ITERATIONS,
        );
        setBlob(
          await sealVault(list, upgraded, blob.salt, VAULT_KDF_ITERATIONS),
        );
        k = upgraded;
      }
      setKey(k);
      setEntries(list);
      setDraft(null);
      setPw("");
      notify(t("Хранилище открыто"));
    } catch {
      setErr(t("Неверный пароль"));
    } finally {
      setBusy(false);
    }
  }

  function lock() {
    setKey(null);
    setEntries([]);
    setDraft(null);
    setShow(false);
    setErr("");
  }

  if (!key) {
    const createMode = !blob;
    return (
      <div className="box vault">
        <form
          className="vault-gate"
          onSubmit={(e) => {
            e.preventDefault();
            if (!busy) (createMode ? create() : unlock());
          }}
        >
          <span
            className="tile"
            style={{ background: "linear-gradient(#f5cb63,#a15c16)" }}
          >
            <LockKeyhole size="62%" />
          </span>
          <h2>{createMode ? t("Создайте хранилище") : t("Rustic Vault заблокирован")}</h2>
          <p>
            {createMode
              ? t("Придумайте мастер-пароль. Он не сохраняется и не покидает это устройство — восстановить забытый пароль невозможно.")
              : t("Введите мастер-пароль, чтобы расшифровать сохранённые пароли.")}
          </p>
          <input
            autoFocus
            type="password"
            placeholder={t("Мастер-пароль")}
            value={pw}
            onChange={(e) => setPw(e.target.value)}
          />
          {createMode && (
            <input
              type="password"
              placeholder={t("Повторите пароль")}
              value={pw2}
              onChange={(e) => setPw2(e.target.value)}
            />
          )}
          {err && <span className="vault-err">{err}</span>}
          <button className="vault-primary" disabled={busy} type="submit">
            {busy ? "…" : createMode ? t("Создать хранилище") : t("Разблокировать")}
          </button>
          <small>
            {createMode
              ? t("Записи шифруются в браузере (AES-256-GCM) и лежат в localStorage")
              : "AES-256-GCM · PBKDF2-SHA256 · " + t("локально")}
          </small>
        </form>
      </div>
    );
  }

  return (
    <div className="box vault">
      <div className="vault-head">
        <h2>Rustic Vault</h2>
        <button
          onClick={() => {
            setDraft({ id: "", service: "", login: "", password: "", note: "" });
            setShow(false);
          }}
        >
          <Plus size={16} /> {t("Новая запись")}
        </button>
        <button onClick={lock}>
          <LockOpen size={16} /> {t("Заблокировать")}
        </button>
      </div>
      <div className="vault-grid">
        <div className="vault-list">
          {entries.map((e) => (
            <button
              key={e.id}
              className={"vault-item" + (draft?.id === e.id ? " selected" : "")}
              onClick={() => {
                setDraft({ ...e });
                setShow(false);
              }}
            >
              <KeyRound size={17} />
              <span>
                <b>{e.service}</b>
                <small>{e.login || t("без логина")}</small>
              </span>
            </button>
          ))}
          {!entries.length && <div className="empty">{t("Записей пока нет")}</div>}
        </div>
        {draft ? (
          <div className="vault-form">
            <label>
              {t("Сервис")}
              <input
                autoFocus
                value={draft.service}
                placeholder={t("Например, GitHub")}
                onChange={(e) =>
                  setDraft({ ...draft, service: e.target.value })
                }
              />
            </label>
            <label>
              {t("Логин или e-mail")}
              <input
                value={draft.login}
                onChange={(e) => setDraft({ ...draft, login: e.target.value })}
              />
            </label>
            <label>
              {t("Пароль")}
              <span className="vault-row">
                <input
                  type={show ? "text" : "password"}
                  value={draft.password}
                  onChange={(e) =>
                    setDraft({ ...draft, password: e.target.value })
                  }
                />
                <button
                  type="button"
                  title={show ? t("Скрыть") : t("Показать")}
                  onClick={() => setShow(!show)}
                >
                  {show ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
                <button
                  type="button"
                  title={t("Сгенерировать пароль")}
                  onClick={() => {
                    setDraft({ ...draft, password: genPassword() });
                    setShow(true);
                  }}
                >
                  <RotateCw size={16} />
                </button>
                <button
                  type="button"
                  title={t("Скопировать пароль")}
                  disabled={!draft.password}
                  onClick={async () =>
                    notify(
                      (await copyText(draft.password, { private: true }))
                        ? t("Пароль скопирован")
                        : t("Не удалось скопировать"),
                    )
                  }
                >
                  <Copy size={16} />
                </button>
              </span>
            </label>
            <label>
              {t("Заметка")}
              <textarea
                rows={2}
                value={draft.note}
                onChange={(e) => setDraft({ ...draft, note: e.target.value })}
              />
            </label>
            <div className="vault-actions">
              <button
                className="vault-primary"
                disabled={busy}
                onClick={() => {
                  if (!draft.service.trim())
                    return notify(t("Укажите название сервиса"));
                  const e: VEntry = {
                    ...draft,
                    id: draft.id || uid(),
                    service: draft.service.trim(),
                  };
                  commit(
                    draft.id
                      ? entries.map((x) => (x.id === e.id ? e : x))
                      : [...entries, e],
                  );
                  setDraft(e);
                  notify(t("Запись сохранена"));
                }}
              >
                {t("Сохранить")}
              </button>
              <div className="grow" />
              {draft.id && (
                <button
                  disabled={busy}
                  onClick={() => {
                    if (confirm(t("Удалить запись «{name}»?", { name: draft.service }))) {
                      commit(entries.filter((x) => x.id !== draft.id));
                      setDraft(null);
                      notify(t("Запись удалена"));
                    }
                  }}
                >
                  <Trash2 size={16} /> {t("Удалить")}
                </button>
              )}
            </div>
          </div>
        ) : (
          <div className="empty vault-empty">
            {t("Выберите запись слева или создайте новую.")}
          </div>
        )}
      </div>
      <div className="vault-foot">
        <ShieldCheck size={14} /> AES-256-GCM · PBKDF2-SHA256 ·{" "}
        {t("хранится только в этом браузере")}
      </div>
    </div>
  );
}

/* ───────────── Archive ───────────── */
const ARCHIVE_MAX_INPUT_BYTES = 128 * 1024 * 1024;
const ARCHIVE_MAX_TOTAL_BYTES = 256 * 1024 * 1024;
const ARCHIVE_MAX_ENTRIES = 5_000;

function ArchiveApp() {
  const { notify } = useOS();
  const { t } = useI18n();
  const [files, setFiles] = useState<File[]>([]);
  const [entries, setEntries] = useState<
    { name: string; size: number; data: Uint8Array }[]
  >([]);
  const [archiveName, setArchiveName] = useState("");
  const [busy, setBusy] = useState(false);

  async function build() {
    if (!files.length || busy) return;
    setBusy(true);
    try {
      const tree: Record<string, Uint8Array> = {};
      const used = new Set<string>();
      for (const f of files) {
        let name = f.name || "file";
        let n = 2;
        while (used.has(name)) {
          const dot = f.name.lastIndexOf(".");
          name =
            dot > 0
              ? f.name.slice(0, dot) + " (" + n + ")" + f.name.slice(dot)
              : f.name + " (" + n + ")";
          n++;
        }
        used.add(name);
        tree[name] = new Uint8Array(await f.arrayBuffer());
      }
      const out = zipSync(tree, { level: 6 });
      const base =
        (files[0].name.replace(/\.[^.]+$/, "") || "archive") +
        (files.length > 1 ? "-" + files.length + "-files" : "") +
        ".zip";
      downloadBytes(base, out, "application/zip");
      notify(t("ZIP готов: {name} · {size}", { name: base, size: fmtSize(out.length) }));
      setFiles([]);
    } catch {
      notify(t("Не удалось собрать архив"));
    } finally {
      setBusy(false);
    }
  }

  async function openZip(file?: File) {
    if (!file) return;
    setBusy(true);
    try {
      if (file.size > ARCHIVE_MAX_INPUT_BYTES) throw new Error("archive too large");
      const data = new Uint8Array(await file.arrayBuffer());
      let entriesSeen = 0;
      let uncompressed = 0;
      let limitHit = false;
      const un = unzipSync(data, {
        filter: (entry) => {
          entriesSeen += 1;
          uncompressed += Math.max(0, entry.originalSize || 0);
          if (
            entriesSeen > ARCHIVE_MAX_ENTRIES ||
            uncompressed > ARCHIVE_MAX_TOTAL_BYTES
          ) {
            limitHit = true;
            return false;
          }
          return true;
        },
      });
      if (limitHit) throw new Error("archive limits exceeded");
      const list = Object.entries(un)
        .filter(([name]) => !name.endsWith("/"))
        .map(([name, bytes]) => ({
          name,
          size: bytes.length,
          data: bytes as Uint8Array,
        }));
      setEntries(list);
      setArchiveName(file.name);
      notify(t("В архиве файлов: {n}", { n: list.length }));
    } catch {
      setEntries([]);
      setArchiveName("");
      notify(t("Не удалось открыть архив: файл повреждён или это не ZIP"));
    } finally {
      setBusy(false);
    }
  }

  const total = entries.reduce((s, e) => s + e.size, 0);
  return (
    <div className="box archive">
      <h2>Archive</h2>
      <div className="arch-grid">
        <div className="arch-card">
          <h3>
            <Package size={18} /> {t("Создать ZIP")}
          </h3>
          <small>
            {t("Добавьте файлы и упакуйте их в один архив. Всё происходит локально.")}
          </small>
          <label className="btnlike">
            <Plus size={16} /> {t("Выбрать файлы")}
            <input
              className="filein"
              type="file"
              multiple
              onChange={(e) => {
                const f = Array.from(e.target.files || []);
                e.target.value = "";
                if (f.length) setFiles((v) => [...v, ...f]);
              }}
            />
          </label>
          {files.length > 0 && (
            <div className="arch-files">
              {files.map((f, i) => (
                <div className="row" key={i}>
                  <span>
                    <FileText size={14} /> {f.name}
                  </span>
                  <span className="muted">
                    {fmtSize(f.size)}{" "}
                    <button
                      title={t("Убрать")}
                      onClick={() =>
                        setFiles(files.filter((_, j) => j !== i))
                      }
                    >
                      <X size={13} />
                    </button>
                  </span>
                </div>
              ))}
              <button
                className="vault-primary"
                disabled={busy}
                onClick={build}
              >
                <ArchiveIcon size={16} />{" "}
                {busy ? t("Упаковка…") : t("Собрать и скачать ZIP")}
              </button>
            </div>
          )}
        </div>
        <div className="arch-card">
          <h3>
            <ArchiveIcon size={18} /> {t("Открыть ZIP")}
          </h3>
          <small>
            {t("Посмотрите содержимое архива и скачайте нужные файлы.")}
          </small>
          <label className="btnlike">
            <FolderOpen size={16} /> {t("Открыть архив (.zip)")}
            <input
              className="filein"
              type="file"
              accept=".zip,application/zip"
              onChange={(e) => {
                openZip(e.target.files?.[0]);
                e.target.value = "";
              }}
            />
          </label>
          {archiveName && (
            <small className="muted">
              {t("Открыт: {name} · файлов: {count} · {size}", {
                name: archiveName,
                count: entries.length,
                size: fmtSize(total),
              })}
            </small>
          )}
        </div>
      </div>
      {entries.length > 0 && (
        <>
          <div className="row">
            <h3>{t("Содержимое")}</h3>
            <button
              onClick={() => {
                entries.forEach((e, i) =>
                  setTimeout(
                    () =>
                      downloadBytes(e.name.split("/").pop() || "file", e.data),
                    i * 180,
                  ),
                );
                notify(t("Скачивание файлов…"));
              }}
            >
              <Download size={16} /> {t("Скачать всё")}
            </button>
          </div>
          {entries.map((e) => (
            <div className="clip arch-entry" key={e.name}>
              <div className="clip-head">
                <span>{e.name}</span>
                <span className="clip-actions">
                  <span className="muted">{fmtSize(e.size)}</span>
                  <button
                    title={t("Скачать")}
                    onClick={() =>
                      downloadBytes(e.name.split("/").pop() || "file", e.data)
                    }
                  >
                    <Download size={15} />
                  </button>
                </span>
              </div>
            </div>
          ))}
        </>
      )}
    </div>
  );
}

/* ───────────── Screenshot ───────────── */
function ScreenshotApp() {
  const { notify } = useOS();
  const { t } = useI18n();
  const [shot, setShot] = useState("");
  const [clip, setClip] = useState("");
  const [recording, setRecording] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const [busy, setBusy] = useState(false);
  const rec = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const tick = useRef(0);
  const urls = useRef<string[]>([]);
  useEffect(
    () => () => {
      clearInterval(tick.current);
      if (rec.current && rec.current.state !== "inactive") {
        rec.current.onstop = null;
        rec.current.stop();
      }
      streamRef.current?.getTracks().forEach((t) => t.stop());
      urls.current.forEach((u) => URL.revokeObjectURL(u));
    },
    [],
  );
  function keep(blob: Blob) {
    const url = URL.createObjectURL(blob);
    urls.current.push(url);
    return url;
  }
  async function grab() {
    if (busy || recording) return;
    if (!navigator.mediaDevices?.getDisplayMedia)
      return notify(t("Захват экрана не поддерживается этим браузером"));
    setBusy(true);
    try {
      const s = await navigator.mediaDevices.getDisplayMedia({
        video: true,
        audio: false,
      });
      try {
        const v = document.createElement("video");
        v.muted = true;
        v.srcObject = s;
        await v.play();
        await new Promise((r) => setTimeout(r, 250));
        if (!v.videoWidth) throw new Error("no frame");
        const c = document.createElement("canvas");
        c.width = v.videoWidth;
        c.height = v.videoHeight;
        c.getContext("2d")!.drawImage(v, 0, 0);
        const blob = await new Promise<Blob | null>((r) => c.toBlob(r, "image/png"));
        if (!blob) throw new Error("no blob");
        setShot(keep(blob));
        notify(t("Снимок экрана готов"));
      } finally {
        s.getTracks().forEach((t) => t.stop());
      }
    } catch (e) {
      notify(
        (e as DOMException)?.name === "NotAllowedError"
          ? t("Захват экрана отменён")
          : t("Не удалось сделать снимок экрана"),
      );
    } finally {
      setBusy(false);
    }
  }
  async function startRec() {
    if (busy || recording) return;
    if (
      !navigator.mediaDevices?.getDisplayMedia ||
      typeof MediaRecorder === "undefined"
    )
      return notify(t("Запись экрана не поддерживается этим браузером"));
    try {
      const s = await navigator.mediaDevices.getDisplayMedia({
        video: true,
        audio: false,
      });
      const mime =
        ["video/webm;codecs=vp9", "video/webm;codecs=vp8", "video/webm"].find(
          (m) => MediaRecorder.isTypeSupported(m),
        ) || "";
      const r = new MediaRecorder(s, mime ? { mimeType: mime } : undefined);
      const chunks: Blob[] = [];
      r.ondataavailable = (e) => {
        if (e.data.size) chunks.push(e.data);
      };
      r.onstop = () => {
        clearInterval(tick.current);
        s.getTracks().forEach((t) => t.stop());
        streamRef.current = null;
        rec.current = null;
        setRecording(false);
        if (chunks.length) {
          setClip(keep(new Blob(chunks, { type: r.mimeType || "video/webm" })));
          notify(t("Запись экрана готова"));
        }
      };
      s.getVideoTracks()[0]?.addEventListener("ended", () => {
        if (r.state !== "inactive") r.stop();
      });
      rec.current = r;
      streamRef.current = s;
      r.start(1000);
      setElapsed(0);
      setRecording(true);
      clearInterval(tick.current);
      tick.current = window.setInterval(() => setElapsed((v) => v + 1), 1000);
      notify(t("Идёт запись экрана"));
    } catch (e) {
      notify(
        (e as DOMException)?.name === "NotAllowedError"
          ? t("Запись экрана отменена")
          : t("Не удалось начать запись"),
      );
    }
  }
  function stopRec() {
    const r = rec.current;
    if (r && r.state !== "inactive") r.stop();
  }
  const mmss = (s: number) =>
    String(Math.floor(s / 60)).padStart(2, "0") +
    ":" +
    String(s % 60).padStart(2, "0");
  const saveUrl = (url: string, ext: string) => {
    const a = document.createElement("a");
    a.href = url;
    a.download = "rustonos-" + (ext === "png" ? "screenshot-" : "recording-") + Date.now() + "." + ext;
    document.body.appendChild(a);
    a.click();
    a.remove();
    notify(t("Файл сохранён"));
  };
  return (
    <div className="box shot">
      <h2>Screenshot</h2>
      <p className="sub">
        {t("Снимки и запись экрана делаются средствами браузера: RustonOS попросит выбрать окно, вкладку или весь экран. Данные никуда не отправляются.")}
      </p>
      <div className="shot-actions">
        <button className="shot-btn" disabled={busy || recording} onClick={grab}>
          <Camera size={18} /> {busy ? t("Захват…") : t("Снимок экрана")}
        </button>
        {recording ? (
          <button className="shot-btn rec" onClick={stopRec}>
            <Square size={15} fill="currentColor" />{" "}
            {t("Остановить · {time}", { time: mmss(elapsed) })}
          </button>
        ) : (
          <button className="shot-btn" disabled={busy} onClick={startRec}>
            <Video size={18} /> {t("Записать экран")}
          </button>
        )}
      </div>
      {recording && (
        <div className="shot-live">
          <i className="rec-dot" />{" "}
          {t("Идёт запись экрана · {time}", { time: mmss(elapsed) })}
        </div>
      )}
      {shot && (
        <div className="shot-preview">
          <img src={shot} alt={t("Снимок экрана")} />
          <div className="row">
            <span className="muted">{t("Снимок экрана")}</span>
            <button onClick={() => saveUrl(shot, "png")}>
              <Download size={16} /> {t("Скачать PNG")}
            </button>
          </div>
        </div>
      )}
      {clip && (
        <div className="shot-preview">
          <video src={clip} controls />
          <div className="row">
            <span className="muted">{t("Запись экрана (WebM)")}</span>
            <button onClick={() => saveUrl(clip, "webm")}>
              <Download size={16} /> {t("Скачать WebM")}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

function SystemDashboard() {
  const { run, close, appNames } = useOS(),
    { t } = useI18n(),
    { info, source } = useSystemInfo(1500);
  const usedKb = Math.max(0, info.memTotalKb - info.memAvailableKb);
  const memPct = info.memTotalKb > 0 ? Math.min(100, (usedKb / info.memTotalKb) * 100) : 0;
  const cpu = info.cpuPercent;
  return (
    <div className="box monitorBox">
      <div className="monitorHead">
        <div>
          <h2>{t("Система")}</h2>
          <span className="muted">
            {info.hostname} · {info.kernel || t("Браузер")}
          </span>
        </div>
        <span className={"sysBadge " + source}>
          {source === "native" ? "Rust sysd" : t("веб-режим")}
        </span>
      </div>
      <div className="sysGrid">
        <div className="sysCard">
          <small>{t("Нагрузка CPU")}</small>
          <b>{cpu === null ? "—" : `${cpu.toFixed(1)}%`}</b>
          <div className="sysBar">
            <i style={{ width: `${cpu === null ? 8 : Math.min(100, cpu)}%` }} />
          </div>
          <span className="muted">
            {t("Ядра: {cores}", { cores: info.cpus })} · load{" "}
            {info.load.length ? info.load.map((n) => n.toFixed(2)).join(" ") : "—"}
          </span>
        </div>
        <div className="sysCard">
          <small>{t("Память")}</small>
          <b>
            {info.memTotalKb > 0
              ? `${gbFromKb(usedKb)} / ${gbFromKb(info.memTotalKb)} ${t("ГБ")}`
              : "—"}
          </b>
          <div className="sysBar">
            <i style={{ width: `${memPct}%` }} />
          </div>
          <span className="muted">
            {t("Свободно: {v} ГБ", { v: gbFromKb(info.memAvailableKb) })}
          </span>
        </div>
        <div className="sysCard">
          <small>{t("Время работы")}</small>
          <b>{formatUptime(info.uptime)}</b>
          <span className="muted">{navigator.onLine ? t("В сети") : t("Не в сети")}</span>
        </div>
        <div className="sysCard">
          <small>{t("Процессы")}</small>
          <b>{info.processes || "—"}</b>
          <span className="muted">{t("Открытые окна: {n}", { n: run.length })}</span>
        </div>
      </div>
      {source !== "native" && (
        <div className="ry-note">
          {t("Собственный демон Rust недоступен — показаны данные браузера.")}
        </div>
      )}
      <h3>{t("Приложения · {n}", { n: run.length })}</h3>
      {run.map((i) => (
        <div className="row" key={i}>
          <Icon id={i} />
          {appNames[i]}
          <button
            onClick={() =>
              confirm(
                t("Закрыть приложение? Несохранённые изменения будут потеряны."),
              ) && close(i)
            }
          >
            {t("Завершить")}
          </button>
        </div>
      ))}
    </div>
  );
}

/** Window for a real GitHub catalog app that has no embedded web build. */
function CatalogWindow({ id }: { id: Id }) {
  const { open, notify } = useOS();
  const { t, appNames, locale } = useI18n();
  const app = CATALOG_BY_ID[id];
  if (!app) return null;
  async function launch() {
    try {
      const res = await fetch("http://127.0.0.1:8081/api/launch", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id }),
      });
      if (!res.ok) throw new Error("launch failed");
      notify(t("Запущено"));
    } catch {
      notify(t("Не удалось запустить приложение."));
    }
  }
  return (
    <div className="box catalogApp">
      <div className="catalogHero">
        <span className="catalogLogo">
          <Icon id={id} />
        </span>
        <div>
          <h2>{appNames[id] ?? app.name}</h2>
          <span className="sysBadge native">GitHub</span>{" "}
          <span className="muted">{app.license}</span>
        </div>
      </div>
      <p className="catalogNote">{appDescription(app, locale)}</p>
      <p className="muted">
        {t("Нативное приложение из каталога GitHub")}.{" "}
        {t("Веб-прототип показывает карточку приложения; в образе RustonOS его ставит Rustyard или пакетный менеджер.")}
      </p>
      {app.cmd && (
        <div className="catalogCmd">
          <code>{app.cmd}</code>
          <button
            type="button"
            onClick={() => {
              void copyText(app.cmd!);
            }}
            title="Copy"
          >
            <Copy size={15} />
          </button>
        </div>
      )}
      <div className="row catalogActions">
        <button type="button" onClick={launch}>
          <Play size={15} /> {t("Запустить")}
        </button>
        <button
          type="button"
          onClick={() => {
            requestStoreSearch(app.name);
            open("rustyard");
          }}
        >
          {t("Открыть в Rustyard")}
        </button>
        {app.url && (
          <a href={app.url} target="_blank" rel="noreferrer">
            GitHub <ExternalLink size={15} />
          </a>
        )}
      </div>
    </div>
  );
}

export function Content({ id, arg }: { id: Id; arg?: string }) {
  const { opt } = useOS();
  const { t } = useI18n();
  switch (id) {
    case "qwark":
      return <AI />;
    case "argus":
      return <ArgusApp />;
    case "prism":
      return <PrismApp />;
    case "rustyfiles":
      return <RustyFilesApp />;
    case "rustyard":
      return <StoreApp />;
    case "settings":
      // RustonOS Settings: интерфейс Ruston-Settings, встроенный как iframe.
      return <SettingsApp />;
    case "clock":
      // Rust (Leptos/WASM) app: clock, timer, stopwatch and alarms.
      return <ClockApp />;
    // Legacy ids stay routable from old shortcuts, but they are not in the
    // catalog and cannot be opened from the dock, launcher or Welcome.
    case "ai":
      return <AI />;
    case "code":
    case "notes":
      return <Editor arg={arg} code={id === "code"} />;
    case "files":
      return <Files arg={arg} />;
    case "browser":
      return <Browser arg={arg} />;
    case "terminal":
      return <Terminal />;
    case "calculator":
      return <Calculator />;
    case "calendar":
      return <Calendar />;
    case "music":
      return <Music />;
    case "media":
      return <MediaPlayer />;
    case "paint":
      return <Paint />;
    case "clipboard":
      return <ClipboardApp />;
    case "vault":
      return <Vault />;
    case "archive":
      return <ArchiveApp />;
    case "screenshot":
      return <ScreenshotApp />;
    case "store":
      return <StoreApp />;
    case "gallery":
      return (
        <div className="box">
          <h2>{t("Обои")}</h2>
          <img
            className="w-full rounded-xl"
            src="./sunset.jpg"
            style={{ filter: `hue-rotate(${[0, 190, 290][opt.hue]}deg)` }}
          />
          <Landscapes />
        </div>
      );
    case "monitor":
      return <SystemDashboard />;
    default:
      return CATALOG_BY_ID[id] ? <CatalogWindow id={id} /> : null;
  }
}
function Landscapes() {
  const { opt, change } = useOS();
  const { t } = useI18n();
  return (
    <div className="row">
      {["Закат", "Рассвет", "Сирень"].map((s, i) => (
        <button key={s} onClick={() => change({ hue: i })}>
          <img
            className="w-16 rounded"
            src="./sunset.jpg"
            style={{ filter: `hue-rotate(${[0, 190, 290][i]}deg)` }}
          />
          {t(s)}
          {opt.hue === i && <Check size={16} />}
        </button>
      ))}
    </div>
  );
}
