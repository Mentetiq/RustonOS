import { useEffect, useRef, useState } from "react";
import {
  Activity,
  Cpu,
  ExternalLink,
  HardDrive,
  MemoryStick,
  RefreshCw,
  Wifi,
  X,
} from "lucide-react";
import { useOS } from "./App";
import { Icon, names, type Id } from "./icons";
import { fmtSize } from "./utils/browser";

type MemInfo = { used: number; total: number; limit: number } | null;

function Spark({ data, max }: { data: number[]; max: number }) {
  const w = 320;
  const h = 84;
  const pts = data.length
    ? data
        .map((v, i) => {
          const x = data.length === 1 ? w : (i / (data.length - 1)) * w;
          const y = h - 4 - Math.min(1, v / max) * (h - 10);
          return `${x.toFixed(1)},${y.toFixed(1)}`;
        })
        .join(" ")
    : `0,${h - 4} ${w},${h - 4}`;
  return (
    <svg
      className="ag-chart"
      viewBox={`0 0 ${w} ${h}`}
      preserveAspectRatio="none"
      role="img"
      aria-label="График FPS"
    >
      <polyline className="ag-grid" points={`0,${h * 0.5} ${w},${h * 0.5}`} />
      <polyline className="ag-line" points={pts} />
    </svg>
  );
}

function Bar({ value, max }: { value: number; max: number }) {
  const pct = max > 0 ? Math.min(100, (value / max) * 100) : 0;
  return (
    <div className="ag-bar">
      <i style={{ width: pct.toFixed(1) + "%" }} />
    </div>
  );
}

/** Argus — веб-версия диспетчера задач из Rustyard для RustonOS. */
export default function ArgusApp() {
  const { run, close, notify } = useOS();
  const [tab, setTab] = useState<"proc" | "perf">("proc");
  const [fps, setFps] = useState(0);
  const [hist, setHist] = useState<number[]>([]);
  const histRef = useRef<number[]>([]);
  const [heap, setHeap] = useState<MemInfo>(null);
  const [storage, setStorage] = useState<{ usage: number; quota: number } | null>(
    null,
  );
  const [now, setNow] = useState(Date.now());
  const started = useRef(Date.now());

  useEffect(() => {
    let raf = 0;
    let frames = 0;
    let last = performance.now();
    function loop(t: number) {
      frames++;
      if (t - last >= 500) {
        const v = Math.round((frames * 1000) / (t - last));
        frames = 0;
        last = t;
        setFps(v);
        histRef.current = [...histRef.current.slice(-39), v];
        setHist(histRef.current);
      }
      raf = requestAnimationFrame(loop);
    }
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, []);

  useEffect(() => {
    const read = () => {
      const m = (performance as unknown as { memory?: Record<string, number> })
        .memory;
      if (m)
        setHeap({
          used: m.usedJSHeapSize ?? 0,
          total: m.totalJSHeapSize ?? 0,
          limit: m.jsHeapSizeLimit ?? 0,
        });
    };
    read();
    const t = window.setInterval(read, 1500);
    return () => clearInterval(t);
  }, []);

  useEffect(() => {
    let alive = true;
    const read = () => {
      navigator.storage
        ?.estimate?.()
        .then((e) => {
          if (alive)
            setStorage({ usage: e.usage ?? 0, quota: e.quota ?? 0 });
        })
        .catch(() => {
          /* ignore */
        });
    };
    read();
    const t = window.setInterval(read, 5000);
    const c = window.setInterval(() => setNow(Date.now()), 1000);
    return () => {
      alive = false;
      clearInterval(t);
      clearInterval(c);
    };
  }, []);

  const cores = navigator.hardwareConcurrency || 0;
  const deviceMem = (navigator as unknown as { deviceMemory?: number })
    .deviceMemory;
  const uptime = Math.max(0, Math.floor((now - started.current) / 1000));
  const upStr =
    String(Math.floor(uptime / 60)).padStart(2, "0") +
    ":" +
    String(uptime % 60).padStart(2, "0");
  const maxFps = Math.max(60, ...hist);
  const peak = hist.length ? Math.max(...hist) : 0;
  const apps = run;

  function kill(id: Id) {
    if (id === "argus") return;
    if (confirm("Завершить «" + names[id] + "»? Несохранённые данные окна будут потеряны.")) {
      close(id);
      notify("Процесс завершён: " + names[id]);
    }
  }

  return (
    <div className="box argus">
      <div className="ag-head">
        <img src="./apps/argus-48.svg" alt="" width={44} height={44} />
        <div className="ag-head-title">
          <h2>Argus</h2>
          <small>Диспетчер задач · веб-версия Argus из Rustyard</small>
        </div>
        <a
          href="https://github.com/Ray-lea/Argus"
          target="_blank"
          rel="noreferrer"
          className="ry-link"
        >
          GitHub <ExternalLink size={13} />
        </a>
      </div>

      <div className="ag-tabs">
        <button
          className={tab === "proc" ? "selected" : ""}
          onClick={() => setTab("proc")}
        >
          <Activity size={15} /> Процессы <small>{apps.length}</small>
        </button>
        <button
          className={tab === "perf" ? "selected" : ""}
          onClick={() => setTab("perf")}
        >
          <Cpu size={15} /> Производительность
        </button>
      </div>

      {tab === "proc" ? (
        <>
          <div className="ag-table">
            <div className="ag-row ag-rowhead">
              <span>Приложение</span>
              <span>Тип</span>
              <span>Действие</span>
            </div>
            <div className="ag-row">
              <span className="ag-app">
                <span className="ag-mini">
                  <img src="./apps/argus-48.svg" alt="" />
                </span>
                <b>RustonOS Shell</b>
              </span>
              <span className="ag-type">системный процесс</span>
              <span className="ag-act">
                <small>
                  {heap ? fmtSize(heap.used) + " JS heap" : "оболочка"}
                </small>
              </span>
            </div>
            {apps.map((id) => (
              <div className="ag-row" key={id}>
                <span className="ag-app">
                  <span className="ag-mini">
                    <Icon id={id} />
                  </span>
                  <b>{names[id]}</b>
                </span>
                <span className="ag-type">
                  {id === "argus" ? "это окно" : "окно приложения"}
                </span>
                <span className="ag-act">
                  <button
                    disabled={id === "argus"}
                    title={id === "argus" ? "Нельзя завершить собственное окно" : "Завершить"}
                    onClick={() => kill(id)}
                  >
                    <X size={14} /> Завершить
                  </button>
                </span>
              </div>
            ))}
          </div>
          <p className="ry-hint">
            В веб-прототипе «процессы» — это открытые окна RustonOS и сама
            оболочка. Завершение окна закрывает приложение. Нативная версия Argus
            для Windows управляет процессами системы; её ставит Rustyard командой{" "}
            <code>rustyard install argus</code>.
          </p>
        </>
      ) : (
        <>
          <div className="ag-cards">
            <div className="ag-card ag-card-chart">
              <div className="ag-card-head">
                <span>
                  <Activity size={15} /> Частота кадров
                </span>
                <b>{fps} FPS</b>
              </div>
              <Spark data={hist} max={maxFps} />
              <small>
                Живой график requestAnimationFrame · пик {peak} FPS · окно
                работает {upStr}
              </small>
            </div>
            <div className="ag-card">
              <div className="ag-card-head">
                <span>
                  <MemoryStick size={15} /> Память JavaScript
                </span>
                <b>{heap ? fmtSize(heap.used) : "н/д"}</b>
              </div>
              {heap ? (
                <>
                  <Bar value={heap.used} max={heap.limit || heap.total} />
                  <small>
                    {fmtSize(heap.used)} из {fmtSize(heap.limit)} лимита heap
                  </small>
                </>
              ) : (
                <small>
                  Браузер не отдаёт performance.memory. В Chromium эта метрика
                  доступна, в других движках — нет.
                </small>
              )}
            </div>
            <div className="ag-card">
              <div className="ag-card-head">
                <span>
                  <HardDrive size={15} /> Хранилище браузера
                </span>
                <b>{storage ? fmtSize(storage.usage) : "н/д"}</b>
              </div>
              {storage ? (
                <>
                  <Bar value={storage.usage} max={storage.quota} />
                  <small>
                    {fmtSize(storage.usage)} из {fmtSize(storage.quota)} квоты ·
                    localStorage, кэш и данные сайтов
                  </small>
                </>
              ) : (
                <small>Storage API недоступен в этом браузере.</small>
              )}
            </div>
            <div className="ag-card">
              <div className="ag-card-head">
                <span>
                  <Cpu size={15} /> Среда
                </span>
                <b>{cores} ядер</b>
              </div>
              <div className="ag-facts">
                <span>
                  <Wifi size={13} /> Сеть:{" "}
                  {navigator.onLine ? "онлайн" : "офлайн"}
                </span>
                <span>Потоков CPU: {cores}</span>
                {deviceMem && <span>Память устройства: ~{deviceMem} ГБ</span>}
                <span>Окон приложений: {apps.length}</span>
                <span>
                  <RefreshCw size={13} /> Время работы окна: {upStr}
                </span>
              </div>
            </div>
          </div>
          <p className="ry-hint">
            Argus в RustonOS показывает реальные метрики браузерного окружения
            оболочки: FPS, JS heap, хранилище и железо. Нативный Argus из
            Rustyard — отдельная программа для Windows с процессами, службами,
            портами и историей нагрузки.
          </p>
        </>
      )}
    </div>
  );
}
