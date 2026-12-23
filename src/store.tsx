import { useEffect, useState } from "react";
import {
  ArrowLeft,
  ArrowUpRight,
  Check,
  Copy,
  Download,
  ExternalLink,
  GitBranch,
  Package,
  RefreshCw,
  Search,
  ShieldCheck,
  Star,
  Trash2,
} from "lucide-react";
import { saved, useOS } from "./App";
import type { Id } from "./icons";
import { copyText, fmtSize } from "./utils/browser";
import {
  RY_BUILTIN,
  RY_CATEGORY_LABEL,
  RY_OS_LABEL,
  RY_SITE,
  ryApp,
  ryCategories,
  ryFileMatchesOs,
  ryLogo,
  ryNumber,
  rySearch,
  type RyApp,
  type RyAppDetail,
  type RyCategory,
  type RyOs,
} from "./rustyard";
import { RY_FALLBACK_DETAILS } from "./rustyardFallback";
import { useI18n } from "./i18n";
import UpstreamCatalog from "./upstreamCatalog";
import { UpdatesPanel, useUpdates } from "./updates";

type OsFilter = RyOs | "all";

function detectOs(): OsFilter {
  const ua = typeof navigator === "undefined" ? "" : navigator.userAgent;
  if (/Mac/i.test(ua)) return "macos";
  if (/Linux/i.test(ua) && !/Android/i.test(ua)) return "linux";
  return "windows";
}

function seedInstalled(): Record<string, RyApp> {
  return Object.fromEntries(
    Object.values(RY_FALLBACK_DETAILS).map((d) => [d.id, d as RyApp]),
  );
}

function isBuiltin(id: string) {
  return !!RY_BUILTIN[id];
}

export function RyLogo({
  app,
  size = 44,
}: {
  app: Pick<RyApp, "id" | "name" | "repository">;
  size?: number;
}) {
  const [bad, setBad] = useState(false);
  const src = ryLogo(app);
  if (src && !bad)
    return (
      <img
        className="ry-logo"
        src={src}
        width={size}
        height={size}
        alt=""
        loading="lazy"
        onError={() => setBad(true)}
      />
    );
  return (
    <span
      className="ry-logo ry-letter"
      style={{ width: size, height: size, fontSize: size * 0.42 }}
    >
      {app.name.slice(0, 1).toUpperCase()}
    </span>
  );
}

function relationLabel(r: string, t: (s: string) => string) {
  return r === "direct" ? t("прямая замена") : t("частичная замена");
}

function testLabel(outcome: string, t: (s: string) => string) {
  if (outcome === "starts") return t("запускается");
  if (outcome === "fails") return t("не запускается");
  return outcome;
}

function AppDetail({
  app,
  os,
  installed,
  onBack,
  onInstall,
  onRemove,
}: {
  app: RyApp;
  os: OsFilter;
  installed: boolean;
  onBack: () => void;
  onInstall: (a: RyApp) => void;
  onRemove: (id: string) => void;
}) {
  const { open, notify } = useOS();
  const { t, formatDate } = useI18n();
  const [full, setFull] = useState<RyAppDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [offline, setOffline] = useState(false);
  const [err, setErr] = useState("");
  const [reload, setReload] = useState(0);
  useEffect(() => {
    let alive = true;
    setLoading(true);
    setErr("");
    ryApp(app.id, app)
      .then((r) => {
        if (!alive) return;
        setFull(r.app);
        setOffline(r.offline);
        setLoading(false);
      })
      .catch((e) => {
        if (!alive) return;
        setErr(String(e?.message || e));
        setLoading(false);
      });
    return () => {
      alive = false;
    };
  }, [app, reload]);
  const a: RyApp = full ?? app;
  const files = [...(full?.files ?? [])].sort(
    (x, y) =>
      Number(ryFileMatchesOs(y.name, os === "all" ? undefined : os)) -
      Number(ryFileMatchesOs(x.name, os === "all" ? undefined : os)),
  );
  const builtin = isBuiltin(a.id);
  const ownTest = (full?.tested ?? []).filter(
    (t) => os === "all" || t.os === os,
  );
  async function copyCmd() {
    notify(
      (await copyText(a.install))
        ? t("Команда скопирована: {cmd}", { cmd: a.install })
        : t("Не удалось скопировать команду"),
    );
  }
  return (
    <div className="ry-detail">
      <div className="ry-detail-top">
        <button onClick={onBack}>
          <ArrowLeft size={16} className="rtl-flip" /> {t("К каталогу")}
        </button>
        <div className="grow" />
        <span className={"ry-status " + (offline ? "off" : "")}>
          {offline ? t("офлайн-данные") : "Rustyard API"}
        </span>
      </div>
      <div className="ry-detail-head">
        <RyLogo app={a} size={68} />
        <div className="ry-detail-title">
          <h3>
            {a.name}
            {builtin && <span className="ry-pill builtin">{t("встроено в RustonOS")}</span>}
            {installed && <span className="ry-pill ok"><Check size={11} /> {t("установлено")}</span>}
          </h3>
          <div className="ry-detail-sub">
            {a.latest_version && <span>{a.latest_version}</span>}
            {a.category && <span>{t(RY_CATEGORY_LABEL[a.category] ?? a.category)}</span>}
            {a.license && <span>{a.license}</span>}
            {a.gui ? <span>GUI</span> : <span>CLI</span>}
            {a.new_project && <span>{t("новый проект")}</span>}
          </div>
        </div>
      </div>
      <p className="ry-desc">{a.description}</p>
      <div className="ry-stats">
        <span>
          <Star size={14} fill="currentColor" />{" "}
          {t("звёзд на GitHub: {n}", { n: ryNumber(a.stars) })}
        </span>
        <span>{a.rust_percent}% Rust</span>
        <span>{a.platforms.map((p) => RY_OS_LABEL[p]).join(" · ")}</span>
        {a.released_at && (
          <span>
            {t("релиз {date}", {
              date: formatDate(a.released_at, {
                day: "numeric",
                month: "short",
                year: "numeric",
              }),
            })}
          </span>
        )}
      </div>
      <div className="ry-actions">
        {builtin ? (
          <button className="vault-primary" onClick={() => open(a.id as Id)}>
            {t("Открыть в RustonOS")}
          </button>
        ) : installed ? (
          <button onClick={() => onRemove(a.id)}>
            <Trash2 size={16} /> {t("Удалить из «Моих приложений»")}
          </button>
        ) : (
          <button className="vault-primary" onClick={() => onInstall(a)}>
            <Package size={16} /> {t("Установить")}
          </button>
        )}
        <button onClick={() => open("browser", a.page)}>
          <ArrowUpRight size={16} className="rtl-flip" /> {t("Страница на rustyard.store")}
        </button>
        <a href={a.repository} target="_blank" rel="noreferrer">
          <GitBranch size={16} /> GitHub
        </a>
        {a.homepage && (
          <a href={a.homepage} target="_blank" rel="noreferrer">
            <ExternalLink size={16} /> {t("Сайт")}
          </a>
        )}
      </div>
      {err && <div className="ry-note warn">{t("Не удалось загрузить описание: {error}", { error: err })}</div>}
      {offline && !err && (
        <div className="ry-note">
          {t("API Rustyard сейчас недоступен — показаны сохранённые данные.")}
          <button onClick={() => setReload(reload + 1)}>
            <RefreshCw size={13} /> {t("Повторить")}
          </button>
        </div>
      )}

      {a.replaces.length > 0 && (
        <section className="ry-section">
          <h4>{t("Что заменяет")}</h4>
          {a.replaces.map((r) => (
            <div className="ry-replace" key={r.name + r.relation}>
              <div className="ry-replace-head">
                <b>{r.name}</b>
                <span className={"ry-pill " + r.relation}>{relationLabel(r.relation, t)}</span>
              </div>
              {r.notes && <p>{r.notes}</p>}
            </div>
          ))}
        </section>
      )}

      <section className="ry-section">
        <h4>{t("Установка через Rustyard")}</h4>
        <div className="ry-cmd">
          <code>$ {a.install}</code>
          <button title={t("Скопировать команду")} onClick={copyCmd}>
            <Copy size={15} />
          </button>
        </div>
        <p className="ry-hint">
          {builtin
            ? t("В веб-прототипе уже работает встроенная веб-версия этого приложения. Нативную сборку на компьютере ставит Rustyard этой командой.")
            : t("В веб-прототипе «Установить» только добавляет приложение в «Мои приложения». Настоящую установку на компьютере выполняет Rustyard этой командой (CLI или приложение Rustyard).")}
        </p>
      </section>

      {(loading || files.length > 0 || ownTest.length > 0) && (
        <section className="ry-section">
          <h4>{t("Файлы релиза {version}", { version: a.latest_version ?? "" })}</h4>
          {loading && <div className="ry-hint">{t("Загрузка списка файлов…")}</div>}
          {files.map((f) => {
            const match = os === "all" || ryFileMatchesOs(f.name, os);
            return (
              <div className={"ry-file" + (match ? "" : " dim")} key={f.name}>
                <div className="ry-file-name">
                  <b title={f.name}>{f.name}</b>
                  <small>
                    {fmtSize(f.size)}
                    {f.sha256 ? " · sha256 " + f.sha256.slice(0, 12) + "…" : ""}
                  </small>
                </div>
                <div className="ry-file-actions">
                  {f.sha256 && (
                    <button
                      title={t("Скопировать SHA-256: {hash}", { hash: f.sha256 })}
                      onClick={async () =>
                        notify(
                          (await copyText(f.sha256!))
                            ? t("SHA-256 скопирован")
                            : t("Не удалось скопировать"),
                        )
                      }
                    >
                      <ShieldCheck size={15} />
                    </button>
                  )}
                  <a
                    href={f.url}
                    target="_blank"
                    rel="noreferrer"
                    title={t("Скачать {name}", { name: f.name })}
                  >
                    <Download size={15} />
                  </a>
                </div>
              </div>
            );
          })}
          {ownTest.length > 0 && (
            <div className="ry-tests">
              {ownTest.map((test) => (
                <span
                  key={test.platform}
                  className={"ry-pill " + (test.outcome === "starts" ? "ok" : "bad")}
                  title={test.detail ?? undefined}
                >
                  {test.platform}: {testLabel(test.outcome, t)}
                </span>
              ))}
            </div>
          )}
        </section>
      )}
      {!loading && files.length === 0 && !err && (
        <div className="ry-hint">
          {t("Список файлов недоступен офлайн. Откройте страницу приложения на rustyard.store, чтобы увидеть релизы.")}
        </div>
      )}
    </div>
  );
}

function AppCard({
  app,
  onOpen,
  onOpenBuiltin,
}: {
  app: RyApp;
  onOpen: (a: RyApp) => void;
  onOpenBuiltin: (a: RyApp) => void;
}) {
  const { t } = useI18n();
  const builtin = isBuiltin(app.id);
  return (
    <div
      className="ry-card"
      role="button"
      tabIndex={0}
      onClick={() => onOpen(app)}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          onOpen(app);
        }
      }}
    >
      <div className="ry-card-head">
        <RyLogo app={app} size={42} />
        <div className="ry-card-title">
          <b>{app.name}</b>
          <small>
            {app.category ? t(RY_CATEGORY_LABEL[app.category] ?? app.category) : app.kind}
            {app.latest_version ? " · " + app.latest_version : ""}
          </small>
        </div>
      </div>
      <p>{app.description}</p>
      <div className="ry-card-foot">
        <span className="ry-stars">
          <Star size={12} fill="currentColor" /> {ryNumber(app.stars)}
        </span>
        <span>{app.platforms.map((p) => RY_OS_LABEL[p]).join(" · ")}</span>
        <span className="ry-rust">{app.rust_percent}% Rust</span>
      </div>
      {(app.alternative_to || builtin) && (
        <div className="ry-card-badges">
          {builtin && <span className="ry-pill builtin">{t("встроено")}</span>}
          {app.alternative_to && (
            <span className="ry-pill">
              {t("вместо {name}", { name: app.alternative_to.name })} ·{" "}
              {app.alternative_to.relation === "direct" ? t("прямая") : t("частичная")}
            </span>
          )}
          {builtin && (
            <button
              className="ry-mini"
              onClick={(e) => {
                e.stopPropagation();
                onOpenBuiltin(app);
              }}
            >
              {t("Открыть")}
            </button>
          )}
        </div>
      )}
    </div>
  );
}

type StoreTab = "catalog" | "mine" | "list" | "updates";

/** The quick settings can ask the Store to open directly on a tab. */
function initialTab(): StoreTab {
  const wanted = localStorage.getItem("rustyard-tab");
  localStorage.removeItem("rustyard-tab");
  return wanted === "updates" || wanted === "list" || wanted === "mine" ? wanted : "catalog";
}

/** Another app can pre-fill the Store search (see src/links.ts). */
function initialQuery(): string {
  const q = localStorage.getItem("rustyard-query") ?? "";
  localStorage.removeItem("rustyard-query");
  return q;
}

export default function StoreApp() {
  const { open, notify } = useOS();
  const { t } = useI18n();
  const [tab, setTab] = useState<StoreTab>(initialTab);
  const updates = useUpdates(10 * 60 * 1000);
  const [q, setQ] = useState(initialQuery);
  const [dq, setDq] = useState("");
  const [os, setOs] = useState<OsFilter>(detectOs);
  const [cat, setCat] = useState("");
  const [cats, setCats] = useState<RyCategory[]>([]);
  const [items, setItems] = useState<RyApp[]>([]);
  const [loading, setLoading] = useState(true);
  const [offline, setOffline] = useState(false);
  const [reload, setReload] = useState(0);
  const [detail, setDetail] = useState<RyApp | null>(null);
  const [installed, setInstalled] = saved<Record<string, RyApp>>(
    "rustic-rustyard-installed",
    seedInstalled(),
  );

  useEffect(() => {
    const t = setTimeout(() => setDq(q.trim()), 350);
    return () => clearTimeout(t);
  }, [q]);

  useEffect(() => {
    let alive = true;
    ryCategories().then((r) => {
      if (alive) setCats(r.items);
    });
    return () => {
      alive = false;
    };
  }, []);

  useEffect(() => {
    if (tab !== "catalog") return;
    let alive = true;
    setLoading(true);
    rySearch({
      q: dq,
      os: os === "all" ? undefined : os,
      category: cat || undefined,
      limit: 24,
    }).then((r) => {
      if (!alive) return;
      setItems(r.items);
      setOffline(r.offline);
      setLoading(false);
    });
    return () => {
      alive = false;
    };
  }, [dq, os, cat, tab, reload]);

  const installedList = Object.values(installed).sort((a, b) =>
    a.name.localeCompare(b.name),
  );
  const builtinApps = Object.values(RY_FALLBACK_DETAILS) as RyApp[];

  function install(app: RyApp) {
    setInstalled((v) => ({ ...v, [app.id]: app }));
    notify(
      t("Приложение добавлено в «Мои приложения»: {name}. Настоящая установка в RustOS: {cmd}", {
        name: app.name,
        cmd: app.install,
      }),
    );
  }
  function remove(id: string) {
    const name = installed[id]?.name ?? id;
    setInstalled((v) => {
      const next = { ...v };
      delete next[id];
      return next;
    });
    notify(t("{name} удалён из «Моих приложений»", { name }));
  }
  function openApp(app: RyApp) {
    if (isBuiltin(app.id)) open(app.id as Id);
    else setDetail(app);
  }

  return (
    <div className="box store ry">
      <div className="ry-top">
        <img className="ry-brand" src="./apps/rustyard.png" alt="Rustyard" />
        <div className="ry-top-title">
          <h2>
            Rustyard <span>· Store</span>
          </h2>
          <small>{t("Открытый каталог Rust-приложений · rustyard.store")}</small>
        </div>
        <span className={"ry-status " + (offline ? "off" : "")}>
          {offline ? t("офлайн-каталог") : "API Rustyard"}
        </span>
      </div>

      {detail ? (
        <AppDetail
          app={detail}
          os={os}
          installed={!!installed[detail.id]}
          onBack={() => setDetail(null)}
          onInstall={install}
          onRemove={remove}
        />
      ) : (
        <>
          <div className="ry-tabs">
            <button
              className={tab === "catalog" ? "selected" : ""}
              onClick={() => setTab("catalog")}
            >
              {t("Каталог")}
            </button>
            <button
              className={tab === "mine" ? "selected" : ""}
              onClick={() => setTab("mine")}
            >
              {t("Мои приложения ({n})", { n: installedList.length })}
            </button>
            <button
              className={tab === "list" ? "selected" : ""}
              onClick={() => setTab("list")}
            >
              {t("Список RustonOS · 73")}
            </button>
            <button
              className={tab === "updates" ? "selected" : ""}
              onClick={() => setTab("updates")}
            >
              {t("Обновления")}
              {updates.info.packages.length > 0 && <em className="tabDot" />}
            </button>
            <div className="grow" />
            <a className="ry-link" href={RY_SITE} target="_blank" rel="noreferrer">
              rustyard.store <ArrowUpRight size={14} className="rtl-flip" />
            </a>
          </div>

          {tab === "catalog" && (
            <>
              <div className="ry-searchrow">
                <label className="ry-search">
                  <Search size={17} />
                  <input
                    placeholder={t("Что заменить? vscode, idm, task manager…")}
                    value={q}
                    onChange={(e) => setQ(e.target.value)}
                  />
                </label>
                <select
                  className="ry-select"
                  value={os}
                  onChange={(e) => setOs(e.target.value as OsFilter)}
                  title={t("Система")}
                  aria-label={t("Система")}
                >
                  <option value="windows">Windows</option>
                  <option value="macos">macOS</option>
                  <option value="linux">Linux</option>
                  <option value="all">{t("Все системы")}</option>
                </select>
              </div>
              <div className="ry-cats">
                <button
                  className={cat === "" ? "selected" : ""}
                  onClick={() => setCat("")}
                >
                  {t("Все")}
                </button>
                {cats.map((c) => (
                  <button
                    key={c.id}
                    className={cat === c.id ? "selected" : ""}
                    onClick={() => setCat(cat === c.id ? "" : c.id)}
                  >
                    {t(RY_CATEGORY_LABEL[c.id] ?? c.id)}
                    <small>{c.apps}</small>
                  </button>
                ))}
              </div>

              {!dq && !cat && (
                <>
                  <div className="ry-hero">
                    <div className="ry-hero-copy">
                      <span className="ry-hero-kicker">{t("Rustyard · встроено в RustonOS")}</span>
                      <h3>{t("Магазин приложений на Rust")}</h3>
                      <p>
                        {t("Открытый магазин и пакетный менеджер Rust-программ для Windows, macOS и Linux. Rustic Store читает его каталог напрямую через открытый API.")}
                      </p>
                      <div className="ry-hero-actions">
                        <a href={RY_SITE} target="_blank" rel="noreferrer">
                          <ArrowUpRight size={15} className="rtl-flip" /> {t("Открыть rustyard.store")}
                        </a>
                        <a
                          href="https://github.com/rustyardorg/rustyard"
                          target="_blank"
                          rel="noreferrer"
                        >
                          <GitBranch size={15} /> rustyardorg/rustyard
                        </a>
                      </div>
                    </div>
                  </div>
                  <div className="ry-listhead ry-feathead">
                    <h3>{t("Встроено в RustonOS")}</h3>
                    <span className="ry-count">
                      {t("веб-версии приложений из Rustyard")}
                    </span>
                  </div>
                  <div className="ry-featured">
                    {builtinApps.map((app) => (
                      <div className="ry-feature" key={app.id}>
                        <div className="ry-feature-top">
                          <RyLogo app={app} size={36} />
                          <div className="ry-feature-body">
                            <b>{app.name}</b>
                            <small title={app.description}>
                              {app.category
                                ? t(RY_CATEGORY_LABEL[app.category] ?? app.category)
                                : app.kind}{" "}
                              ·{" "}
                              {app.platforms
                                .map((p) => RY_OS_LABEL[p])
                                .join(" · ")}
                            </small>
                          </div>
                        </div>
                        <div className="ry-feature-actions">
                          <button onClick={() => open(app.id as Id)}>
                            {t("Открыть")}
                          </button>
                          <button onClick={() => setDetail(app)}>
                            {t("Подробнее")}
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </>
              )}

              <div className="ry-listhead">
                <h3>
                  {dq
                    ? t("Поиск: «{query}»", { query: dq })
                    : cat
                      ? t(RY_CATEGORY_LABEL[cat] ?? cat)
                      : t("Популярное в Rustyard")}
                </h3>
                <span className="ry-count">
                  {loading
                    ? t("загрузка…")
                    : t("Приложений: {n}", { n: items.length })}
                </span>
                <button
                  className="ry-refresh"
                  title={t("Обновить")}
                  aria-label={t("Обновить")}
                  onClick={() => setReload(reload + 1)}
                >
                  <RefreshCw size={15} />
                </button>
              </div>
              {offline && (
                <div className="ry-note">
                  {t("API Rustyard недоступен — показан офлайн-снимок каталога.")}
                  <button onClick={() => setReload(reload + 1)}>
                    <RefreshCw size={13} /> {t("Повторить")}
                  </button>
                </div>
              )}
              {loading ? (
                <div className="ry-skel">
                  {Array.from({ length: 6 }, (_, i) => (
                    <div className="ry-card skeleton" key={i} />
                  ))}
                </div>
              ) : items.length ? (
                <div className="ry-grid">
                  {items.map((app) => (
                    <AppCard
                      key={app.id}
                      app={app}
                      onOpen={setDetail}
                      onOpenBuiltin={openApp}
                    />
                  ))}
                </div>
              ) : (
                <div className="empty">
                  {t("Ничего не найдено. Попробуйте «vscode», «download manager» или «task manager».")}
                </div>
              )}
            </>
          )}

          {tab === "list" && <UpstreamCatalog />}

          {tab === "updates" && <UpdatesPanel updates={updates} />}

          {tab === "mine" && (
            <>
              <p className="sub">
                {t("Встроенные веб-версии приложений из Rustyard и всё, что вы отметили кнопкой «Установить». Настоящая установка на компьютер выполняется командой")}{" "}
                <code>rustyard install &lt;id&gt;</code>.
              </p>
              {installedList.length ? (
                <div className="ry-grid">
                  {installedList.map((app) => (
                    <AppCard
                      key={app.id}
                      app={app}
                      onOpen={setDetail}
                      onOpenBuiltin={openApp}
                    />
                  ))}
                </div>
              ) : (
                <div className="empty">
                  {t("Пока пусто. Откройте каталог и установите что-нибудь из Rustyard.")}
                </div>
              )}
            </>
          )}
        </>
      )}
    </div>
  );
}
