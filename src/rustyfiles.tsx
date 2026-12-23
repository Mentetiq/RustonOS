import { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowUp,
  ChevronRight,
  Download,
  File,
  FileArchive,
  FileAudio,
  FileCode,
  FileImage,
  FileText,
  FileVideo,
  Folder,
  FolderOpen,
  FolderPlus,
  HardDrive,
  Home,
  Info,
  RefreshCw,
  Search,
  Trash2,
  ExternalLink,
} from "lucide-react";
import { useOS } from "./App";
import { downloadBlob, fmtSize } from "./utils/browser";
import { useI18n } from "./i18n";
import { appForFile } from "./links";

type FsEntry = {
  name: string;
  kind: "file" | "directory";
  handle: FileSystemHandle;
  size: number;
  mtime: number;
  fileType: string;
};
type Preview =
  | { kind: "none" }
  | { kind: "text"; text: string }
  | { kind: "image"; url: string }
  | { kind: "meta"; note: string };

const TEXT_EXT =
  /\.(txt|md|markdown|rs|toml|json|jsonc|ya?ml|ts|tsx|js|jsx|mjs|cjs|css|scss|html?|xml|csv|tsv|log|ini|cfg|conf|sh|bash|zsh|bat|cmd|ps1|py|c|h|cpp|hpp|cs|go|java|kt|rb|php|sql|lock|gitignore|env)$/i;
const IMG_EXT = /\.(png|jpe?g|gif|webp|bmp|avif|ico|svg)$/i;
const ARCHIVE_EXT = /\.(zip|rar|7z|tar|gz|tgz|bz2|xz)$/i;
const AUDIO_EXT = /\.(mp3|wav|flac|ogg|m4a|aac|opus)$/i;
const VIDEO_EXT = /\.(mp4|mkv|webm|mov|avi|m4v)$/i;

type Picker = (opts?: {
  mode?: "read" | "readwrite";
}) => Promise<FileSystemDirectoryHandle>;

function getPicker(): Picker | undefined {
  const w = window as unknown as { showDirectoryPicker?: Picker };
  return typeof w.showDirectoryPicker === "function"
    ? w.showDirectoryPicker.bind(window)
    : undefined;
}

function iconFor(name: string, kind: "file" | "directory") {
  if (kind === "directory") return <Folder size={17} />;
  if (IMG_EXT.test(name)) return <FileImage size={17} />;
  if (/\.(md|txt)$/i.test(name)) return <FileText size={17} />;
  if (TEXT_EXT.test(name)) return <FileCode size={17} />;
  if (ARCHIVE_EXT.test(name)) return <FileArchive size={17} />;
  if (AUDIO_EXT.test(name)) return <FileAudio size={17} />;
  if (VIDEO_EXT.test(name)) return <FileVideo size={17} />;
  return <File size={17} />;
}

/** rustyfiles — веб-версия файлового менеджера из Rustyard: реальные папки + документы RustonOS. */
export default function RustyFilesApp() {
  const { docs, open, notify, update } = useOS();
  const { t, formatDate } = useI18n();
  const supportsFs = typeof getPicker() !== "undefined";
  const [crumbs, setCrumbs] = useState<
    { name: string; handle: FileSystemDirectoryHandle }[]
  >([]);
  const [entries, setEntries] = useState<FsEntry[]>([]);
  const [loading, setLoading] = useState(false);
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState<"name" | "size" | "mtime">("name");
  const [sel, setSel] = useState<FsEntry | null>(null);
  const [preview, setPreview] = useState<Preview>({ kind: "none" });
  const [docSel, setDocSel] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const reqId = useRef(0);
  const previewReq = useRef(0);
  const imgUrl = useRef("");

  function revokeImg() {
    if (imgUrl.current) {
      URL.revokeObjectURL(imgUrl.current);
      imgUrl.current = "";
    }
  }
  useEffect(
    () => () => {
      previewReq.current++;
      revokeImg();
    },
    [],
  );

  const real = crumbs.length > 0;
  const current = crumbs[crumbs.length - 1]?.handle;

  async function load(dir: FileSystemDirectoryHandle) {
    const my = ++reqId.current;
    setLoading(true);
    const list: FsEntry[] = [];
    try {
      const iterator = (
        dir as unknown as {
          values(): AsyncIterableIterator<FileSystemHandle>;
        }
      ).values();
      for await (const h of iterator) {
        if (h.kind === "directory") {
          list.push({
            name: h.name,
            kind: "directory",
            handle: h,
            size: 0,
            mtime: 0,
            fileType: "",
          });
        } else {
          try {
            const f = await (h as FileSystemFileHandle).getFile();
            list.push({
              name: h.name,
              kind: "file",
              handle: h,
              size: f.size,
              mtime: f.lastModified,
              fileType: f.type,
            });
          } catch {
            list.push({
              name: h.name,
              kind: "file",
              handle: h,
              size: 0,
              mtime: 0,
              fileType: "",
            });
          }
        }
      }
      if (my !== reqId.current) return;
      setEntries(list);
    } catch {
      if (my !== reqId.current) return;
      setEntries([]);
      notify(t("Не удалось прочитать папку"));
    } finally {
      if (my === reqId.current) setLoading(false);
    }
  }

  function resetView() {
    previewReq.current++;
    revokeImg();
    setSel(null);
    setPreview({ kind: "none" });
    setQuery("");
  }

  async function enterDir(e: FsEntry) {
    if (e.kind !== "directory") return;
    const h = e.handle as FileSystemDirectoryHandle;
    resetView();
    setCrumbs((c) => [...c, { name: h.name, handle: h }]);
    await load(h);
  }
  async function up() {
    if (crumbs.length < 2) return;
    const next = crumbs.slice(0, -1);
    resetView();
    setCrumbs(next);
    await load(next[next.length - 1].handle);
  }
  async function goCrumb(i: number) {
    const next = crumbs.slice(0, i + 1);
    resetView();
    setCrumbs(next);
    await load(next[i].handle);
  }
  async function refresh() {
    if (current) await load(current);
  }

  async function pickFolder() {
    if (!supportsFs)
      return notify(
        t("Этот браузер не умеет открывать реальные папки. Нужен Chromium (Chrome, Edge, Brave) на localhost или HTTPS."),
      );
    try {
      const h = await getPicker()!({ mode: "readwrite" });
      previewReq.current++;
      revokeImg();
      setSel(null);
      setPreview({ kind: "none" });
      setQuery("");
      setEntries([]);
      setCrumbs([{ name: h.name, handle: h }]);
      await load(h);
      notify(t("Открыта папка: {name}", { name: h.name }));
    } catch (e) {
      if ((e as DOMException)?.name !== "AbortError")
        notify(t("Не удалось открыть папку"));
    }
  }

  async function select(e: FsEntry) {
    setSel(e);
    revokeImg();
    const my = ++previewReq.current;
    if (e.kind === "directory") {
      setPreview({
        kind: "meta",
        note: t("Папка. Двойной клик — открыть, кнопка ниже — тоже."),
      });
      return;
    }
    const fh = e.handle as FileSystemFileHandle;
    if (IMG_EXT.test(e.name)) {
      if (e.size > 15 * 1024 * 1024) {
        setPreview({
          kind: "meta",
          note: t("Изображение больше 15 МБ — предпросмотр отключён, файл можно скачать."),
        });
        return;
      }
      try {
        const f = await fh.getFile();
        if (my !== previewReq.current) return;
        const url = URL.createObjectURL(f);
        imgUrl.current = url;
        setPreview({ kind: "image", url });
        return;
      } catch {
        /* fallthrough */
      }
    }
    if (TEXT_EXT.test(e.name)) {
      if (e.size > 200 * 1024) {
        setPreview({
          kind: "meta",
          note: t("Текстовый файл больше 200 КБ — предпросмотр отключён, файл можно скачать."),
        });
        return;
      }
      try {
        const f = await fh.getFile();
        const text = await f.text();
        if (my !== previewReq.current) return;
        setPreview({ kind: "text", text });
        return;
      } catch {
        /* fallthrough */
      }
    }
    setPreview({
      kind: "meta",
      note: AUDIO_EXT.test(e.name)
        ? t("Аудиофайл — предпросмотр в этой веб-версии не поддерживается.")
        : VIDEO_EXT.test(e.name)
          ? t("Видеофайл — предпросмотр в этой веб-версии не поддерживается.")
          : ARCHIVE_EXT.test(e.name)
            ? t("Архив — откройте его в приложении Archive, чтобы посмотреть содержимое.")
            : t("Для этого типа файла предпросмотр недоступен."),
    });
  }

  async function downloadEntry(e: FsEntry) {
    if (e.kind !== "file") return;
    try {
      const f = await (e.handle as FileSystemFileHandle).getFile();
      downloadBlob(e.name, f);
      notify(t("Скачивание: {name}", { name: e.name }));
    } catch {
      notify(t("Не удалось прочитать файл"));
    }
  }

  async function removeEntry(e: FsEntry) {
    if (!current) return;
    const ok = confirm(
      e.kind === "directory"
        ? t("Удалить папку со всем содержимым «{name}»?", { name: e.name })
        : t("Удалить файл «{name}»?", { name: e.name }),
    );
    if (!ok) return;
    try {
      setBusy(true);
      await current.removeEntry(e.name, { recursive: e.kind === "directory" });
      if (sel?.name === e.name) {
        setSel(null);
        setPreview({ kind: "none" });
        revokeImg();
      }
      await load(current);
      notify(t("Удалено: {name}", { name: e.name }));
    } catch {
      notify(t("Не удалось удалить: нет прав или папка занята"));
    } finally {
      setBusy(false);
    }
  }

  async function newFolder() {
    if (!current) return;
    const raw = prompt(t("Имя новой папки"));
    const name = raw?.trim();
    if (!name) return;
    if (/[\\/]/.test(name)) return notify(t("Имя папки не должно содержать / или \\"));
    try {
      await current.getDirectoryHandle(name, { create: true });
      await load(current);
      notify(t("Создана папка: {name}", { name }));
    } catch {
      notify(t("Не удалось создать папку"));
    }
  }

  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = entries.filter((e) => e.name.toLowerCase().includes(q));
    return [...list].sort((a, b) => {
      if (a.kind !== b.kind) return a.kind === "directory" ? -1 : 1;
      if (sort === "size") return b.size - a.size;
      if (sort === "mtime") return b.mtime - a.mtime;
      return a.name.localeCompare(b.name, activeIntl(), { numeric: true });
    });
  }, [entries, query, sort]);
  function activeIntl() {
    try {
      return new Intl.Locale(document.documentElement.lang || "en").toString();
    } catch {
      return "en";
    }
  }
  const docsShown = docs.filter(
    (d) =>
      !d.trash && d.name.toLowerCase().includes(query.trim().toLowerCase()),
  );
  const activeDoc = docs.find((d) => d.name === docSel && !d.trash) ?? null;

  function updateDoc(name: string, text: string) {
    update(docs.map((d) => (d.name === name ? { ...d, text } : d)));
  }
  function removeDoc(name: string) {
    update(docs.filter((d) => d.name !== name));
    if (docSel === name) setDocSel(null);
  }
  function newDoc() {
    const base = t("Заметка");
    let n = 1;
    while (docs.some((d) => d.name === `${base} ${n}.md`)) n += 1;
    const name = `${base} ${n}.md`;
    update([...docs, { name, text: "" }]);
    setDocSel(name);
  }

  return (
    <div className="box rf">
      <div className="rf-head">
        <img src="./apps/rustyfiles.png" alt="" width={42} height={42} />
        <div className="rf-head-title">
          <h2>Rustyfiles</h2>
          <small>
            {t("Файловый менеджер для RustonOS · веб-версия rustyfiles из Rustyard")}
          </small>
        </div>
        <button className="rf-open" onClick={pickFolder}>
          <FolderOpen size={15} /> {t("Открыть папку")}
        </button>
      </div>

      <div className="rf-crumbs">
        <button title={t("На уровень вверх")} disabled={!real || crumbs.length < 2} onClick={up}>
          <ArrowUp size={15} />
        </button>
        <div className="rf-path">
          {real ? (
            crumbs.map((c, i) => (
              <span key={i} className="rf-crumb">
                <button onClick={() => goCrumb(i)} title={c.name}>
                  {i === 0 && <HardDrive size={13} />} {c.name}
                </button>
                {i < crumbs.length - 1 && <ChevronRight size={13} />}
              </span>
            ))
          ) : (
            <span className="rf-crumb">
              <span className="rf-vpath">
                <Home size={13} /> {t("Документы RustonOS")}
              </span>
            </span>
          )}
        </div>
        <button title={t("Обновить")} disabled={!real} onClick={refresh}>
          <RefreshCw size={15} />
        </button>
        <button title={t("Новая папка")} disabled={!real} onClick={newFolder}>
          <FolderPlus size={15} />
        </button>
        <label className="rf-filter">
          <Search size={14} />
          <input
            placeholder={t("Фильтр")}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </label>
        <select
          className="rf-sort"
          value={sort}
          onChange={(e) => setSort(e.target.value as "name" | "size" | "mtime")}
          title={t("Сортировка")}
          aria-label={t("Сортировка")}
        >
          <option value="name">{t("По имени")}</option>
          <option value="size">{t("По размеру")}</option>
          <option value="mtime">{t("По дате")}</option>
        </select>
      </div>

      <div className="rf-body">
        <div className="rf-list" role="listbox" aria-label={t("Файлы")}>
          {real ? (
            loading ? (
              <div className="empty">{t("Чтение папки…")}</div>
            ) : shown.length ? (
              shown.map((e) => (
                <div
                  key={e.name}
                  className={"rf-row" + (sel?.name === e.name ? " selected" : "")}
                  role="option"
                  aria-selected={sel?.name === e.name}
                  tabIndex={0}
                  onClick={() => select(e)}
                  onDoubleClick={() =>
                    e.kind === "directory" ? enterDir(e) : downloadEntry(e)
                  }
                  onKeyDown={(ev) => {
                    if (ev.key === "Enter")
                      e.kind === "directory" ? enterDir(e) : select(e);
                  }}
                >
                  <span className="rf-ic">{iconFor(e.name, e.kind)}</span>
                  <span className="rf-name" title={e.name}>
                    {e.name}
                  </span>
                  <span className="rf-size">
                    {e.kind === "directory" ? t("папка") : fmtSize(e.size)}
                  </span>
                  <span className="rf-date">
                    {e.mtime
                      ? formatDate(e.mtime, {
                          day: "2-digit",
                          month: "2-digit",
                          year: "2-digit",
                        })
                      : ""}
                  </span>
                </div>
              ))
            ) : (
              <div className="empty">
                {query ? t("Ничего не найдено") : t("Папка пуста")}
              </div>
            )
          ) : docsShown.length ? (
            docsShown.map((d) => (
              <button
                className={"rf-row" + (docSel === d.name ? " selected" : "")}
                key={d.name}
                title={t("Открыть документ")}
                onClick={() => setDocSel(d.name)}
              >
                <span className="rf-ic">
                  {d.name.endsWith(".rs") ? (
                    <FileCode size={17} />
                  ) : (
                    <FileText size={17} />
                  )}
                </span>
                <span className="rf-name">{d.name}</span>
                <span className="rf-size">
                  {d.text.length} {t("симв.")}
                </span>
                <span className="rf-date">RustonOS</span>
              </button>
            ))
          ) : (
            <div className="empty">
              {query ? t("Ничего не найдено") : t("Документов пока нет")}
            </div>
          )}
        </div>

        <div className="rf-preview">
          {!real ? (
            activeDoc ? (
              <div className="rf-doc">
                <div className="rf-ptitle">
                  <span>{iconFor(activeDoc.name, "file")}</span>
                  <b title={activeDoc.name}>{activeDoc.name}</b>
                </div>
                <textarea
                  className="rf-doc-text"
                  value={activeDoc.text}
                  spellCheck={false}
                  onChange={(e) => updateDoc(activeDoc.name, e.target.value)}
                />
                <div className="rf-pactions">
                  <small className="muted">
                    {activeDoc.text.length} {t("симв.")} · {t("автосохранение")}
                  </small>
                  <button onClick={() => open("rscode")}>
                    <ExternalLink size={14} /> {t("Открыть в RSCode")}
                  </button>
                  <button onClick={() => removeDoc(activeDoc.name)}>
                    <Trash2 size={14} /> {t("Удалить")}
                  </button>
                </div>
              </div>
            ) : (
              <div className="rf-pinfo">
                <span className="rf-pbig">
                  <FolderOpen size={30} />
                </span>
                <b>{t("Документы RustonOS")}</b>
                <p>
                  {t("Виртуальные заметки RustonOS: выберите файл слева, чтобы читать и редактировать его здесь. Изменения сохраняются сразу.")}
                </p>
                <p>
                  {t("Нажмите «Открыть папку», чтобы работать с настоящими файлами на диске: список, папки, предпросмотр текста и изображений, создание папок, скачивание и удаление.")}
                </p>
                {!supportsFs && (
                  <p className="rf-warn">
                    {t("Этот браузер не поддерживает File System Access API. Откройте RustonOS в Chrome, Edge или Brave на localhost / HTTPS.")}
                  </p>
                )}
                <button onClick={newDoc}>
                  <FileText size={15} /> {t("Создать заметку")}
                </button>
              </div>
            )
          ) : !sel ? (
            <div className="rf-pinfo">
              <span className="rf-pbig">
                <Info size={28} />
              </span>
              <b>{t("Предпросмотр")}</b>
              <p>
                {t("Выберите файл слева. Текст и изображения откроются здесь. Двойной клик по папке открывает её, по файлу — скачивает файл.")}
              </p>
              <p className="rf-hintline">
                {t("Папка")}: <b>{crumbs[crumbs.length - 1]?.name}</b>
              </p>
            </div>
          ) : (
            <div className="rf-pfile">
              <div className="rf-ptitle">
                <span>{iconFor(sel.name, sel.kind)}</span>
                <b title={sel.name}>{sel.name}</b>
              </div>
              {sel.kind === "file" && (
                <small>
                  {fmtSize(sel.size)}
                  {sel.fileType ? " · " + sel.fileType : ""}
                  {sel.mtime
                    ? " · " +
                      formatDate(sel.mtime, {
                        day: "numeric",
                        month: "short",
                        year: "numeric",
                      })
                    : ""}
                </small>
              )}
              <div className="rf-pactions">
                {sel.kind === "directory" ? (
                  <button onClick={() => enterDir(sel)}>
                    <FolderOpen size={14} /> {t("Открыть")}
                  </button>
                ) : (
                  <button onClick={() => downloadEntry(sel)}>
                    <Download size={14} /> {t("Скачать")}
                  </button>
                )}
                {sel.kind === "file" && appForFile(sel.name) && (
                  <button onClick={() => open(appForFile(sel.name)!)}>
                    <ExternalLink size={14} /> {t("Открыть в приложении")}
                  </button>
                )}
                <button
                  disabled={busy}
                  onClick={() => removeEntry(sel)}
                  title={t("Удалить с диска")}
                >
                  <Trash2 size={14} /> {t("Удалить")}
                </button>
              </div>
              <div className="rf-pcontent">
                {preview.kind === "text" && <pre>{preview.text}</pre>}
                {preview.kind === "image" && (
                  <img src={preview.url} alt={sel.name} />
                )}
                {preview.kind === "meta" && <p>{preview.note}</p>}
                {preview.kind === "none" && <p>{t("Загрузка предпросмотра…")}</p>}
              </div>
            </div>
          )}
        </div>
      </div>

      <div className="rf-foot">
        <span>
          {real
            ? t("{count} объектов", { count: shown.length }) +
              (sel ? " · " + t("выбрано: {name}", { name: sel.name }) : "")
            : t("{count} документов RustonOS", { count: docsShown.length })}
        </span>
        <span>
          {supportsFs
            ? t("File System Access API · локально")
            : t("реальные папки недоступны в этом браузере")}
        </span>
      </div>
    </div>
  );
}
