import type { Id } from "./icons";

/**
 * Cross-app links: one place that decides which app opens a file and how the
 * Store search is pre-filled. Every target is a real catalog id.
 */
const BY_EXT: Record<string, Id> = {
  // images -> Gallery
  png: "gallery", jpg: "gallery", jpeg: "gallery", webp: "gallery", gif: "gallery",
  bmp: "gallery", avif: "gallery", ico: "gallery", svg: "gallery",
  // audio -> Music
  mp3: "music", wav: "music", flac: "music", ogg: "music", m4a: "music", aac: "music", opus: "music",
  // video -> Media
  mp4: "media", webm: "media", mkv: "media", mov: "media", avi: "media", m4v: "media",
  // archives -> Archive
  zip: "archive", rar: "archive", "7z": "archive", tar: "archive", gz: "archive", tgz: "archive",
  bz2: "archive", xz: "archive",
  // documents and code -> RSCode (our recommended editor)
  txt: "rscode", md: "rscode", rs: "rscode", ts: "rscode", tsx: "rscode", js: "rscode",
  json: "rscode", toml: "rscode", yml: "rscode", yaml: "rscode", css: "rscode", html: "rscode",
  sh: "rscode", py: "rscode", c: "rscode", h: "rscode", sql: "rscode", log: "rscode",
  // pdf -> Typst
  pdf: "typst",
};

/** App that should open a file, or null when the type has no home yet. */
export function appForFile(name: string): Id | null {
  const ext = name.split(".").pop()?.toLowerCase() ?? "";
  return BY_EXT[ext] ?? null;
}

/** Ask Rustyard to open with a search already filled in. */
export function requestStoreSearch(query: string): void {
  try {
    localStorage.setItem("rustyard-query", query);
  } catch {
    /* private mode - the Store just opens without a query */
  }
}
