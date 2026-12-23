import { useEffect, useRef, useState } from "react";
import {
  AlertTriangle,
  ArrowDownToLine,
  CheckCircle2,
  Download,
  ExternalLink,
  Pause,
  Play,
  RotateCcw,
  Trash2,
  X,
} from "lucide-react";
import { useOS } from "./App";
import { downloadBlob, fmtDuration, fmtSize, uid } from "./utils/browser";
import { appForFile } from "./links";
import { useI18n } from "./i18n";

type Status = "downloading" | "paused" | "done" | "error" | "canceled";
type Item = {
  id: string;
  url: string;
  name: string;
  size: number;
  received: number;
  status: Status;
  speed: number;
  error?: string;
  at: number;
  type?: string;
};
type Control = {
  ac?: AbortController;
  paused?: boolean;
  chunks?: Uint8Array[];
};

const HIST_KEY = "rustic-prism-history";

function loadHistory(): Item[] {
  try {
    const v = JSON.parse(localStorage.getItem(HIST_KEY) || "[]");
    return Array.isArray(v)
      ? (v
          .filter((x) => x && typeof x.url === "string")
          .map((x) => ({ ...x, speed: 0 })) as Item[])
      : [];
  } catch {
    return [];
  }
}

function hostOf(url: string) {
  try {
    return new URL(url).host;
  } catch {
    return url;
  }
}
function nameFromUrl(url: string) {
  try {
    const u = new URL(url);
    const seg = u.pathname.split("/").filter(Boolean).pop();
    if (!seg) return u.hostname;
    try {
      return decodeURIComponent(seg);
    } catch {
      return seg;
    }
  } catch {
    return "download";
  }
}
function nameFromDisposition(cd: string | null) {
  if (!cd) return "";
  const m =
    /filename\*=UTF-8''([^;]+)/i.exec(cd) || /filename="?([^";]+)"?/i.exec(cd);
  if (!m) return "";
  try {
    return decodeURIComponent(m[1].trim());
  } catch {
    return m[1].trim();
  }
}

export default function PrismApp() {
  const { notify } = useOS();
  const { t, formatTime } = useI18n();
  const [items, setItems] = useState<Item[]>(loadHistory);
  const [url, setUrl] = useState("");
  const [filter, setFilter] = useState<"all" | "active" | "done">("all");
  const ctl = useRef<Record<string, Control>>({});
  const mounted = useRef(true);

  useEffect(() => {
    const map = ctl.current;
    return () => {
      mounted.current = false;
      Object.values(map).forEach((c) => {
        c.paused = false;
        c.ac?.abort();
      });
    };
  }, []);

  // В историю попадают только завершённые / ошибочные / отменённые загрузки.
  useEffect(() => {
    try {
      const hist = items.filter((i) =>
        ["done", "error", "canceled"].includes(i.status),
      );
      localStorage.setItem(HIST_KEY, JSON.stringify(hist.slice(0, 60)));
    } catch {
      /* ignore */
    }
  }, [items]);

  function update(id: string, patch: Partial<Item>) {
    setItems((list) => list.map((x) => (x.id === id ? { ...x, ...patch } : x)));
  }

  async function start(item: Item, resumeFrom: number) {
    const c: Control = ctl.current[item.id] ?? (ctl.current[item.id] = {});
    c.paused = false;
    const ac = new AbortController();
    c.ac = ac;
    if (resumeFrom <= 0) c.chunks = [];
    const chunks = c.chunks ?? (c.chunks = []);
    let received = resumeFrom;
    let total = resumeFrom > 0 ? item.size : 0;
    let lastT = performance.now();
    let lastB = received;
    update(item.id, {
      status: "downloading",
      error: undefined,
      speed: 0,
      received,
      size: total,
    });
    try {
      const headers: Record<string, string> = {};
      if (resumeFrom > 0) headers.Range = `bytes=${resumeFrom}-`;
      const res = await fetch(item.url, { signal: ac.signal, headers });
      if (resumeFrom > 0 && res.status !== 206) {
        // Сервер не поддержал докачку — начинаем заново.
        chunks.length = 0;
        received = 0;
      }
      if (!res.ok) throw new Error("HTTP " + res.status);
      const len = Number(res.headers.get("content-length") || 0);
      total =
        resumeFrom > 0 && res.status === 206 && len
          ? received + len
          : len || 0;
      const name =
        nameFromDisposition(res.headers.get("content-disposition")) ||
        item.name ||
        nameFromUrl(item.url);
      const type = res.headers.get("content-type") || "";
      if (res.body) {
        const reader = res.body.getReader();
        for (;;) {
          const { done, value } = await reader.read();
          if (done) break;
          if (value?.length) {
            chunks.push(value);
            received += value.length;
          }
          const now = performance.now();
          if (now - lastT >= 160) {
            if (!mounted.current) return;
            update(item.id, {
              received,
              size: total,
              speed: (received - lastB) / ((now - lastT) / 1000),
              name,
              type,
            });
            lastT = now;
            lastB = received;
          }
        }
      } else {
        const buf = new Uint8Array(await res.arrayBuffer());
        chunks.push(buf);
        received += buf.length;
      }
      if (!mounted.current) return;
      const blob = new Blob(chunks as BlobPart[], { type });
      delete ctl.current[item.id];
      update(item.id, {
        status: "done",
        received,
        size: received,
        speed: 0,
        name,
        type,
      });
      downloadBlob(name, blob);
      const target = appForFile(name);
      notify(t("Скачано: {name} · {size}", { name, size: fmtSize(received) }), {
        app: "prism",
        category: "download",
        tone: "download",
        ...(target ? { actions: [{ label: t("Открыть"), app: target }] } : {}),
      });
    } catch (e) {
      if (!mounted.current) return;
      const cur = ctl.current[item.id];
      if (cur?.paused) {
        update(item.id, { status: "paused", speed: 0, received, size: total });
      } else if (ac.signal.aborted) {
        delete ctl.current[item.id];
        update(item.id, { status: "canceled", speed: 0 });
      } else {
        delete ctl.current[item.id];
        update(item.id, {
          status: "error",
          speed: 0,
          error: (e as Error)?.message || t("Ошибка сети"),
        });
        notify(t("Не удалось скачать: {name}", { name: item.name }), {
          app: "prism",
          category: "error",
          tone: "error",
        });
      }
    }
  }

  function add(raw: string) {
    let s = raw.trim();
    if (!s) return;
    if (/^\.?\//.test(s)) {
      try {
        s = new URL(s, location.href).href;
      } catch {
        /* ignore */
      }
    } else if (!/^https?:\/\//i.test(s)) s = "https://" + s;
    try {
      new URL(s);
    } catch {
      return notify(t("Некорректная ссылка"));
    }
    const item: Item = {
      id: uid(),
      url: s,
      name: nameFromUrl(s),
      size: 0,
      received: 0,
      status: "downloading",
      speed: 0,
      at: Date.now(),
    };
    setItems((l) => [item, ...l]);
    setUrl("");
    start(item, 0);
  }

  function pause(id: string) {
    const c = ctl.current[id];
    if (!c) return;
    c.paused = true;
    c.ac?.abort();
  }
  function resume(it: Item) {
    start(it, it.received);
  }
  function cancel(id: string) {
    const it = items.find((x) => x.id === id);
    const c = ctl.current[id];
    if (c) {
      c.paused = false;
      c.ac?.abort();
      if (!c.ac) delete ctl.current[id];
    }
    if (it?.status === "paused") {
      delete ctl.current[id];
      update(id, { status: "canceled", speed: 0 });
    }
  }
  function retry(it: Item) {
    delete ctl.current[it.id];
    start({ ...it, received: 0, size: 0, error: undefined }, 0);
  }
  function remove(id: string) {
    const c = ctl.current[id];
    if (c) {
      c.paused = false;
      c.ac?.abort();
      delete ctl.current[id];
    }
    setItems((l) => l.filter((x) => x.id !== id));
  }
  function clearDone() {
    setItems((l) => l.filter((x) => x.status !== "done"));
  }

  const shown = items.filter((i) =>
    filter === "all"
      ? true
      : filter === "active"
        ? i.status === "downloading" || i.status === "paused"
        : i.status === "done",
  );
  const activeCount = items.filter(
    (i) => i.status === "downloading" || i.status === "paused",
  ).length;
  const doneCount = items.filter((i) => i.status === "done").length;
  const zipDemo =
    typeof location !== "undefined"
      ? new URL("./RustonOS.zip", location.href).href
      : "./RustonOS.zip";
  const readmeDemo =
    "https://raw.githubusercontent.com/rustyardorg/rustyard/main/README.md";

  return (
    <div className="box prism">
      <div className="pr-head">
        <img src="./apps/prism.png" alt="" width={46} height={46} />
        <div className="pr-head-title">
          <h2>Prism</h2>
          <small>
            {t("Менеджер загрузок для RustonOS · веб-версия Prism из Rustyard")}
          </small>
        </div>
        <a
          href="https://github.com/FortoGraphy/prism-download-manager"
          target="_blank"
          rel="noreferrer"
          className="ry-link"
        >
          GitHub <ExternalLink size={13} />
        </a>
      </div>

      <form
        className="pr-add"
        onSubmit={(e) => {
          e.preventDefault();
          add(url);
        }}
      >
        <input
          value={url}
          onChange={(e) => setUrl(e.target.value)}
          placeholder={t("https://example.com/file.zip или ссылка на файл")}
          aria-label={t("Ссылка для скачивания")}
        />
        <button className="vault-primary" type="submit" disabled={!url.trim()}>
          <ArrowDownToLine size={16} /> {t("Скачать")}
        </button>
      </form>
      <div className="pr-demo">
        <span>{t("Попробовать:")}</span>
        <button type="button" onClick={() => add(readmeDemo)}>
          README Rustyard
        </button>
        <button type="button" onClick={() => add(zipDemo)}>
          RustonOS.zip
        </button>
        <small>
          {t("Ссылка скачивается браузером. Если сайт запрещает CORS, появится кнопка «напрямую».")}
        </small>
      </div>

      <div className="pr-filters">
        <button
          className={filter === "all" ? "selected" : ""}
          onClick={() => setFilter("all")}
        >
          {t("Все")} <small>{items.length}</small>
        </button>
        <button
          className={filter === "active" ? "selected" : ""}
          onClick={() => setFilter("active")}
        >
          {t("Активные")} <small>{activeCount}</small>
        </button>
        <button
          className={filter === "done" ? "selected" : ""}
          onClick={() => setFilter("done")}
        >
          {t("Завершённые")} <small>{doneCount}</small>
        </button>
        <div className="grow" />
        <button disabled={!doneCount} onClick={clearDone}>
          <Trash2 size={14} /> {t("Очистить готовые")}
        </button>
      </div>

      {shown.length === 0 ? (
        <div className="empty">
          {items.length
            ? t("В этом фильтре пока пусто")
            : t("Загрузок пока нет. Вставьте ссылку на файл или нажмите «RustonOS.zip».")}
        </div>
      ) : (
        shown.map((it) => {
          const pct = it.size ? Math.min(100, (it.received / it.size) * 100) : 0;
          const active = it.status === "downloading" || it.status === "paused";
          return (
            <div className={"pr-item " + it.status} key={it.id}>
              <span className="pr-ic">
                {it.status === "done" ? (
                  <CheckCircle2 size={19} />
                ) : it.status === "error" ? (
                  <AlertTriangle size={19} />
                ) : it.status === "paused" ? (
                  <Pause size={18} />
                ) : it.status === "canceled" ? (
                  <X size={18} />
                ) : (
                  <Download size={18} />
                )}
              </span>
              <div className="pr-main">
                <div className="pr-name">
                  <b title={it.name}>{it.name}</b>
                  <small title={it.url}>{hostOf(it.url)}</small>
                </div>
                {active && (
                  <>
                    <div
                      className={
                        "pr-bar" +
                        (it.size ? "" : " indeterminate") +
                        (it.status === "paused" ? " paused" : "")
                      }
                    >
                      <i style={it.size ? { width: pct + "%" } : undefined} />
                    </div>
                    <div className="pr-meta">
                      <span>
                        {it.received ? fmtSize(it.received) : "…"}
                        {it.size ? " / " + fmtSize(it.size) : ""}
                        {it.size ? " · " + Math.round(pct) + "%" : ""}
                      </span>
                      <span>
                        {it.status === "paused"
                          ? t("пауза")
                          : it.speed > 0
                            ? fmtSize(it.speed) + "/" + t("с")
                            : "…"}
                        {it.status === "downloading" &&
                        it.size &&
                        it.speed > 0
                          ? " · " +
                            t("осталось ~{time}", {
                              time: fmtDuration((it.size - it.received) / it.speed),
                            })
                          : ""}
                      </span>
                    </div>
                  </>
                )}
                {it.status === "done" && (
                  <div className="pr-meta">
                    <span>
                      {t("Готово")} · {fmtSize(it.size)} ·{" "}
                      {formatTime(it.at, {
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </span>
                    <span>{t("сохранено в загрузки браузера")}</span>
                  </div>
                )}
                {it.status === "canceled" && (
                  <div className="pr-meta">
                    <span>{t("Отменено")}</span>
                    <a href={it.url} target="_blank" rel="noreferrer">
                      {t("Открыть напрямую")} <ExternalLink size={11} />
                    </a>
                  </div>
                )}
                {it.status === "error" && (
                  <div className="pr-meta err">
                    <span>
                      {t("Ошибка: {error}. Сайт может запрещать CORS.", { error: it.error ?? "" })}
                    </span>
                    <a href={it.url} target="_blank" rel="noreferrer">
                      {t("Открыть напрямую")} <ExternalLink size={12} />
                    </a>
                  </div>
                )}
              </div>
              <div className="pr-actions">
                {it.status === "downloading" && (
                  <>
                    <button title={t("Пауза")} onClick={() => pause(it.id)}>
                      <Pause size={15} />
                    </button>
                    <button title={t("Отменить загрузку")} onClick={() => cancel(it.id)}>
                      <X size={15} />
                    </button>
                  </>
                )}
                {it.status === "paused" && (
                  <>
                    <button title={t("Продолжить загрузку")} onClick={() => resume(it)}>
                      <Play size={15} />
                    </button>
                    <button title={t("Отменить загрузку")} onClick={() => cancel(it.id)}>
                      <X size={15} />
                    </button>
                  </>
                )}
                {(it.status === "done" ||
                  it.status === "error" ||
                  it.status === "canceled") && (
                  <>
                    <button
                      title={it.status === "done" ? t("Скачать снова") : t("Повторить")}
                      onClick={() => retry(it)}
                    >
                      <RotateCcw size={15} />
                    </button>
                    <button title={t("Удалить из списка")} onClick={() => remove(it.id)}>
                      <Trash2 size={15} />
                    </button>
                  </>
                )}
              </div>
            </div>
          );
        })
      )}
    </div>
  );
}
