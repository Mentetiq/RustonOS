# RustonOS - applications (every link from the discussion)

Draft from 21.12.2026. All links given by the user are application choices, not "candidates for later". Apps from GitHub keep their upstream names; our own system components are named by us.

**Launch principle:** nothing is preinstalled. The image contains the system (kernel, shell, Welcome, Settings, Store, services). On first launch Welcome offers apps and alternatives; the chosen ones are installed from Rustyard / Flatpak / our packages.

**Embedded in RustonOS:** all 73 entries from this file are numbered in [`apps/catalog.json`](apps/catalog.json) and wired into the web shell (Rustyard -> **"RustonOS list · 73"**) and into the image (`/opt/rustonos/catalog.json`, `rustonos-appd.service`, the `rustonos-apps` CLI).

## 1. Main list (the numbered block from the discussion)

| # | Slot | App / alternatives | Links | Note |
|---|---|---|---|---|
| 1 | Files and images | **Rustyfiles** | `gelenmedya/rustyfiles` (MIT) | Tabs, two panes, archives as folders, previews; images open here, no separate Gallery |
| 2 | Terminal | **WezTerm** (+ `crossterm` for our CLI/TUI, **PowerShell** as an optional shell) | `wezterm/wezterm` (MIT), `crossterm-rs/crossterm` (MIT), `PowerShell/PowerShell` (MIT) | |
| 3 | Browser | **Firefox** | Firefox (MPL-2.0) | A separate app / window |
| 4 | AI assistant | **Qwark** | `Mentetiq/qwark` (ours, in progress, MIT) | Local assistant |
| 5 | Code editor | **Zed**, **RSCode** | `zed-industries/zed` (GPL-3.0), `rustyard.store/apps/rscode/` from `rokartur/rscode` (Apache-2.0) | Choose one |
| 6 | Code editor | **Lapce** | `lapce/lapce` (Apache-2.0) | Code editor alternative (not Notes) |
| 7 | Store | **Store from Rustyard** | `rustyardorg/rustyard` (MIT) | Catalog, package manager, install; MCP + REST API |
| 8 | Settings | **ruston-settings** | `Mentetiq/ruston-settings` (ours, in progress) | Theme, screen, sound, network, power, users |
| 9 | Monitor | Our Monitor (based on **Argus**) | `Ray-lea/Argus` (AGPL-3.0, Windows-only) | Argus does not run on Linux: ideas only |
| 10-11 | Media (music + video) | **Ruffle**, **music-cli**; own player if needed | `ruffle-rs/ruffle` (MIT/Apache-2.0), `noobsera13-hash/music-cli` (MIT) | Ruffle - Flash/SWF; music-cli - audio; video - mpv/GStreamer or our player |
| 12 | Paint | **rusty-painter**, **Pixelorama** | `Vectra777/rusty-painter` (GPL-3.0), `Orama-Interactive/Pixelorama` (MIT, Godot/GDScript) | Choose one |
| 13 | Vault | **Vaultwarden** + our client | `dani-garcia/vaultwarden` (AGPL-3.0) | Vaultwarden is the sync server; the client is ours (Argon2id + AES-256-GCM) |
| 14 | Clipboard | **clipcat** | `xrelkd/clipcat` (GPL-3.0) | |
| 15 | Screenshots and recording | **apexshot** + **blue-recorder** | `apex-shot/apexshot` (GPL-3.0), `xlmnxp/blue-recorder` (GPL-3.0) | Screenshots, recording, annotations, OCR, QR |
| 16 | Archives | **Archive** on the **tokimo** engine | `tokimo-lab/tokimo-package-universal-archiver` (MIT) | zip/tar/7z/rar/gz/bz2/xz/zst |
| 17 | Search and launcher | **skim** + **rofi** | `skim-rs/skim` (MIT), `davatorium/rofi` (MIT) | Search / switcher / launcher + our index |
| 18 | Calendar and iCloud | **Skykeep** | `YashwanthKamireddi/Skykeep` (GPL-3.0) | Apple Notes, Reminders, Calendar, Contacts, iCloud Drive, Photos |
| 19 | Clock | **Clock** | `Mentetiq/clock-ruston` (ours, in progress) | Clock, timer, stopwatch, alarms, time zone by country/city |
| 20 | Calculator | **kalker** | `PaddiM8/kalker` (MIT) | Scientific syntax, complex numbers, units |

## 2. Additional apps from the same message

| # | App | Basis / alternatives | Note |
|---|---|---|---|
| 21 | **Recorder** (voice) | Ours on Tauri + Rust; `kumarUjjawal/libmic-rs` | No code from libmic-rs (no license); use `cpal` + `hound`/`symphonia` as ideas |
| 22 | **Update** (updater) | `jaemk/self_update` (MIT), `mgrachev/update-informer` (MIT), `pop-os/upgrade` (GPL-3.0) | The update center for RustonOS |
| 23 | **File Converter** | `BrunoCostaPrado/File-Converter` | Our own implementation; no code from that repo (no license) |
| 24 | **Snapshots / Recovery** | `Edu4rdSHL/rusnapshot` (MIT), `linuxmint/timeshift`, `pop-os/systemd-boot-conf` (MIT), `PlasticRocket/atomic-rollback` | Snapshot center, restore |
| 25 | **Disks** | `smartmontools/smartmontools` (GPL-2.0), `FyraLabs/lsblk-rs` (MIT), `cholcombe973/blkid` (MIT) | Partitions, health, SMART |
| 26 | **Nix** | `NixOS/nix` (LGPL-2.1) | Reproducible packages/builds - an optional layer, not a GUI app |
| 27 | **Logs / tracing** | `tokio-rs/tracing`, `tracing-subscriber` (json, env-filter), `EmbarkStudios/tracing-logfmt` (Apache-2.0) | The logging standard for our Rust crates (and for debugging) |
| 28 | **AI coding agent** | `Mentetiq/theta` (ours, MIT), `openai/codex` (Apache-2.0), `anomalyco/opencode-rune` (MIT, archived) | Theta is ours; Codex/Rune are references |
| 29 | **RustonTun** (VPN/proxy/tunnel) | `Mentetiq/rustontun` (ours, MIT), `joaoh82/rustunnel` (AGPL-3.0), `clash-verge-rev/clash-verge-rev` (GPL-3.0) | RustonTun is ours, Clash Verge Rev is an alternative/reference, rustunnel is reference only |
| 30 | **Prism** (download manager) | `FortoGraphy/prism-download-manager` (MIT) | Download manager |
| 31 | **yoinks** | `pablostanley/yoinks` (MIT) | Video download from the terminal / into Media |
| 32 | **ArtCraft suite** | `storytold/artcraft`, `storytold/fontcraft` (Apache-2.0) + `getartcraft.com/apps/*` | 17 apps + FontCraft; available only by choice in Welcome/Store, nothing preinstalled |
| 33 | **Typst** | `typst/typst` (Apache-2.0) | Typesetting to PDF |
| 34 | **Welcome** | `Mentetiq/rustonos-welcome` (ours, in progress) | First launch and app selection |
| 35 | **Rustic Backup** | `rustic-rs/rustic` (Apache-2.0) | Encrypted, deduplicated backups |
| 36 | **Remote Desktop** | `rustdesk/rustdesk` (AGPL-3.0) | Remote access |
| 37 | **Accessibility** | `odilia-app/odilia` (MIT, screen reader), `infinityabundance/ferrokey` (Apache-2.0, on-screen keyboard) | Accessibility |

### ArtCraft suite (17 apps + FontCraft)

PhotoCraft, VectorCraft, FilmCraft, LightCraft, PdfCraft, EffectCraft, AniCraft, DesignCraft, FigCraft, TextureCraft, MaterialCraft, SoundCraft, WordCraft, DeckCraft, CADCraft, GridCraft, Craft Anything + FontCraft.

## 3. Our projects in development

Qwark (`Mentetiq/qwark`), Theta (`Mentetiq/theta`), RustonTun (`Mentetiq/rustontun`), Settings (`Mentetiq/ruston-settings`), Clock (`Mentetiq/clock-ruston`), Welcome (`Mentetiq/rustonos-welcome`) (+ the system: kernel, shell, Store).

## 4. Notes and licenses

- **Lapce** is a code editor, not Notes. There is no separate Notes among the links: iCloud Notes is covered by Skykeep; we can write our own Markdown editor if wanted.
- **No separate Gallery:** Rustyfiles opens images; media is handled by Ruffle/music-cli/our player.
- **Ruffle** only plays Flash/SWF, not general video; video needs mpv/GStreamer or our own media player.
- **Vaultwarden** is a sync server, not a desktop client.
- **Argus** is Windows-only; on RustonOS we take ideas from it for our Monitor.
- **Pixelorama** is Godot/GDScript, not Rust; **PowerShell** is C#/.NET; **Nix** is an optional layer.
- **Licenses:** MIT/Apache-2.0/MPL-2.0 are fine; GPL-3.0 (Zed, rusty-painter, clipcat, apexshot, blue-recorder, Skykeep, clash-verge-rev, pop-os/upgrade) - keep the source open and follow the terms; AGPL-3.0 (Argus, Vaultwarden, rustunnel, rustdesk) - a separate service or careful combination, do not make it part of our code; **no license** (`kumarUjjawal/libmic-rs`, `BrunoCostaPrado/File-Converter`; `timeshift` shows no license on GitHub) - ideas only, no code.
- **tracing versions for our projects** (Cargo.toml: `tracing = "0.1"`, `tracing-subscriber` with `json` + `env-filter`) - the versions our Rust crates will use; check them when writing Rust code.
