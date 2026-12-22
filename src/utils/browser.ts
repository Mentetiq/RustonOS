import { activeIntlLocale, activeLanguage, formatBytes, translate } from "../i18n";

export function fmtSize(b: number) {
  return formatBytes(b);
}

export function downloadBlob(name: string, blob: Blob) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
}

export function downloadBytes(
  name: string,
  bytes: Uint8Array,
  type = "application/octet-stream",
) {
  downloadBlob(name, new Blob([new Uint8Array(bytes).buffer], { type }));
}

export async function copyText(text: string, opts?: { private?: boolean }) {
  try {
    if (!navigator.clipboard?.writeText) throw new Error("no clipboard api");
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    try {
      const ta = document.createElement("textarea");
      ta.value = text;
      if (opts?.private) ta.dataset.private = "true";
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      const ok = document.execCommand("copy");
      ta.remove();
      return ok;
    } catch {
      return false;
    }
  }
}

/** Human duration built from localized unit labels (keys are Russian source units). */
export function fmtDuration(sec: number) {
  if (!isFinite(sec) || sec <= 0) return "";
  const locale = activeIntlLocale();
  const n = new Intl.NumberFormat(locale, { maximumFractionDigits: 0 });
  const s = translate(activeLanguage(), "с");
  const m = translate(activeLanguage(), "мин");
  const h = translate(activeLanguage(), "ч");
  if (sec < 60) return `${n.format(Math.round(sec))} ${s}`;
  if (sec < 3600)
    return `${n.format(Math.floor(sec / 60))} ${m} ${n.format(Math.round(sec % 60))} ${s}`;
  return `${n.format(Math.floor(sec / 3600))} ${h} ${n.format(Math.floor((sec % 3600) / 60))} ${m}`;
}

export function uid() {
  return typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : Date.now().toString(36) + Math.random().toString(36).slice(2);
}
