import { useState } from "react";
import { ArrowUpRight, ExternalLink, Search, Star } from "lucide-react";
import { useOS } from "./App";
import type { Id } from "./icons";
import { RY_REPO, RY_SITE, ryNumber, rySearch, type RyApp } from "./rustyard";
import { RY_FALLBACK_DETAILS } from "./rustyardFallback";
import { RyLogo } from "./store";

const chips = [
  { label: "VS Code", q: "vscode" },
  { label: "IDM", q: "idm" },
  { label: "Task Manager", q: "task manager" },
  { label: "File Explorer", q: "file explorer" },
  { label: "grep", q: "grep" },
];

/** Стартовая страница Rustic Browser: витрина rustyard.store поверх открытого API. */
export default function RustyardHome({
  onNavigate,
}: {
  onNavigate: (url: string) => void;
}) {
  const { open } = useOS();
  const [q, setQ] = useState("");
  const [results, setResults] = useState<RyApp[] | null>(null);
  const [loading, setLoading] = useState(false);
  const [offline, setOffline] = useState(false);
  const [asked, setAsked] = useState("");
  const builtin = Object.values(RY_FALLBACK_DETAILS) as RyApp[];

  async function search(text: string) {
    const query = text.trim();
    if (!query) return;
    setQ(query);
    setLoading(true);
    setAsked(query);
    const r = await rySearch({ q: query, os: "windows", limit: 8 });
    setResults(r.items);
    setOffline(r.offline);
    setLoading(false);
  }

  return (
    <div className="ryhome">
      <section className="ryhome-hero">
        <div className="ryhome-brand">
          <img src="./apps/rustyard.png" alt="" width={46} height={46} />
          <div>
            <b>Rustyard</b>
            <small>магазин приложений на Rust · rustyard.store</small>
          </div>
        </div>
        <h3>Найдите Rust-альтернативу привычной программе</h3>
        <form
          className="ryhome-search"
          onSubmit={(e) => {
            e.preventDefault();
            search(q);
          }}
        >
          <Search size={18} />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="vscode, idm, task manager, file explorer…"
            aria-label="Поиск по каталогу Rustyard"
          />
          <button type="submit" disabled={loading || !q.trim()}>
            {loading ? "Ищем…" : "Найти"}
          </button>
        </form>
        <div className="ryhome-chips">
          <span>Популярные запросы:</span>
          {chips.map((c) => (
            <button key={c.q} onClick={() => search(c.q)}>
              {c.label}
            </button>
          ))}
        </div>
      </section>

      {results && (
        <section className="ryhome-results">
          <div className="ryhome-sechead">
            <h4>
              Rust-альтернативы для «{asked}»
              <span>{offline ? "офлайн-каталог" : "Rustyard API"}</span>
            </h4>
            <a href={`${RY_SITE}/alternatives/`} target="_blank" rel="noreferrer">
              Все альтернативы <ArrowUpRight size={13} />
            </a>
          </div>
          {results.length ? (
            results.map((app) => (
              <div className="ryhome-result" key={app.id}>
                <RyLogo app={app} size={40} />
                <div className="ryhome-result-body">
                  <b>
                    {app.name}
                    {app.alternative_to && (
                      <span
                        className={
                          "ry-pill " + app.alternative_to.relation
                        }
                      >
                        вместо {app.alternative_to.name} ·{" "}
                        {app.alternative_to.relation === "direct"
                          ? "прямая замена"
                          : "частичная"}
                      </span>
                    )}
                  </b>
                  <p>{app.description}</p>
                  <small>
                    <Star size={11} fill="currentColor" /> {ryNumber(app.stars)}
                    {" · "}
                    {app.latest_version ?? "—"}
                    {" · "}
                    <code>{app.install}</code>
                  </small>
                </div>
                <div className="ryhome-result-actions">
                  <button onClick={() => onNavigate(app.page)}>
                    Открыть страницу
                  </button>
                  <a href={app.repository} target="_blank" rel="noreferrer">
                    GitHub <ExternalLink size={12} />
                  </a>
                </div>
              </div>
            ))
          ) : (
            <div className="empty">
              Rustyard ничего не нашёл по запросу «{asked}». Попробуйте название
              программы, которую хотите заменить.
            </div>
          )}
        </section>
      )}

      <section className="ryhome-quick">
        <div className="ryhome-sechead">
          <h4>
            Приложения из Rustyard, встроенные в RustonOS
            <span>веб-версии</span>
          </h4>
        </div>
        <div className="ryhome-apps">
          {builtin.map((app) => (
            <div className="ryhome-app" key={app.id}>
              <RyLogo app={app} size={38} />
              <div>
                <b>{app.name}</b>
                <small>{app.description}</small>
              </div>
              <div className="ryhome-app-actions">
                <button onClick={() => open(app.id as Id)}>Открыть</button>
                <button onClick={() => onNavigate(app.page)}>
                  На rustyard.store
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>

      <footer className="ryhome-foot">
        <a href={RY_SITE} target="_blank" rel="noreferrer">
          Открыть настоящий rustyard.store <ArrowUpRight size={13} />
        </a>
        <span>·</span>
        <a href={RY_REPO} target="_blank" rel="noreferrer">
          rustyardorg/rustyard
        </a>
        <span>· открытый API api.rustyard.store без ключа</span>
      </footer>
    </div>
  );
}
