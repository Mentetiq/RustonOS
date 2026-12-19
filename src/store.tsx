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

function relationLabel(r: string) {
  return r === "direct" ? "прямая замена" : "частичная замена";
}

function testLabel(outcome: string) {
  if (outcome === "starts") return "запускается";
  if (outcome === "fails") return "не запускается";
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
        ? "Команда скопирована: " + a.install
        : "Не удалось скопировать команду",
    );
  }
  return (
    <div className="ry-detail">
      <div className="ry-detail-top">
        <button onClick={onBack}>
          <ArrowLeft size={16} /> К каталогу
        </button>
        <div className="grow" />
        <span className={"ry-status " + (offline ? "off" : "")}>
          {offline ? "офлайн-данные" : "Rustyard API"}
        </span>
      </div>
      <div className="ry-detail-head">
        <RyLogo app={a} size={68} />
        <div className="ry-detail-title">
          <h3>
            {a.name}
            {builtin && <span className="ry-pill builtin">встроено в RusticOS</span>}
            {installed && <span className="ry-pill ok"><Check size={11} /> установлено</span>}
          </h3>
          <div className="ry-detail-sub">
            {a.latest_version && <span>{a.latest_version}</span>}
            {a.category && <span>{RY_CATEGORY_LABEL[a.category] ?? a.category}</span>}
            {a.license && <span>{a.license}</span>}
            {a.gui ? <span>GUI</span> : <span>CLI</span>}
            {a.new_project && <span>новый проект</span>}
          </div>
        </div>
      </div>
      <p className="ry-desc">{a.description}</p>
      <div className="ry-stats">
        <span>
          <Star size={14} fill="currentColor" /> {ryNumber(a.stars)} звёзд на GitHub
        </span>
        <span>{a.rust_percent}% Rust</span>
        <span>{a.platforms.map((p) => RY_OS_LABEL[p]).join(" · ")}</span>
        {a.released_at && (
          <span>
            релиз{" "}
            {new Date(a.released_at).toLocaleDateString("ru", {
              day: "numeric",
              month: "short",
              year: "numeric",
            })}
          </span>
        )}
      </div>
      <div className="ry-actions">
        {builtin ? (
          <button className="vault-primary" onClick={() => open(a.id as Id)}>
            Открыть в RusticOS
          </button>
        ) : installed ? (
          <button onClick={() => onRemove(a.id)}>
            <Trash2 size={16} /> Удалить из «Моих приложений»
          </button>
        ) : (
          <button className="vault-primary" onClick={() => onInstall(a)}>
            <Package size={16} /> Установить
          </button>
        )}
        <button onClick={() => open("browser", a.page)}>
          <ArrowUpRight size={16} /> Страница на rustyard.store
        </button>
        <a href={a.repository} target="_blank" rel="noreferrer">
          <GitBranch size={16} /> GitHub
        </a>
        {a.homepage && (
          <a href={a.homepage} target="_blank" rel="noreferrer">
            <ExternalLink size={16} /> Сайт
          </a>
        )}
      </div>
      {err && <div className="ry-note warn">Не удалось загрузить описание: {err}</div>}
      {offline && !err && (
        <div className="ry-note">
          API Rustyard сейчас недоступен — показаны сохранённые данные.
          <button onClick={() => setReload(reload + 1)}>
            <RefreshCw size={13} /> Повторить
          </button>
        </div>
      )}

      {a.replaces.length > 0 && (
        <section className="ry-section">
          <h4>Что заменяет</h4>
          {a.replaces.map((r) => (
            <div className="ry-replace" key={r.name + r.relation}>
              <div className="ry-replace-head">
                <b>{r.name}</b>
                <span className={"ry-pill " + r.relation}>{relationLabel(r.relation)}</span>
              </div>
              {r.notes && <p>{r.notes}</p>}
            </div>
          ))}
        </section>
      )}

      <section className="ry-section">
        <h4>Установка через Rustyard</h4>
        <div className="ry-cmd">
          <code>$ {a.install}</code>
          <button title="Скопировать команду" onClick={copyCmd}>
            <Copy size={15} />
          </button>
        </div>
        <p className="ry-hint">
          {builtin
            ? "В веб-прототипе уже работает встроенная веб-версия этого приложения. Нативную сборку на компьютере ставит Rustyard этой командой."
            : "В веб-прототипе «Установить» только добавляет приложение в «Мои приложения». Настоящую установку на компьютере выполняет Rustyard этой командой (CLI или приложение Rustyard)."}
        </p>
      </section>

      {(loading || files.length > 0 || ownTest.length > 0) && (
        <section className="ry-section">
          <h4>Файлы релиза {a.latest_version ? a.latest_version : ""}</h4>
          {loading && <div className="ry-hint">Загрузка списка файлов…</div>}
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
                      title={"Скопировать SHA-256: " + f.sha256}
                      onClick={async () =>
                        notify(
                          (await copyText(f.sha256!))
                            ? "SHA-256 скопирован"
                            : "Не удалось скопировать",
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
                    title={"Скачать " + f.name}
                  >
                    <Download size={15} />
                  </a>
                </div>
              </div>
            );
          })}
          {ownTest.length > 0 && (
            <div className="ry-tests">
              {ownTest.map((t) => (
                <span
                  key={t.platform}
                  className={"ry-pill " + (t.outcome === "starts" ? "ok" : "bad")}
                  title={t.detail ?? undefined}
                >
                  {t.platform}: {testLabel(t.outcome)}
                </span>
              ))}
            </div>
          )}
        </section>
      )}
      {!loading && files.length === 0 && !err && (
        <div className="ry-hint">
          Список файлов недоступен офлайн. Откройте страницу приложения на
          rustyard.store, чтобы увидеть релизы.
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
            {app.category ? RY_CATEGORY_LABEL[app.category] ?? app.category : app.kind}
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
          {builtin && <span className="ry-pill builtin">встроено</span>}
          {app.alternative_to && (
            <span className="ry-pill">
              вместо {app.alternative_to.name} ·{" "}
              {app.alternative_to.relation === "direct" ? "прямая" : "частичная"}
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
              Открыть
            </button>
          )}
        </div>
      )}
    </div>
  );
}

export default function StoreApp() {
  const { open, notify } = useOS();
  const [tab, setTab] = useState<"catalog" | "mine">("catalog");
  const [q, setQ] = useState("");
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
      app.name +
        " — в «Моих приложениях». Настоящая установка в RustOS: " +
        app.install,
    );
  }
  function remove(id: string) {
    const name = installed[id]?.name ?? id;
    setInstalled((v) => {
      const next = { ...v };
      delete next[id];
      return next;
    });
    notify(name + " удалён из «Моих приложений»");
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
            Rustic Store <span>× Rustyard</span>
          </h2>
          <small>Открытый каталог Rust-приложений · rustyard.store</small>
        </div>
        <span className={"ry-status " + (offline ? "off" : "")}>
          {offline ? "офлайн-каталог" : "API Rustyard"}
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
              Каталог
            </button>
            <button
              className={tab === "mine" ? "selected" : ""}
              onClick={() => setTab("mine")}
            >
              Мои приложения ({installedList.length})
            </button>
            <div className="grow" />
            <a className="ry-link" href={RY_SITE} target="_blank" rel="noreferrer">
              rustyard.store <ArrowUpRight size={14} />
            </a>
          </div>

          {tab === "catalog" && (
            <>
              <div className="ry-searchrow">
                <label className="ry-search">
                  <Search size={17} />
                  <input
                    placeholder="Что заменить? vscode, idm, task manager…"
                    value={q}
                    onChange={(e) => setQ(e.target.value)}
                  />
                </label>
                <select
                  className="ry-select"
                  value={os}
                  onChange={(e) => setOs(e.target.value as OsFilter)}
                  title="Система"
                >
                  <option value="windows">Windows</option>
                  <option value="macos">macOS</option>
                  <option value="linux">Linux</option>
                  <option value="all">Все системы</option>
                </select>
              </div>
              <div className="ry-cats">
                <button
                  className={cat === "" ? "selected" : ""}
                  onClick={() => setCat("")}
                >
                  Все
                </button>
                {cats.map((c) => (
                  <button
                    key={c.id}
                    className={cat === c.id ? "selected" : ""}
                    onClick={() => setCat(cat === c.id ? "" : c.id)}
                  >
                    {RY_CATEGORY_LABEL[c.id] ?? c.id}
                    <small>{c.apps}</small>
                  </button>
                ))}
              </div>

              {!dq && !cat && (
                <>
                  <div className="ry-hero">
                    <div className="ry-hero-copy">
                      <span className="ry-hero-kicker">Rustyard · встроено в RusticOS</span>
                      <h3>Магазин приложений на Rust</h3>
                      <p>
                        Открытый магазин и пакетный менеджер Rust-программ для
                        Windows, macOS и Linux. Rustic Store читает его каталог
                        напрямую через открытый API.
                      </p>
                      <div className="ry-hero-actions">
                        <a href={RY_SITE} target="_blank" rel="noreferrer">
                          <ArrowUpRight size={15} /> Открыть rustyard.store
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
                    <h3>Встроено в RusticOS</h3>
                    <span className="ry-count">
                      веб-версии приложений из Rustyard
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
                                ? RY_CATEGORY_LABEL[app.category] ?? app.category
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
                            Открыть
                          </button>
                          <button onClick={() => setDetail(app)}>
                            Подробнее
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
                    ? `Поиск: «${dq}»`
                    : cat
                      ? RY_CATEGORY_LABEL[cat] ?? cat
                      : "Популярное в Rustyard"}
                </h3>
                <span className="ry-count">
                  {loading ? "загрузка…" : `${items.length} приложений`}
                </span>
                <button
                  className="ry-refresh"
                  title="Обновить"
                  onClick={() => setReload(reload + 1)}
                >
                  <RefreshCw size={15} />
                </button>
              </div>
              {offline && (
                <div className="ry-note">
                  API Rustyard недоступен — показан офлайн-снимок каталога.
                  <button onClick={() => setReload(reload + 1)}>
                    <RefreshCw size={13} /> Повторить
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
                  Ничего не найдено. Попробуйте «vscode», «download manager» или
                  «task manager».
                </div>
              )}
            </>
          )}

          {tab === "mine" && (
            <>
              <p className="sub">
                Встроенные веб-версии приложений из Rustyard и всё, что вы отметили
                кнопкой «Установить». Настоящая установка на компьютер выполняется
                командой <code>rustyard install &lt;id&gt;</code>.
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
                  Пока пусто. Откройте каталог и установите что-нибудь из Rustyard.
                </div>
              )}
            </>
          )}
        </>
      )}
    </div>
  );
}
