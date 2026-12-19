export function fmtSize(b: number) {
  return b < 1024
    ? b + " Б"
    : b < 1048576
      ? (b / 1024).toFixed(1) + " КБ"
      : (b / 1048576).toFixed(2) + " МБ";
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

export async function copyText(text: string) {
  try {
    if (!navigator.clipboard?.writeText) throw new Error("no clipboard api");
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    try {
      const ta = document.createElement("textarea");
      ta.value = text;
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

export function fmtDuration(sec: number) {
  if (!isFinite(sec) || sec <= 0) return "";
  if (sec < 60) return Math.round(sec) + " с";
  if (sec < 3600) return Math.floor(sec / 60) + " мин " + Math.round(sec % 60) + " с";
  return Math.floor(sec / 3600) + " ч " + Math.floor((sec % 3600) / 60) + " мин";
}

export function uid() {
  return typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : Date.now().toString(36) + Math.random().toString(36).slice(2);
}
