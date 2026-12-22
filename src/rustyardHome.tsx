import { useState } from "react";
import { ArrowUpRight, ExternalLink, Search, Star } from "lucide-react";
import { useOS } from "./App";
import type { Id } from "./icons";
import { RY_REPO, RY_SITE, ryNumber, rySearch, type RyApp } from "./rustyard";
import { RY_FALLBACK_DETAILS } from "./rustyardFallback";
import { RyLogo } from "./store";
import { useI18n } from "./i18n";

const chips = [
  { label: "VS Code", q: "vscode" },
  { label: "IDM", q: "idm" },
  { label: "Task Manager", q: "task manager" },
  { label: "File Explorer", q: "file explorer" },
  { label: "grep", q: "grep" },
];

/** Start page of Rustic Browser: a rustyard.store showcase on top of the open API. */
export default function RustyardHome({
  onNavigate,
}: {
  onNavigate: (url: string) => void;
}) {
  const { open } = useOS();
  const { t } = useI18n();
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
            <small>{t("магазин приложений на Rust · rustyard.store")}</small>
          </div>
        </div>
        <h3>{t("Найдите Rust-альтернативу привычной программе")}</h3>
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
            placeholder={t("vscode, idm, task manager, file explorer…")}
            aria-label={t("Поиск по каталогу Rustyard")}
          />
          <button type="submit" disabled={loading || !q.trim()}>
            {loading ? t("Ищем…") : t("Найти")}
          </button>
        </form>
        <div className="ryhome-chips">
          <span>{t("Популярные запросы:")}</span>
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
              {t("Rust-альтернативы для «{query}»", { query: asked })}
              <span>{offline ? t("офлайн-каталог") : "Rustyard API"}</span>
            </h4>
            <a href={`${RY_SITE}/alternatives/`} target="_blank" rel="noreferrer">
              {t("Все альтернативы")} <ArrowUpRight size={13} className="rtl-flip" />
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
                        {t("вместо {name}", { name: app.alternative_to.name })} ·{" "}
                        {app.alternative_to.relation === "direct"
                          ? t("прямая замена")
                          : t("частичная")}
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
                    {t("Открыть страницу")}
                  </button>
                  <a href={app.repository} target="_blank" rel="noreferrer">
                    GitHub <ExternalLink size={12} />
                  </a>
                </div>
              </div>
            ))
          ) : (
            <div className="empty">
              {t("Rustyard ничего не нашёл по запросу «{query}». Попробуйте название программы, которую хотите заменить.", { query: asked })}
            </div>
          )}
        </section>
      )}

      <section className="ryhome-quick">
        <div className="ryhome-sechead">
          <h4>
            {t("Приложения из Rustyard, встроенные в RustonOS")}
            <span>{t("веб-версии")}</span>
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
                <button onClick={() => open(app.id as Id)}>{t("Открыть")}</button>
                <button onClick={() => onNavigate(app.page)}>
                  {t("На rustyard.store")}
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>

      <footer className="ryhome-foot">
        <a href={RY_SITE} target="_blank" rel="noreferrer">
          {t("Открыть настоящий rustyard.store")} <ArrowUpRight size={13} className="rtl-flip" />
        </a>
        <span>·</span>
        <a href={RY_REPO} target="_blank" rel="noreferrer">
          rustyardorg/rustyard
        </a>
        <span>· {t("открытый API api.rustyard.store без ключа")}</span>
      </footer>
    </div>
  );
}
