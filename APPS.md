# RustonOS — приложения (по ссылкам из обсуждения)

Черновик от 21.12.2026. Все ссылки, которые дал пользователь, — это приложения-кандидаты/выбор, а не «кандидаты на потом». Приложения с GitHub сохраняют свои имена; свои системные компоненты называем сами.

**Принцип запуска:** ничего заранее не предустанавливаем. В образе — система (ядро, оболочка, Welcome, Settings, Store, сервисы). Welcome при первом запуске предлагает выбрать приложения и альтернативы; выбранное ставится из Rustyard / Flatpak / наших пакетов.

**Вшито в RustonOS:** все 73 позиции из этого файла разложены по номерам в [`apps/catalog.json`](apps/catalog.json) и встроены в веб-оболочку (Rustic Store → «Список RustonOS · 73») и в образ (`/opt/rustonos/catalog.json`, сервис `rustonos-appd.service`, CLI `rustonos-apps`).

## 1. Основной список (нумерованный блок из обсуждения)

| № | Слот | Приложение / варианты | Ссылки | Заметка |
|---|---|---|---|---|
| 1 | Файлы и изображения | **rustyfiles** | `gelenmedya/rustyfiles` (MIT) | Вкладки, две панели, архивы как папки, превью; картинки — здесь же, отдельная Gallery не нужна |
| 2 | Терминал | **WezTerm** (+ `crossterm` для наших CLI/TUI, **PowerShell** — опциональный shell) | `wezterm/wezterm` (MIT), `crossterm-rs/crossterm` (MIT), `PowerShell/PowerShell` (MIT) | |
| 3 | Браузер | **Firefox** | Firefox (MPL-2.0) | Отдельное приложение/окно |
| 4 | ИИ-ассистент | **Qwark** | `Mentetiq/qwark` (своё, в разработке, MIT) | Локальный компаньон |
| 5 | Редактор кода | **Zed**, **RSCode** | `zed-industries/zed` (GPL-3.0), `rustyard.store/apps/rscode/` → `rokartur/rscode` (Apache-2.0) | Варианты на выбор |
| 6 | Редактор кода | **Lapce** | `lapce/lapce` (Apache-2.0) | Третий вариант редактора (не Notes) |
| 7 | Магазин | **Store на Rustyard** | `rustyardorg/rustyard` (MIT) | Каталог, установка, обновления; MCP + REST API |
| 8 | Настройки | **ruston-settings** | `Mentetiq/ruston-settings` (своё, делаешь) | Тема, экран, звук, сеть, питание, пользователи |
| 9 | Монитор | свой Monitor (идеи **Argus**) | `Ray-lea/Argus` (AGPL-3.0, Windows-only) | Argus на Linux не запускается — берём идеи |
| 10-11 | Медиа (видео + музыка) | **Ruffle**, **music-cli**; при нехватке — свой медиаплеер | `ruffle-rs/ruffle` (MIT/Apache-2.0), `noobsera13-hash/music-cli` (MIT) | Ruffle — Flash/SWF; music-cli — аудио; видео — mpv/GStreamer или свой плеер |
| 12 | Paint | **rusty-painter**, **Pixelorama** | `Vectra777/rusty-painter` (GPL-3.0), `Orama-Interactive/Pixelorama` (MIT, Godot/GDScript) | Варианты на выбор |
| 13 | Пароли | **Vaultwarden** + свой клиент | `dani-garcia/vaultwarden` (AGPL-3.0) | Vaultwarden — сервер синхронизации; клиент на Rust (Argon2id + AES-256-GCM) |
| 14 | Буфер обмена | **clipcat** | `xrelkd/clipcat` (GPL-3.0) | |
| 15 | Скриншоты и запись | **apexshot** + **blue-recorder** | `apex-shot/apexshot` (GPL-3.0), `xlmnxp/blue-recorder` (GPL-3.0) | Снимки, запись, аннотации, OCR, QR |
| 16 | Архивы | **Archive** на движке **tokimo** | `tokimo-lab/tokimo-package-universal-archiver` (MIT) | zip/tar/7z/rar/gz/bz2/xz/zst |
| 17 | Поиск и лаунчер | **skim** + **rofi** | `skim-rs/skim` (MIT), `davatorium/rofi` (MIT) | Поиск/переключатель/лаунчер + свой индекс |
| 18 | Календарь и iCloud | **Skykeep** | `YashwanthKamireddi/Skykeep` (GPL-3.0) | Apple Notes, Reminders, Calendar, Contacts, iCloud Drive, Photos |
| 19 | Часы | **ruston-clock** | `Mentetiq/ruston-clock` (своё, делаешь) | Часы, таймер, секундомер, будильник, часовой пояс по стране/городу |
| 20 | Калькулятор | **kalker** | `PaddiM8/kalker` (MIT) | Научный синтаксис, комплексные, единицы |

## 2. Дополнительные приложения из того же сообщения

| № | Приложение | Ссылки / основа | Заметка |
|---|---|---|---|
| 21 | **Recorder** (диктофон) | своё на Tauri + Rust (`@rust-qua`); `kumarUjjawal/libmic-rs` | У libmic-rs нет лицензии → только референс; пишем на `cpal` + `hound`/`symphonia` |
| 22 | **Update** (обновления) | `jaemk/self_update` (MIT), `mgrachev/update-informer` (MIT), `pop-os/upgrade` (GPL-3.0) | Обновления системы и приложений |
| 23 | **File Converter** | `BrunoCostaPrado/File-Converter` | У репозитория нет лицензии → своя реализация |
| 24 | **Snapshots / Recovery** | `Edu4rdSHL/rusnapshot` (MIT), `linuxmint/timeshift`, `pop-os/systemd-boot-conf` (MIT), `PlasticRocket/atomic-rollback` | Точки восстановления, откат системы |
| 25 | **Disks** | `smartmontools/smartmontools` (GPL-2.0), `FyraLabs/lsblk-rs` (MIT), `cholcombe973/blkid` (MIT) | Диски, разделы, SMART |
| 26 | **Nix** | `NixOS/nix` (LGPL-2.1) | Воспроизводимая сборка/пакеты — отдельный слой, не GUI-приложение |
| 27 | **Logs / трассировка** | `tokio-rs/tracing`, `tracing-subscriber` (json, env-filter), `EmbarkStudios/tracing-logfmt` (Apache-2.0) | Стандарт логирования всех наших Rust-крейтов (+ журнал системы) |
| 28 | **AI-агенты для кода** | `Mentetiq/theta` (своё, ещё делаю, MIT), `openai/codex` (Apache-2.0), `anomalyco/opencode-rune` (MIT, архив) | Theta — основной, Codex/Rune — референсы; встраиваются в Code/AI |
| 29 | **RustonTun** (VPN/прокси/туннель) | `Mentetiq/rustontun` (своё, делаю, MIT), `joaoh82/rustunnel` (AGPL-3.0), `clash-verge-rev/clash-verge-rev` (GPL-3.0) | RustonTun — основной, Clash Verge Rev — вариант/референс, rustunnel — серверная сторона |
| 30 | **Prism** (загрузки) | `FortoGraphy/prism-download-manager` (MIT) | Менеджер загрузок |
| 31 | **yoinks** | `pablostanley/yoinks` (MIT) | Загрузка видео из терминала/в Media |
| 32 | **ArtCraft suite** | `storytold/artcraft`, `storytold/fontcraft` (Apache-2.0) + `getartcraft.com/apps/*` | 17 приложений + FontCraft (список ниже); доступны в Welcome/Store, без предустановки |
| 33 | **Typst** | `typst/typst` (Apache-2.0) | Документы и вёрстка (PDF) |
| 34 | **Welcome** | своё (делаю) | Первый запуск и выбор приложений |
| 35 | **Rustic Backup** | `rustic-rs/rustic` (Apache-2.0) | Шифрованные дедуплицированные бэкапы |
| 36 | **Remote Desktop** | `rustdesk/rustdesk` (AGPL-3.0) | Удалённый доступ |
| 37 | **Accessibility** | `odilia-app/odilia` (MIT, экранный диктор), `infinityabundance/ferrokey` (Apache-2.0, экранная клавиатура) | Доступность |

### ArtCraft suite (17 приложений + FontCraft)

PhotoCraft, VectorCraft, FilmCraft, LightCraft, PdfCraft, EffectCraft, AniCraft, DesignCraft, FigCraft, TextureCraft, MaterialCraft, SoundCraft, WordCraft, DeckCraft, CADCraft, GridCraft, Craft Anything + FontCraft.

## 3. Свои проекты в разработке

Qwark (`Mentetiq/qwark`), Theta (`Mentetiq/theta`), RustonTun (`Mentetiq/rustontun`), Settings (`Mentetiq/ruston-settings`), Clock (`Mentetiq/ruston-clock`), Welcome (+ система: ядро, оболочка, Store).

## 4. Заметки и лицензии

- **Lapce** — редактор кода, не Notes. Отдельного Notes в ссылках нет: iCloud Notes закрывает Skykeep; при желании сделаем свой Markdown-редактор.
- **Gallery** отдельно не нужна: изображения открывает rustyfiles, медиа — Ruffle/music-cli/свой плеер.
- **Ruffle** — только Flash/SWF, не общий видеоплеер; для видео нужен mpv/GStreamer или свой медиаплеер.
- **Vaultwarden** — сервер синхронизации, а не desktop-клиент.
- **Argus** — Windows-only; для RustonOS берём идеи в свой Monitor.
- **Pixelorama** — Godot/GDScript, не Rust; **PowerShell** — C#/.NET; **Nix** — отдельный слой.
- **Лицензии:** MIT/Apache-2.0/MPL-2.0 — свободно; GPL-3.0 (Zed, rusty-painter, clipcat, apexshot, blue-recorder, Skykeep, clash-verge-rev, pop-os/upgrade) — при форке открывать исходники; AGPL-3.0 (Argus, Vaultwarden, rustunnel, rustdesk) — то же + сетевые требования, держать отдельными сервисами; **без лицензии** (`kumarUjjawal/libmic-rs`, `BrunoCostaPrado/File-Converter`; у `timeshift` GitHub лицензию не видит) — код не берём, только идеи.
- **tracing-инструкция из сообщения** (Cargo.toml: `tracing = "0.1"`, `tracing-subscriber` с `json` + `env-filter`) — берём как стандарт для будущих Rust-крейтов; применим, когда будем писать свой Rust-код.
