import { useEffect, useMemo, useState } from "react";
import { ArrowUpRight, Check, Copy, ExternalLink, Package, Search, Terminal } from "lucide-react";
import catalog from "../apps/catalog.json";
import { copyText } from "./utils/browser";
import "./upstreamCatalog.css";

type Recipe = { kind: string; packages?: string[]; id?: string; crate?: string };
type Entry = {
  n: number;
  id: string;
  name: string;
  url: string | null;
  slot: string | null;
  category: string;
  license: string;
  kind: string;
  recipe: Recipe | null;
  cmd: string | null;
  note: string;
};

const API = "http://127.0.0.1:8081";
const APPS = catalog.apps as Entry[];
const CATEGORIES = ["Все", ...Array.from(new Set(APPS.map((a) => a.category)))];
const KINDS: Record<string, string> = catalog.kinds;

type Job = { id: string; state: string; log: string };

export default function UpstreamCatalog() {
  const [q, setQ] = useState("");
  const [cat, setCat] = useState("Все");
  const [onlyInstallable, setOnlyInstallable] = useState(false);
  const [daemon, setDaemon] = useState<"checking" | "online" | "offline">("checking");
  const [installed, setInstalled] = useState<Record<string, boolean>>({});
  const [busy, setBusy] = useState<string | null>(null);
  const [job, setJob] = useState<Job | null>(null);
  const [copied, setCopied] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const ctl = new AbortController();
        const timer = setTimeout(() => ctl.abort(), 700);
        const h = await fetch(API + "/api/health", { signal: ctl.signal });
        clearTimeout(timer);
        if (!h.ok) throw new Error("health");
        const s = await fetch(API + "/api/status");
        const data = await s.json();
        if (alive) {
          setDaemon("online");
          setInstalled(data.installed ?? {});
        }
      } catch {
        if (alive) setDaemon("offline");
      }
    })();
    return () => {
      alive = false;
    };
  }, []);

  useEffect(() => {
    if (!job || job.state === "done" || job.state === "failed") return;
    let alive = true;
    const id = setInterval(async () => {
      try {
        const r = await fetch(API + "/api/jobs/" + job.id);
        const data = (await r.json()) as Job;
        if (!alive) return;
        setJob(data);
        if (data.state === "done" || data.state === "failed") {
          setBusy(null);
          const s = await fetch(API + "/api/status");
          setInstalled(((await s.json()).installed) ?? {});
        }
      } catch {
        if (alive) {
          setBusy(null);
          setDaemon("offline");
        }
      }
    }, 700);
    return () => {
      alive = false;
      clearInterval(id);
    };
  }, [job]);

  const filtered = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return APPS.filter((a) => {
      if (cat !== "Все" && a.category !== cat) return false;
      if (onlyInstallable && !a.recipe) return false;
      if (!needle) return true;
      return [a.name, a.id, a.category, a.license, a.note, a.url ?? "", a.slot ?? ""]
        .join(" ")
        .toLowerCase()
        .includes(needle);
    });
  }, [q, cat, onlyInstallable]);

  async function act(app: Entry, remove: boolean) {
    if (!app.recipe) return;
    setBusy(app.id);
    try {
      const r = await fetch(API + (remove ? "/api/remove" : "/api/install"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ids: [app.id] }),
      });
      const data = await r.json();
      if (!r.ok) throw new Error(data.error || "request failed");
      setJob({ id: data.job, state: data.state, log: "" });
    } catch {
      setBusy(null);
      setDaemon("offline");
    }
  }

  async function copy(app: Entry) {
    if (!app.cmd) return;
    await copyText(app.cmd);
    setCopied(app.id);
    setTimeout(() => setCopied(null), 1500);
  }

  const installable = APPS.filter((a) => a.recipe).length;

  return (
    <div className="uc">
      <div className="uc-head">
        <div className="uc-title">
          <Package size={22} />
          <div>
            <h3>Каталог RustonOS · {APPS.length} приложений</h3>
            <small>
              Все ссылки из обсуждения · без предустановки · {installable} ставятся автоматически
            </small>
          </div>
        </div>
        <span className={"uc-daemon " + daemon}>
          {daemon === "online"
            ? "установщик активен"
            : daemon === "checking"
              ? "проверка сервиса…"
              : "офлайн — только команды"}
        </span>
      </div>

      <div className="uc-controls">
        <label className="uc-search">
          <Search size={16} />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Найти по названию, ссылке, задаче…"
          />
        </label>
        <label className="uc-check">
          <input
            type="checkbox"
            checked={onlyInstallable}
            onChange={(e) => setOnlyInstallable(e.target.checked)}
          />
          <span>Только устанавливаемые</span>
        </label>
        <span className="uc-count">
          {filtered.length} из {APPS.length}
        </span>
      </div>

      <div className="uc-cats">
        {CATEGORIES.map((c) => (
          <button
            key={c}
            className={"uc-chip" + (cat === c ? " selected" : "")}
            onClick={() => setCat(c)}
          >
            {c}
          </button>
        ))}
      </div>

      {job && job.log && (
        <details className="uc-job" open={job.state !== "done"}>
          <summary>
            {job.state === "done" ? "Установка завершена" : job.state === "failed" ? "Есть ошибки" : "Выполняется…"}
          </summary>
          <pre>{job.log}</pre>
        </details>
      )}

      <div className="uc-list">
        {filtered.map((a) => {
          const isOn = !!installed[a.id];
          return (
            <div className="uc-row" key={a.id}>
              <span className="uc-num">{a.n}</span>
              <div className="uc-main">
                <div className="uc-name">
                  <b>{a.name}</b>
                  <span className="uc-kind">{KINDS[a.kind] ?? a.kind}</span>
                  <span className="uc-license">{a.license}</span>
                  {isOn && (
                    <span className="uc-installed">
                      <Check size={11} /> установлено
                    </span>
                  )}
                </div>
                <div className="uc-note">{a.note}</div>
                {a.cmd && <code className="uc-cmd">{a.cmd}</code>}
              </div>
              <div className="uc-actions">
                {a.url && (
                  <a href={a.url} target="_blank" rel="noreferrer" title={a.url}>
                    <ExternalLink size={15} />
                  </a>
                )}
                {a.cmd && (
                  <button onClick={() => copy(a)} title="Скопировать команду">
                    {copied === a.id ? <Check size={15} /> : <Copy size={15} />}
                  </button>
                )}
                {a.recipe && daemon === "online" ? (
                  <button
                    className="uc-install"
                    disabled={busy !== null}
                    onClick={() => act(a, isOn)}
                  >
                    {busy === a.id ? "…" : isOn ? "Удалить" : "Установить"}
                  </button>
                ) : (
                  <span className="uc-manual" title="Ставится вручную или внутри RustonOS">
                    <Terminal size={13} />
                  </span>
                )}
              </div>
            </div>
          );
        })}
        {filtered.length === 0 && <div className="uc-empty">Ничего не найдено</div>}
      </div>

      <div className="uc-foot">
        <a href="https://rustyard.store" target="_blank" rel="noreferrer">
          rustyard.store <ArrowUpRight size={13} />
        </a>
        <span>Свои компоненты и библиотеки не требуют установки извне</span>
      </div>
    </div>
  );
}
