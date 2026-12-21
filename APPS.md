# RustonOS — приложения и выбор при первом запуске

Черновик от 21.12.2026.

## Принцип

- **Ничего заранее не предустанавливаем.** В образе — только система: ядро, оболочка, Welcome, Settings, Store, базовые сервисы.
- **Welcome спрашивает, чем пользуется человек.** Для каждой задачи предлагается несколько вариантов на выбор (например, редактор кода — RSCode, Zed или Lapce; Paint — rusty-painter или Pixelorama), чтобы потом не удалять ненужное из системы.
- **Приложения с GitHub сохраняют свои имена** — rustyfiles, WezTerm, Firefox, Qwark, Theta, RSCode, Zed, Lapce, clipcat, apexshot, kalker и т. д. Мы их не переименовываем.
- **Свои системные компоненты** RustonOS (Store, Settings, Welcome, Clock, Monitor, оболочка и т. д.) называем сами; рабочие названия в этом файле — не финальные.
- Установка выбранного идёт из Rustyard / Flatpak / наших пакетов; позже всё доступно в Store.

## Слоты и варианты (выбор в Welcome)

| Задача | Варианты | Комментарий |
|---|---|---|
| **Файлы и просмотр изображений** | `gelenmedya/rustyfiles` (MIT) | Отдельная Gallery не нужна: картинки открываются в rustyfiles |
| **Терминал** | `wezterm/wezterm` (MIT), `crossterm-rs/crossterm` (MIT) для наших CLI; `PowerShell/PowerShell` (MIT) — опционально | |
| **Браузер** | Firefox (MPL-2.0) | Отдельное приложение/окно |
| **ИИ-ассистент** | `Mentetiq/qwark` (свой, MIT); `Mentetiq/theta` (свой, MIT) для кода | `openai/codex` — референс |
| **Редактор кода** | `rokartur/rscode` RSCode (Apache-2.0), `zed-industries/zed` Zed (GPL-3.0), `lapce/lapce` Lapce (Apache-2.0) + Theta | На выбор в Welcome; RSCode — рекомендуемый |
| **Заметки** | свой Markdown-редактор; `YashwanthKamireddi/Skykeep` (GPL-3.0) — мост к iCloud Notes | |
| **Магазин** | Store на `rustyardorg/rustyard` (MIT) — системный | Rustyard, Flatpak, наши пакеты |
| **Настройки** | свои — системные | Тема, экран, звук, сеть, питание, пользователи |
| **Монитор** | свой Monitor; идеи `Ray-lea/Argus` (AGPL-3.0, только Windows) | Argus не запускаем, берём идеи |
| **Медиа (аудио + видео)** | `noobsera13-hash/music-cli` (MIT), `ruffle-rs/ruffle` (MIT/Apache-2.0, Flash/SWF); при необходимости — свой медиаплеер | Загрузки: `FortoGraphy/prism-download-manager` (MIT), `pablostanley/yoinks` (MIT) |
| **Paint** | `Vectra777/rusty-painter` (GPL-3.0); `Orama-Interactive/Pixelorama` (MIT, Godot/GDScript) | На выбор в Welcome |
| **Пароли** | свой Rust-клиент (Argon2id + AES-256-GCM) + опционально `dani-garcia/vaultwarden` (AGPL-3.0) | Vaultwarden — сервер синхронизации, не клиент |
| **Буфер обмена** | `xrelkd/clipcat` (GPL-3.0) | |
| **Скриншоты и запись** | `apex-shot/apexshot` (GPL-3.0), `xlmnxp/blue-recorder` (GPL-3.0) | Снимки, запись, аннотации, OCR, QR |
| **Архивы** | `tokimo-lab/tokimo-package-universal-archiver` (MIT) как движок → приложение Archive | zip/tar/7z/rar/gz/bz2/xz/zst |
| **Поиск** | `skim-rs/skim` (MIT) + свой индекс; `davatorium/rofi` (MIT) — идея лаунчера | tantivy + inotify + семантика AI |
| **Календарь** | свой календарь + `YashwanthKamireddi/Skykeep` (GPL-3.0) для iCloud | Skykeep — iCloud Notes/Reminders/Calendar/Contacts/Drive/Photos |
| **Часы** | свой Clock (в разработке) | Часы, таймер, секундомер, будильник |
| **Калькулятор** | `PaddiM8/kalker` (MIT) | Движок: научный синтаксис, комплексные, единицы |

## Дополнения — тоже только через выбор

| Приложение | Основа / ссылки | Статус |
|---|---|---|
| **Recorder** (диктофон) | свой на Tauri + Rust: `cpal` + `hound`/`symphonia`; `kumarUjjawal/libmic-rs` — без лицензии, только идеи | в планах |
| **Rustic Docs** | `typst/typst` (Apache-2.0) | в планах |
| **File Converter** | своя реализация; `BrunoCostaPrado/File-Converter` — без лицензии, код не берём | кандидат |
| **RustonTun** (VPN/прокси) | `Mentetiq/rustontun` (свой, MIT); `joaoh82/rustunnel` (AGPL-3.0) не линковать; `clash-verge-rev` — референс | в разработке |
| **Rustic Update** | `jaemk/self_update`, `mgrachev/update-informer` (MIT), `pop-os/upgrade` (GPL-3.0) | в планах |
| **Rustic Snapshots / Recovery** | `Edu4rdSHL/rusnapshot` (MIT), `pop-os/systemd-boot-conf` (MIT), `PlasticRocket/atomic-rollback`; `linuxmint/timeshift` — референс | в планах |
| **Rustic Disks** | `FyraLabs/lsblk-rs` (MIT), `cholcombe973/blkid` (MIT), `smartmontools` (GPL-2.0); `NixOS/nix` (LGPL-2.1) — эксперимент | кандидат |
| **Rustic Logs** | `tokio-rs/tracing`, `tracing-subscriber` (json, env-filter), `EmbarkStudios/tracing-logfmt` (Apache-2.0) | стандарт для наших Rust-крейтов |
| **Rustic Backup** | `rustic-rs/rustic` (Apache-2.0) | кандидат |
| **Remote Desktop** | `rustdesk/rustdesk` (AGPL-3.0) | опционально |
| **Accessibility** | `odilia-app/odilia` (MIT, screen reader), `infinityabundance/ferrokey` (Apache-2.0, экранная клавиатура) | кандидат |
| **Welcome** | свой (в разработке) | системный |

### ArtCraft suite — категория «Творчество и офис» в Welcome

`storytold/artcraft` + `storytold/fontcraft` (Apache-2.0, Rust): 17 приложений — PhotoCraft, VectorCraft, FilmCraft, LightCraft, PdfCraft, EffectCraft, AniCraft, DesignCraft, FigCraft, TextureCraft, MaterialCraft, SoundCraft, WordCraft, DeckCraft, CADCraft, GridCraft, Craft Anything, плюс FontCraft.

**Ничего не предустанавливается:** в Welcome человек выбирает нужные приложения (или весь пакет) и только они ставятся. Остальные всегда доступны из Store.

## Свои проекты в разработке

Qwark (AI), Theta (AI-агент для кода), RustonTun (VPN/прокси), Settings, Clock, Welcome.

## Принятые решения

- **Без предустановки сторонних приложений:** Welcome предлагает выбор и альтернативы.
- **Приложения с GitHub не переименовываем** — сохраняют свои имена.
- **Music + Media → один медиаслот** (аудио+видео); своего медиаплеера делаем только если готовых не хватит.
- **Gallery как отдельное приложение не нужно:** картинки смотрит rustyfiles, медиа — медиаслот.
- **Code:** выбор RSCode / Zed / Lapce, внутрь — Theta; RSCode рекомендуется.
- **Vault:** свой Rust-клиент + опциональная синхронизация через Vaultwarden.
- **ArtCraft:** только через выбор в Welcome / Store.

## Лицензии — что помнить

- **MIT / Apache-2.0 / MPL-2.0** — можно свободно использовать и модифицировать (с сохранением уведомлений).
- **GPL-3.0** (rusty-painter, clipcat, apexshot, blue-recorder, Skykeep, Zed, clash-verge-rev, pop-os/upgrade) — при форке и распространении придётся открывать исходники этих приложений.
- **AGPL-3.0** (Argus, Vaultwarden, RustDesk, rustunnel) — то же плюс требования при сетевом использовании; держать отдельными сервисами/пакетами.
- **Без лицензии** (`kumarUjjawal/libmic-rs`, `BrunoCostaPrado/File-Converter`; у `timeshift` GitHub не определяет лицензию) — код брать нельзя, только идеи.
- **PowerShell** — MIT, но C#/.NET: только опциональный shell.
- **Pixelorama** — MIT, но Godot/GDScript: только как отдельное приложение.
