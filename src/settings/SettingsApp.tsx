import { useEffect, useRef } from "react";
import { useOS } from "../App";
import { matchLocale, useI18n } from "../i18n";
import { setClockTimezone } from "../clock/runtime";
import { normalizeShellUi, normalizeTaskbar } from "../settings";
import { CATALOG, matchPreset } from "../appCatalog";

/** Тот же ключ, что читает Rust Clock (crates/clock-app/src/runtime.rs). */
const CLOCK_SETTINGS_KEY = "rustonos.clock.settings.v1";

function frameTargetOrigin(): string {
  return window.location.origin && window.location.origin !== "null"
    ? window.location.origin
    : "*";
}

function readClockZone(): string | null {
  try {
    const raw = localStorage.getItem(CLOCK_SETTINGS_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { schema?: number; zone?: unknown };
    if (parsed.schema !== 1) return null;
    return typeof parsed.zone === "string" && parsed.zone ? parsed.zone : null;
  } catch {
    return null;
  }
}

function writeClockZone(zone: string | null): void {
  try {
    localStorage.setItem(
      CLOCK_SETTINGS_KEY,
      JSON.stringify({ schema: 1, zone: zone || null }),
    );
  } catch {
    /* хранилище недоступно — Clock останется на системном поясе */
  }
}

type SettingsChange = {
  language?: unknown;
  theme?: unknown;
  accent?: unknown;
  liveWallpaper?: unknown;
  iconSize?: unknown;
  volume?: unknown;
  brightness?: unknown;
  taskbar?: unknown;
  ui?: unknown;
  clockZone?: unknown;
};

/**
 * RustonOS Settings — новая панель настроек Ruston-Settings, встроенная как
 * iframe (`public/settings/`). Через postMessage она связана с оболочкой:
 * тема, акцент, живые обои, размер значков, громкость, яркость, язык,
 * а страна/город сразу обновляют часовой пояс Rust Clock.
 *
 * Над iframe — нативная полоса RustonOS: язык системы, текущий набор
 * приложений и переходы в мастер Welcome. Изменения в Welcome сразу
 * прилетают сюда (и в iframe) через общие `rustic-options`, а отсюда можно
 * заново открыть Welcome на шаге приложений или с самого начала.
 */
export default function SettingsApp() {
  const { opt, change, setup } = useOS();
  const { locale } = useI18n();
  const frameRef = useRef<HTMLIFrameElement>(null);
  const stateRef = useRef({ opt, change, setup, locale });
  stateRef.current = { opt, change, setup, locale };
  const lastSentRef = useRef("");
  // Right after `init`, the WASM app emits its own boot state (its default
  // language is Russian) before it has applied the shell payload. Treat that
  // first echo as a handshake, push the authoritative shell state again, and
  // only then start applying real user changes from the iframe.
  const handshakeRef = useRef(false);
  const syncTimerRef = useRef(0);

  // The WASM app finishes its own mount right after `ready`; a sync sent too
  // early is ignored, so the authoritative shell state is pushed a tick later.
  const scheduleSync = (delay = 120) => {
    window.clearTimeout(syncTimerRef.current);
    syncTimerRef.current = window.setTimeout(() => {
      const frame = frameRef.current;
      if (!frame) return;
      const payload = buildPayload();
      lastSentRef.current = JSON.stringify(payload);
      frame.contentWindow?.postMessage(
        { type: "ruston-settings:sync", payload },
        frameTargetOrigin(),
      );
    }, delay);
  };

  const buildPayload = () => {
    const { opt: o, locale: loc } = stateRef.current;
    return {
      // Ruston Settings (WASM) stores short language codes (en, ru, pt-BR…),
      // the same codes as the shell. Incoming tags are normalized with
      // matchLocale, so a BCP-47 variant (en-US) would work too.
      language: loc,
      theme: o.light ? "light" : "dark",
      accent: o.hue,
      liveWallpaper: o.motion,
      iconSize: o.size,
      volume: o.volume,
      brightness: o.brightness,
      taskbar: o.taskbar,
      installedCount: o.installed.length,
      catalogTotal: CATALOG.length,
      installedPreset: matchPreset(o.installed),
      clockZone: readClockZone(),
    };
  };

  useEffect(() => {
    const onMessage = (event: MessageEvent) => {
      const frame = frameRef.current;
      if (!frame || event.source !== frame.contentWindow) return;
      // iframe обязан быть того же origin (встроенная сборка из public/settings).
      if (
        window.location.origin !== "null" &&
        event.origin !== window.location.origin
      ) {
        return;
      }
      const data = event.data as
        | { type?: string; payload?: SettingsChange; mode?: unknown }
        | null
        | undefined;
      if (!data) return;

      if (data.type === "ruston-settings:ready") {
        const payload = buildPayload();
        handshakeRef.current = true;
        lastSentRef.current = JSON.stringify(payload);
        frame.contentWindow?.postMessage(
          { type: "ruston-settings:init", payload },
          frameTargetOrigin(),
        );
        // Some builds only apply the later `sync`; queue it after mount so the
        // iframe always reflects the shell, not its built-in default (ru).
        scheduleSync(180);
        return;
      }

      if (data.type === "ruston-settings:setup") {
        const mode = data.mode === "apps" ? "apps" : "full";
        stateRef.current.setup(mode);
        return;
      }

      if (data.type === "ruston-settings:reset") {
        // Полная переустановка: чистим все локальные данные RustonOS,
        // настройки/документы/историю/кэши и перезагружаем оболочку —
        // стартует Welcome с выбором приложений с нуля.
        try {
          localStorage.clear();
          sessionStorage.clear();
        } catch {
          /* хранилище недоступно */
        }
        const wipeCaches = async () => {
          try {
            if (typeof caches !== "undefined") {
              const keys = await caches.keys();
              await Promise.all(keys.map((key) => caches.delete(key)));
            }
          } catch {
            /* кэш недоступен */
          }
          try {
            const idb = indexedDB as IDBFactory & {
              databases?: () => Promise<{ name?: string }[]>;
            };
            if (typeof idb.databases === "function") {
              const dbs = await idb.databases();
              for (const db of dbs) {
                if (db.name) indexedDB.deleteDatabase(db.name);
              }
            }
          } catch {
            /* IndexedDB недоступен */
          }
        };
        void wipeCaches().finally(() => window.location.reload());
        return;
      }

      if (data.type !== "ruston-settings:change" || !data.payload) return;
      if (handshakeRef.current) {
        // Stale boot echo emitted by the WASM app while processing `init`.
        handshakeRef.current = false;
        scheduleSync(60);
        return;
      }
      const p = data.payload;
      const { change: apply } = stateRef.current;
      const patch: Parameters<typeof apply>[0] = {};
      if (p.theme === "light" || p.theme === "dark") {
        patch.light = p.theme === "light";
      }
      if (typeof p.accent === "number" && Number.isFinite(p.accent)) {
        patch.hue = Math.max(0, Math.min(2, Math.round(p.accent)));
      }
      if (typeof p.liveWallpaper === "boolean") {
        patch.motion = p.liveWallpaper;
      }
      if (typeof p.iconSize === "number" && Number.isFinite(p.iconSize)) {
        patch.size = Math.max(36, Math.min(60, Math.round(p.iconSize)));
      }
      if (typeof p.volume === "number" && Number.isFinite(p.volume)) {
        patch.volume = Math.max(0, Math.min(100, Math.round(p.volume)));
      }
      if (typeof p.brightness === "number" && Number.isFinite(p.brightness)) {
        patch.brightness = Math.max(35, Math.min(100, Math.round(p.brightness)));
      }
      if (typeof p.language === "string" && p.language) {
        const next = matchLocale(p.language);
        if (next) patch.locale = next;
      }
      if ("taskbar" in p) {
        patch.taskbar = normalizeTaskbar(p.taskbar);
      }
      if ("ui" in p) {
        patch.ui = normalizeShellUi(p.ui);
      }
      if (Object.keys(patch).length > 0) apply(patch);

      if ("clockZone" in p) {
        const zone =
          typeof p.clockZone === "string" && p.clockZone ? p.clockZone : null;
        // Settings пишет ключ в общий localStorage сам (это нужно и для
        // отдельного exe), поэтому не сравниваем с readClockZone(), а всегда
        // применяем пояс к работающему движку Clock.
        writeClockZone(zone);
        setClockTimezone(zone);
      }
      // Если оболочка что-то ограничила (например, яркость), вернём ей
      // актуальные значения — эффект ниже сравнит payload и отправит sync.
    };
    window.addEventListener("message", onMessage);
    return () => {
      window.removeEventListener("message", onMessage);
      window.clearTimeout(syncTimerRef.current);
    };
  }, []);

  // Внешние изменения (панель быстрых настроек, онбординг) улетают в iframe.
  const payloadKey = JSON.stringify({
    language: locale,
    theme: opt.light ? "light" : "dark",
    accent: opt.hue,
    liveWallpaper: opt.motion,
    iconSize: opt.size,
    volume: opt.volume,
    brightness: opt.brightness,
    taskbar: opt.taskbar,
    installedCount: opt.installed.length,
    catalogTotal: CATALOG.length,
    installedPreset: matchPreset(opt.installed),
    clockZone: readClockZone(),
  });
  useEffect(() => {
    if (payloadKey === lastSentRef.current) return;
    const frame = frameRef.current;
    if (!frame || !lastSentRef.current) return; // ещё не было ready
    lastSentRef.current = payloadKey;
    frame.contentWindow?.postMessage(
      { type: "ruston-settings:sync", payload: JSON.parse(payloadKey) },
      frameTargetOrigin(),
    );
  }, [payloadKey]);

  return (
    <div className="settings-embed">
      <iframe
        ref={frameRef}
        src="./settings/index.html?embed=1"
        title="Ruston Settings"
      />
    </div>
  );
}
