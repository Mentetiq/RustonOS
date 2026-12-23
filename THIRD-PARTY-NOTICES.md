# Third-party notices

RustonOS keeps upstream names, logos and licenses. This file lists the third-party software referenced by, used in, or shipped with RustonOS, and where each license applies. RustonOS's own code is MIT - see [LICENSE](LICENSE).

> If you think an attribution is missing or wrong, please open an issue or a pull request. We would rather over-attribute than miss one.

## 1. Applications in the RustonOS catalog

These applications are **not bundled** with RustonOS. They are listed in [`apps/catalog.json`](apps/catalog.json) and installed by the user from their upstream sources (Rustyard, apt, cargo, Flatpak, ...). Each stays under its own license, and **no upstream code is included in this repository**.

| # | Application | Kind | License | Upstream |
|---|---|---|---|---|
| 1 | rustyfiles | app | MIT | [github.com/gelenmedya/rustyfiles](https://github.com/gelenmedya/rustyfiles) |
| 2 | WezTerm | app | MIT | [github.com/wezterm/wezterm](https://github.com/wezterm/wezterm) |
| 3 | Firefox | app | MPL-2.0 | - |
| 4 | Qwark | own | MIT | [github.com/Mentetiq/qwark](https://github.com/Mentetiq/qwark) |
| 5 | Zed | app | GPL-3.0 | [github.com/zed-industries/zed](https://github.com/zed-industries/zed) |
| 6 | RSCode | app | Apache-2.0 | [rustyard.store/apps/rscode/](https://rustyard.store/apps/rscode/) |
| 7 | Lapce | app | Apache-2.0 | [github.com/lapce/lapce](https://github.com/lapce/lapce) |
| 8 | Rustyard / Store | own | MIT | [github.com/rustyardorg/rustyard](https://github.com/rustyardorg/rustyard) |
| 9 | Settings | own | MIT | [github.com/Mentetiq/ruston-settings](https://github.com/Mentetiq/ruston-settings) |
| 10 | Argus | reference | AGPL-3.0 | [github.com/Ray-lea/Argus](https://github.com/Ray-lea/Argus) |
| 11 | Ruffle | app | MIT/Apache-2.0 | [github.com/ruffle-rs/ruffle](https://github.com/ruffle-rs/ruffle) |
| 12 | music-cli | app | MIT | [github.com/noobsera13-hash/music-cli](https://github.com/noobsera13-hash/music-cli) |
| 13 | rusty-painter | app | GPL-3.0 | [github.com/Vectra777/rusty-painter](https://github.com/Vectra777/rusty-painter) |
| 14 | Pixelorama | app | MIT | [github.com/Orama-Interactive/Pixelorama](https://github.com/Orama-Interactive/Pixelorama) |
| 15 | Vaultwarden | server | AGPL-3.0 | [github.com/dani-garcia/vaultwarden](https://github.com/dani-garcia/vaultwarden) |
| 16 | clipcat | app | GPL-3.0 | [github.com/xrelkd/clipcat](https://github.com/xrelkd/clipcat) |
| 17 | apexshot | app | GPL-3.0 | [github.com/apex-shot/apexshot](https://github.com/apex-shot/apexshot) |
| 18 | tokimo universal archiver | lib | MIT | [github.com/tokimo-lab/tokimo-package-universal-archiver](https://github.com/tokimo-lab/tokimo-package-universal-archiver) |
| 19 | skim | app | MIT | [github.com/skim-rs/skim](https://github.com/skim-rs/skim) |
| 20 | rofi | app | MIT | [github.com/davatorium/rofi?tab=readme-ov-file](https://github.com/davatorium/rofi?tab=readme-ov-file) |
| 21 | Skykeep | app | GPL-3.0 | [github.com/YashwanthKamireddi/Skykeep](https://github.com/YashwanthKamireddi/Skykeep) |
| 22 | Clock | own | MIT | [github.com/Mentetiq/clock-ruston](https://github.com/Mentetiq/clock-ruston) |
| 23 | kalker | app | MIT | [github.com/PaddiM8/kalker](https://github.com/PaddiM8/kalker) |
| 24 | blue-recorder | app | GPL-3.0 | [github.com/xlmnxp/blue-recorder](https://github.com/xlmnxp/blue-recorder) |
| 25 | crossterm | lib | MIT | [github.com/crossterm-rs/crossterm](https://github.com/crossterm-rs/crossterm) |
| 26 | Recorder (идея на libmic-rs) | reference | No license (reference only) | [github.com/kumarUjjawal/libmic-rs](https://github.com/kumarUjjawal/libmic-rs) |
| 27 | self_update | lib | MIT | [github.com/jaemk/self_update](https://github.com/jaemk/self_update) |
| 28 | update-informer | lib | MIT | [github.com/mgrachev/update-informer](https://github.com/mgrachev/update-informer) |
| 29 | pop-os/upgrade | app | GPL-3.0 | [github.com/pop-os/upgrade](https://github.com/pop-os/upgrade) |
| 30 | File Converter | reference | No license (reference only) | [github.com/BrunoCostaPrado/File-Converter](https://github.com/BrunoCostaPrado/File-Converter) |
| 31 | PowerShell | layer | MIT | [github.com/PowerShell/PowerShell](https://github.com/PowerShell/PowerShell) |
| 32 | rusnapshot | app | MIT | [github.com/Edu4rdSHL/rusnapshot](https://github.com/Edu4rdSHL/rusnapshot) |
| 33 | timeshift | app | GPL-2.0 | [github.com/linuxmint/timeshift](https://github.com/linuxmint/timeshift) |
| 34 | systemd-boot-conf | lib | MIT | [github.com/pop-os/systemd-boot-conf](https://github.com/pop-os/systemd-boot-conf) |
| 35 | atomic-rollback | reference | No license (reference only) | [github.com/PlasticRocket/atomic-rollback](https://github.com/PlasticRocket/atomic-rollback) |
| 36 | smartmontools | app | GPL-2.0 | [github.com/smartmontools/smartmontools](https://github.com/smartmontools/smartmontools) |
| 37 | lsblk-rs | lib | MIT | [github.com/FyraLabs/lsblk-rs](https://github.com/FyraLabs/lsblk-rs) |
| 38 | Nix | layer | LGPL-2.1 | [github.com/NixOS/nix](https://github.com/NixOS/nix) |
| 39 | blkid | lib | MIT | [github.com/cholcombe973/blkid](https://github.com/cholcombe973/blkid) |
| 40 | tracing | lib | MIT | [github.com/tokio-rs/tracing](https://github.com/tokio-rs/tracing) |
| 41 | tracing-logfmt | lib | Apache-2.0 | [github.com/EmbarkStudios/tracing-logfmt](https://github.com/EmbarkStudios/tracing-logfmt) |
| 42 | Codex | reference | Apache-2.0 | [github.com/openai/codex](https://github.com/openai/codex) |
| 43 | opencode-rune | reference | MIT | [github.com/anomalyco/opencode-rune](https://github.com/anomalyco/opencode-rune) |
| 44 | Theta | own | MIT | [github.com/Mentetiq/theta](https://github.com/Mentetiq/theta) |
| 45 | rustunnel | reference | AGPL-3.0 | [github.com/joaoh82/rustunnel](https://github.com/joaoh82/rustunnel) |
| 46 | RustonTun | own | MIT | [github.com/Mentetiq/rustontun](https://github.com/Mentetiq/rustontun) |
| 47 | Prism | app | MIT | [github.com/FortoGraphy/prism-download-manager](https://github.com/FortoGraphy/prism-download-manager) |
| 48 | ArtCraft | app | Apache-2.0 | [github.com/storytold/artcraft](https://github.com/storytold/artcraft) |
| 49 | FontCraft | suite | Apache-2.0 | [github.com/storytold/fontcraft](https://github.com/storytold/fontcraft) |
| 50 | PhotoCraft | suite | Apache-2.0 | [getartcraft.com/apps/photocraft](https://getartcraft.com/apps/photocraft) |
| 51 | VectorCraft | suite | Apache-2.0 | [getartcraft.com/apps/vectorcraft](https://getartcraft.com/apps/vectorcraft) |
| 52 | FilmCraft | suite | Apache-2.0 | [getartcraft.com/apps/filmcraft](https://getartcraft.com/apps/filmcraft) |
| 53 | LightCraft | suite | Apache-2.0 | [getartcraft.com/apps/lightcraft](https://getartcraft.com/apps/lightcraft) |
| 54 | PdfCraft | suite | Apache-2.0 | [getartcraft.com/apps/pdfcraft](https://getartcraft.com/apps/pdfcraft) |
| 55 | EffectCraft | suite | Apache-2.0 | [getartcraft.com/apps/effectcraft](https://getartcraft.com/apps/effectcraft) |
| 56 | DesignCraft | suite | Apache-2.0 | [getartcraft.com/apps/designcraft](https://getartcraft.com/apps/designcraft) |
| 57 | AniCraft | suite | Apache-2.0 | [getartcraft.com/apps/anicraft](https://getartcraft.com/apps/anicraft) |
| 58 | TextureCraft | suite | Apache-2.0 | [getartcraft.com/apps/texturecraft](https://getartcraft.com/apps/texturecraft) |
| 59 | MaterialCraft | suite | Apache-2.0 | [getartcraft.com/apps/materialcraft](https://getartcraft.com/apps/materialcraft) |
| 60 | WordCraft | suite | Apache-2.0 | [getartcraft.com/apps/wordcraft](https://getartcraft.com/apps/wordcraft) |
| 61 | GridCraft | suite | Apache-2.0 | [getartcraft.com/apps/gridcraft](https://getartcraft.com/apps/gridcraft) |
| 62 | DeckCraft | suite | Apache-2.0 | [getartcraft.com/apps/deckcraft](https://getartcraft.com/apps/deckcraft) |
| 63 | CADCraft | suite | Apache-2.0 | [getartcraft.com/apps/cadcraft](https://getartcraft.com/apps/cadcraft) |
| 64 | SoundCraft | suite | Apache-2.0 | [getartcraft.com/apps/soundcraft](https://getartcraft.com/apps/soundcraft) |
| 65 | FigCraft | suite | Apache-2.0 | [getartcraft.com/apps/figcraft](https://getartcraft.com/apps/figcraft) |
| 66 | Typst | app | Apache-2.0 | [github.com/typst/typst](https://github.com/typst/typst) |
| 67 | Clash Verge Rev | app | GPL-3.0 | [github.com/clash-verge-rev/clash-verge-rev](https://github.com/clash-verge-rev/clash-verge-rev) |
| 68 | yoinks | app | MIT | [github.com/pablostanley/yoinks](https://github.com/pablostanley/yoinks) |
| 69 | Welcome | own | MIT | [github.com/Mentetiq/rustonos-welcome](https://github.com/Mentetiq/rustonos-welcome) |
| 70 | rustic | app | Apache-2.0 | [github.com/rustic-rs/rustic](https://github.com/rustic-rs/rustic) |
| 71 | RustDesk | app | AGPL-3.0 | [github.com/rustdesk/rustdesk](https://github.com/rustdesk/rustdesk) |
| 72 | Odilia | app | MIT | [github.com/odilia-app/odilia](https://github.com/odilia-app/odilia) |
| 73 | Ferrokey | app | Apache-2.0 | [github.com/infinityabundance/ferrokey](https://github.com/infinityabundance/ferrokey) |

Notes:

- `kind` follows the catalog: `app`, `suite` (ArtCraft tools), `own` (our projects), `lib`, `reference`, `layer`, `server`.
- **"No license" entries are reference only** - we take ideas, not code.
- **Vaultwarden** is a sync server, not a desktop client. **PowerShell** and **Nix** are optional system layers. **Argus** is Windows-only and only an idea source for our Monitor.
- ArtCraft apps are published under Apache-2.0 on [getartcraft.com](https://getartcraft.com/apps).
- Some catalog projects have mixed or dual licenses (for example MIT/Apache-2.0); check the upstream repository for the exact file-level terms.

## 2. Web shell dependencies (npm)

Direct dependencies in `package.json`:

| Package | License |
|---|---|
| react, react-dom | MIT |
| vite, @vitejs/plugin-react, vite-plugin-singlefile | MIT |
| tailwindcss, @tailwindcss/vite | MIT |
| lucide-react | ISC |
| fflate | MIT |
| clsx | MIT |
| tailwind-merge | MIT |
| typescript | Apache-2.0 |
| @types/react, @types/react-dom, @types/node | MIT |

The complete transitive list is pinned in `package-lock.json`; every package ships its license inside `node_modules/<package>`.

## 3. Rust crates

Direct crates used by our workspace:

| Crate | License | Used by |
|---|---|---|
| leptos | MIT | Clock UI |
| wasm-bindgen, wasm-bindgen-futures, js-sys, web-sys | MIT OR Apache-2.0 | Clock UI |
| serde, serde_json | MIT OR Apache-2.0 | Clock core and UI |
| chrono, chrono-tz | MIT OR Apache-2.0 | Clock time zones and DST |

`rustonos-sysd` has **no external dependencies**. The full transitive graph (with versions and checksums) is in `Cargo.lock`; `cargo metadata` and each crate's `LICENSE` file give the exact terms.

## 4. Base operating system (disk image)

The alpha image is built from Debian 12 (bookworm), so it contains hundreds of packages:

- **Linux kernel 6.18.68** - GPL-2.0-only (source available from kernel.org; our config is in `kernel/`).
- **Debian packages** - each package carries its own license in `/usr/share/doc/<package>/copyright` inside the image; `dpkg-query -W` lists what is installed. Debian's `main` archive contains only free licenses.
- **Key components**: systemd (LGPL-2.1-or-later), Xorg (MIT), openbox (GPL-2.0-or-later), Chromium (BSD-3-Clause et al.), GRUB (GPL-3.0-or-later), Python 3 (PSF-2.0).
- **Fonts**: DejaVu (Bitstream Vera license), Noto Core/CJK (SIL Open Font License 1.1).

RustonOS is not affiliated with Debian or the Linux Foundation.

## 5. Icons, logos and artwork

- **Lucide** icons - ISC.
- **App logos and names** belong to their authors; copies in `public/settings/assets/logos/` come from the upstream repositories or websites and are used only to identify the app.
- **Our own assets** (Qwark, Clock, Welcome, Rustyard marks, the RustonOS crab, `docs/banner.svg`, `docs/footer.svg`) are part of the RustonOS project, (c) Mentetiq and Yaroslav Potevskoy.
- The wallpaper `public/sunset.jpg` is a RustonOS project asset.

## 6. Trademarks

All product names, logos and brands are property of their respective owners. RustonOS is an independent project and is not endorsed by or affiliated with any of them.

---

RustonOS alpha - MIT License, (c) 2026 Mentetiq and Yaroslav Potevskoy.
