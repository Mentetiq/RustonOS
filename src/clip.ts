export type ClipItem = { id: string; text: string; at: number };
export const CLIP_EVENT = "rustic-clipboard";
const KEY = "rustic-clipboard";
const LIMIT = 80;

export function uid() {
  return typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : Date.now().toString(36) + Math.random().toString(36).slice(2);
}

export function readClips(): ClipItem[] {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) || "[]");
    return Array.isArray(v)
      ? (v.filter((x) => x && typeof x.text === "string") as ClipItem[])
      : [];
  } catch {
    return [];
  }
}

export function writeClips(items: ClipItem[]) {
  localStorage.setItem(KEY, JSON.stringify(items));
  window.dispatchEvent(new Event(CLIP_EVENT));
}

export function clearClips() {
  localStorage.removeItem(KEY);
  window.dispatchEvent(new Event(CLIP_EVENT));
}

/** Запоминает текст в истории буфера обмена (дубликаты поднимаются наверх). */
export function rememberClip(text: string) {
  const t = text.trim();
  if (!t) return;
  const items = readClips();
  if (items[0]?.text === t) return;
  const item: ClipItem = { id: uid(), text: t.slice(0, 50000), at: Date.now() };
  writeClips([item, ...items.filter((x) => x.text !== t)].slice(0, LIMIT));
}
