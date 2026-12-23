import { useCallback, useEffect, useState } from "react";
import {
  ArrowUpCircle,
  CheckCircle2,
  Download,
  RefreshCw,
} from "lucide-react";
import { useI18n } from "./i18n";

/** Local installer/update service from the distro image (`rustonos-appd`). */
export const APPD_URL = "http://127.0.0.1:8081";
const CHECK_INTERVAL = 6 * 60 * 60 * 1000;

export type AptPackage = { name: string; version: string; current?: string };

export type UpdatesInfo = {
  /** apt lists are present, so a package check can run */
  ready: boolean;
  packages: AptPackage[];
  error: string | null;
  checkedAt: number | null;
  catalogVersion?: number;
  catalogDate?: string;
  catalogApps?: number;
  /** installed apps whose updates are handled by Rustyard itself */
  managed: string[];
};

type RawUpdates = {
  apt?: {
    ready?: boolean;
    packages?: AptPackage[];
    error?: string | null;
    checked_at?: number | null;
  };
  catalog?: { version?: number; date?: string; apps?: number };
  managed?: string[];
};

const EMPTY: UpdatesInfo = {
  ready: false,
  packages: [],
  error: null,
  checkedAt: null,
  managed: [],
};

export type UpdatesSource = "checking" | "native" | "offline";

async function fetchUpdates(timeoutMs = 1500): Promise<UpdatesInfo> {
  const ctl = new AbortController();
  const timer = window.setTimeout(() => ctl.abort(), timeoutMs);
  try {
    const res = await fetch(APPD_URL + "/api/updates", { signal: ctl.signal });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const raw = (await res.json()) as RawUpdates;
    const packages = Array.isArray(raw.apt?.packages)
      ? raw.apt!.packages.filter(
          (p): p is AptPackage =>
            !!p && typeof p.name === "string" && typeof p.version === "string",
        )
      : [];
    return {
      ready: raw.apt?.ready === true,
      packages,
      error: raw.apt?.error ?? null,
      checkedAt: typeof raw.apt?.checked_at === "number" ? raw.apt.checked_at : null,
      catalogVersion: raw.catalog?.version,
      catalogDate: raw.catalog?.date,
      catalogApps: raw.catalog?.apps,
      managed: Array.isArray(raw.managed)
        ? raw.managed.filter((m): m is string => typeof m === "string")
        : [],
    };
  } finally {
    window.clearTimeout(timer);
  }
}

/** Poll the native update API; fails soft when the shell runs outside the image. */
export function useUpdates(intervalMs = CHECK_INTERVAL) {
  const [info, setInfo] = useState<UpdatesInfo>(EMPTY);
  const [source, setSource] = useState<UpdatesSource>("checking");

  const refresh = useCallback(async () => {
    try {
      const next = await fetchUpdates();
      setInfo(next);
      setSource("native");
      return next;
    } catch {
      setSource("offline");
      return null;
    }
  }, []);

  useEffect(() => {
    let alive = true;
    const run = () => {
      if (alive) void refresh();
    };
    run();
    const id = window.setInterval(run, intervalMs);
    return () => {
      alive = false;
      window.clearInterval(id);
    };
  }, [refresh, intervalMs]);

  return { info, source, refresh };
}

type Job = { id: string; state: string; log: string };

async function startJob(action: "refresh" | "upgrade"): Promise<Job> {
  const res = await fetch(
    APPD_URL + (action === "refresh" ? "/api/updates/refresh" : "/api/upgrade"),
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: "{}",
    },
  );
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const data = (await res.json()) as { job: string; state?: string };
  return { id: data.job, state: data.state ?? "queued", log: "" };
}

type UpdatesPanelProps = { updates: ReturnType<typeof useUpdates> };

/** Rustyard tab: apt package updates, with a log of the running job. */
export function UpdatesPanel({ updates }: UpdatesPanelProps) {
  const { t } = useI18n();
  const { info, source, refresh } = updates;
  const [job, setJob] = useState<Job | null>(null);
  const [busy, setBusy] = useState<"refresh" | "upgrade" | null>(null);
  const [error, setError] = useState("");
  const jobId = job?.id;

  useEffect(() => {
    if (!jobId) return;
    let alive = true;
    const id = window.setInterval(async () => {
      try {
        const res = await fetch(`${APPD_URL}/api/jobs/${jobId}`);
        const data = (await res.json()) as { state?: string; log?: string };
        if (!alive) return;
        setJob({ id: jobId, state: data.state ?? "running", log: data.log ?? "" });
        if (data.state === "done" || data.state === "failed") {
          window.clearInterval(id);
          setBusy(null);
          void refresh();
        }
      } catch {
        if (alive) {
          window.clearInterval(id);
          setBusy(null);
        }
      }
    }, 900);
    return () => {
      alive = false;
      window.clearInterval(id);
    };
  }, [jobId, refresh]);

  async function run(action: "refresh" | "upgrade") {
    setError("");
    setBusy(action);
    try {
      setJob(await startJob(action));
    } catch {
      setBusy(null);
      setError(t("Сервис обновлений недоступен"));
    }
  }

  const count = info.packages.length;
  return (
    <div className="upd">
      <div className="updHead">
        <div className="updTitle">
          <span className="updMark">
            <ArrowUpCircle size={21} />
          </span>
          <div>
            <h3>{t("Обновления системы")}</h3>
            <small>
              {source === "native"
                ? t("Пакетов к обновлению: {n}", { n: count })
                : source === "checking"
                  ? t("Проверяю обновления…")
                  : t("Сервис обновлений недоступен")}
            </small>
          </div>
        </div>
        <div className="updActions">
          <button
            type="button"
            onClick={() => run("refresh")}
            disabled={busy !== null || source === "offline"}
          >
            <RefreshCw size={15} className={busy === "refresh" ? "spin" : ""} />
            {t("Проверить обновления")}
          </button>
          <button
            type="button"
            className="primary"
            onClick={() => run("upgrade")}
            disabled={busy !== null || count === 0}
          >
            <Download size={15} />
            {t("Обновить всё")}
          </button>
        </div>
      </div>

      {source === "native" && !info.ready && (
        <div className="ry-note">{t("Сначала проверьте обновления")}</div>
      )}

      {source === "native" && info.ready && count === 0 && (
        <div className="updEmpty">
          <CheckCircle2 size={19} />
          {t("Система обновлена")}
        </div>
      )}

      {count > 0 && (
        <div className="updList">
          {info.packages.map((p) => (
            <div className="updRow" key={p.name}>
              <b>{p.name}</b>
              <span className="muted">
                {p.current ? `${p.current} → ` : ""}
                {p.version}
              </span>
            </div>
          ))}
        </div>
      )}

      {info.managed.length > 0 && (
        <div className="updManaged">
          <b>
            {t("Управляется Rustyard")}: {info.managed.length}
          </b>
          <span className="muted">
            {t("Обновления приложений Rustyard ставятся через сам Rustyard.")}
          </span>
        </div>
      )}

      {job && (
        <details className="uc-job" open={job.state !== "done"}>
          <summary>
            {job.state === "done"
              ? t("Готово")
              : job.state === "failed"
                ? t("Есть ошибки")
                : t("Выполняется…")}
          </summary>
          <pre>{job.log}</pre>
        </details>
      )}

      {error && <div className="ry-note">{error}</div>}
    </div>
  );
}
