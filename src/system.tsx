import { useEffect, useState } from "react";

/** Local Rust daemon from the distro image (`rustonos-sysd`). */
export const SYSD_URL = "http://127.0.0.1:8082";

export type SystemInfo = {
  hostname: string;
  kernel: string;
  uptime: number;
  memTotalKb: number;
  memAvailableKb: number;
  load: number[];
  cpus: number;
  processes: number;
  cpuPercent: number | null;
};

type RawSystem = {
  hostname?: string;
  kernel?: string;
  uptime?: number;
  mem_total_kb?: number;
  mem_available_kb?: number;
  load?: number[];
  cpus?: number;
  processes?: number;
  cpu_percent?: number | null;
};

export type SystemSource = "checking" | "native" | "web";

export type PowerAction = "reboot" | "poweroff" | "logout" | "lock";

function webSnapshot(): SystemInfo {
  const perf = performance as unknown as {
    memory?: { usedJSHeapSize: number; jsHeapSizeLimit: number };
  };
  return {
    hostname: "web",
    kernel: navigator.userAgent.split(" ").slice(-2).join(" "),
    uptime: Math.round(performance.now() / 1000),
    memTotalKb: perf.memory ? Math.round(perf.memory.jsHeapSizeLimit / 1024) : 0,
    memAvailableKb: perf.memory
      ? Math.max(0, Math.round((perf.memory.jsHeapSizeLimit - perf.memory.usedJSHeapSize) / 1024))
      : 0,
    load: [],
    cpus: navigator.hardwareConcurrency || 1,
    processes: 0,
    cpuPercent: null,
  };
}

async function fetchJson(url: string, init: RequestInit = {}, timeoutMs = 900) {
  const ctl = new AbortController();
  const timer = window.setTimeout(() => ctl.abort(), timeoutMs);
  try {
    const res = await fetch(url, { ...init, signal: ctl.signal });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await res.json();
  } finally {
    window.clearTimeout(timer);
  }
}

/**
 * Poll the native Rust system daemon (127.0.0.1:8082) and fall back to
 * browser metrics when the shell runs outside the distro image.
 */
export function useSystemInfo(intervalMs = 2000): { info: SystemInfo; source: SystemSource } {
  const [state, setState] = useState<{ info: SystemInfo; source: SystemSource }>(() => ({
    info: webSnapshot(),
    source: "checking",
  }));

  useEffect(() => {
    let alive = true;
    let timer = 0;
    const poll = async () => {
      try {
        const raw = (await fetchJson(SYSD_URL + "/api/system", {}, 900)) as RawSystem;
        if (!alive) return;
        setState({
          source: "native",
          info: {
            hostname: raw.hostname || "rustonos",
            kernel: raw.kernel || "",
            uptime: Number(raw.uptime) || 0,
            memTotalKb: Number(raw.mem_total_kb) || 0,
            memAvailableKb: Number(raw.mem_available_kb) || 0,
            load: Array.isArray(raw.load) ? raw.load.slice(0, 3).map(Number) : [],
            cpus: Number(raw.cpus) || 1,
            processes: Number(raw.processes) || 0,
            cpuPercent:
              typeof raw.cpu_percent === "number" && Number.isFinite(raw.cpu_percent)
                ? raw.cpu_percent
                : null,
          },
        });
      } catch {
        if (alive) setState({ info: webSnapshot(), source: "web" });
      } finally {
        if (alive) timer = window.setTimeout(poll, intervalMs);
      }
    };
    void poll();
    return () => {
      alive = false;
      window.clearTimeout(timer);
    };
  }, [intervalMs]);

  return state;
}

/** Ask the native Rust daemon to reboot / power off / end the session. */
export async function powerAction(action: PowerAction): Promise<void> {
  if (action === "lock") return;
  await fetchJson(
    SYSD_URL + "/api/power",
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action }),
    },
    2500,
  );
}

export function formatUptime(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds));
  const d = Math.floor(s / 86400);
  const h = Math.floor((s % 86400) / 3600);
  const m = Math.floor((s % 3600) / 60);
  if (d > 0) return `${d}d ${h}h ${m}m`;
  if (h > 0) return `${h}h ${m}m`;
  return `${m}m ${s % 60}s`;
}

export function gbFromKb(kb: number): string {
  return (kb / 1048576).toFixed(1);
}
