<div align="center">
  <img src="docs/banner.svg" alt="RustonOS - a desktop OS with a Linux kernel and a Rust soul" width="100%" />
</div>

<div align="center">

![Linux 6.18](https://img.shields.io/badge/Linux-6.18.68%20LTS-FCC624?logo=linux&logoColor=black)
![Debian 12](https://img.shields.io/badge/Base-Debian%2012%20bookworm-A81D33?logo=debian&logoColor=white)
![React 19 + TypeScript](https://img.shields.io/badge/UI-React%2019%20%2B%20TypeScript-61DAFB?logo=react&logoColor=black)
![Rust services](https://img.shields.io/badge/Native%20services-Rust-DEA584?logo=rust&logoColor=white)
![73 apps](https://img.shields.io/badge/Apps-73%20in%20catalog-ff8a5c)
![11 languages](https://img.shields.io/badge/Languages-11-7ce0b0)
![Status alpha](https://img.shields.io/badge/Status-alpha-ffb37a)
![License MIT](https://img.shields.io/badge/License-MIT-4cc38a)

**A desktop operating system built on a Linux kernel we compile ourselves and a shell designed for speed.**

[Install](#install) · [Applications](#applications) · [Architecture](#architecture) · [Build from source](#build-from-source) · [Roadmap](#roadmap)

</div>

---

> [!WARNING]
> **This is only an alpha (`rustonos-alpha`).** Expect a lot of bugs, missing features and rough edges - many things simply do not work yet. There is no disk installer yet, the image targets virtual machines (QEMU and VirtualBox) or a USB stick, and data on the disk is not encrypted.
>
> **Test it in a virtual machine or on an old spare computer first** - do not put it on a machine you rely on. Comments about shortcomings, problems and ideas are very welcome: open an issue with the bug/feedback templates or write in the discussions.

## What is RustonOS?

RustonOS is a small desktop OS assembled from three layers that belong together:

- **A custom Linux kernel** (`kernel/`) - Linux 6.18.68 LTS for x86_64, configured from `tinyconfig` plus a hand-picked set of options: virtio, SATA/AHCI, VMSVGA, bochs DRM, USB HID, ext4, systemd-required primitives. No modules, no debug info, localversion `-rustonos`.
- **A bootable disk image** (`distro/`) - Debian 12 bookworm minbase, systemd, Xorg (fbdev), openbox and Chromium in kiosk mode, booted by GRUB on BIOS/MBR or UEFI on our kernel. Published as `rustonos-alpha.qcow2` (QEMU) and `rustonos-alpha.vdi` (VirtualBox).
- **The RustonOS shell** (`src/`) - a React 19 + TypeScript desktop (windows, dock, launcher, quick settings, lock screen) that runs inside the kiosk browser, with 11 UI languages and a real app catalog of 73 GitHub projects.

Around that shell run two local services: **`rustonos-sysd`**, a dependency-free Rust daemon that reads `/proc` and performs allowlisted power actions, and **`rustonos-appd`**, a loopback-only installer API over the embedded app catalog.

Everything third-party keeps its upstream name, logo and license. Only RustonOS system components carry our own names: **Settings**, **Rustyfiles**, **Rustyard**, **Welcome**, **Qwark**, **Clock**, **Theta**, **RustonTun**.

The current build is called **`rustonos-alpha`**: RustonOS is alpha-only right now, so the disk images, the CI artifact and the VM use that name.

## Screenshots

| Desktop | Launcher |
|---|---|
| ![RustonOS desktop](distro/screenshot-desktop.png) | ![RustonOS launcher](distro/screenshot-launcher.png) |

| Notifications | Notification centre |
|---|---|
| ![Notification](distro/screenshot-notifications.png) | ![Notification centre](distro/screenshot-notification-center.png) |

![First boot: Welcome](distro/screenshot-alpha.png)

<details>
<summary><b>All 73 app logos</b></summary>

![App logos](distro/logos-sheet.png)

</details>

## Highlights

| | |
|---|---|
| **Kernel first** | We build and boot our own `6.18.68-rustonos` kernel; the distro runs on it, not on a stock Debian kernel. |
| **One catalog, no bloat** | 73 apps from GitHub are catalogued; nothing third-party is preinstalled. You pick in Welcome or Rustyard. |
| **Locked core** | Settings, rustyfiles and Rustyard are always installed and cannot be disabled or removed. |
| **Upstream identity** | Every GitHub app keeps its own name and logo; the catalog records the exact URL and license. |
| **Rust where it matters** | The system daemon, the Clock app and Settings are Rust (native or WebAssembly); the shell is fast React with memoized contexts. |
| **Multi-language** | 11 locales: English, Russian, German, French, Spanish, Portuguese (Brazil), Polish, Turkish, Chinese (Simplified), Japanese and Arabic (RTL). |
| **Honest security** | Loopback-only APIs with Host/Origin checks, an allowlist instead of a command string, locked root and no default passwords. |

## Install

RustonOS alpha is a **disk image**, not an ISO. The first step is always the same: download the image from GitHub Actions. After that, pick one of the ways below to run it.

### Step 0 - download the image

1. Open the Distro workflow: https://github.com/Mentetiq/RustonOS/actions/workflows/distro.yml
2. Open the latest run with a green check mark.
3. Scroll to the bottom, to **Artifacts**.
4. Download `rustonos-alpha`.
5. Unzip it. You will get:
   - `rustonos-alpha.qcow2` - for QEMU or a USB stick
   - `rustonos-alpha.vdi` - for VirtualBox
   - `SHA256SUMS` and `BUILD-INFO`
6. Put the files in `distro/out/` (create that folder if it does not exist). The bundled scripts expect `distro/out/rustonos-alpha.qcow2` or `distro/out/rustonos-alpha.vdi`.

If you prefer the command line and have `gh` installed:

```bash
gh run download <RUN_ID> -n rustonos-alpha -D distro/out
```

### Option A - QEMU (recommended)

1. Install QEMU:
   - **Windows:** download from https://qemu.weilnetz.de/ and extract it to `%LOCALAPPDATA%\\tools\\qemu`, or set `QEMU_EXE` to `qemu-system-x86_64.exe`.
   - **Linux:** install the `qemu-system-x86` package.
   - **macOS:** install QEMU, for example with Homebrew.
2. Make sure `distro/out/rustonos-alpha.qcow2` exists.
3. Run:
   - **Windows:** double-click `distro\\run-vm.cmd`, or in PowerShell:
     ```powershell
     .\\distro\\run-vm.ps1
     # force software emulation:
     .\\distro\\run-vm.ps1 -Tcg -MemoryMB 4096 -Cpus 4
     ```
   - **Linux/macOS/manual:**
     ```bash
     qemu-system-x86_64 \
       -m 3072 -smp 2 -vga std \
       -drive file=distro/out/rustonos-alpha.qcow2,format=qcow2,if=virtio \
       -netdev user,id=n0 -device virtio-net-pci,netdev=n0
     ```

The launcher tries WHPX hardware acceleration first and falls back to TCG automatically. Under TCG software emulation the desktop appears after about 2.5-4 minutes; with acceleration it is much faster.

### Option B - VirtualBox

1. Install Oracle VirtualBox. `VBoxManage` must be in `PATH` or in `%ProgramFiles%\Oracle\VirtualBox`.
2. Make sure `distro/out/rustonos-alpha.vdi` exists.
3. Run:
   - **Windows:** double-click `distro\run-vbox.cmd`, or in PowerShell:
     ```powershell
     .\distro\run-vbox.ps1
     # or:
     .\distro\run-vbox.ps1 -MemoryMB 4096 -Cpus 4 -Recreate
     ```
   - **Manual:**

```bash
VBoxManage createvm --name rustonos-alpha --ostype Debian_64 --register
VBoxManage modifyvm rustonos-alpha --memory 2048 --cpus 2 --vram 64 \
  --graphicscontroller vmsvga --boot1 disk --nic1 nat
VBoxManage storagectl rustonos-alpha --name SATA --add sata --controller IntelAhci --portcount 1 --bootable on
VBoxManage storageattach rustonos-alpha --storagectl SATA --port 0 --device 0 --type hdd --medium distro/out/rustonos-alpha.vdi
VBoxManage startvm rustonos-alpha --type gui
```

### Option C - bootable USB stick

You need `rustonos-alpha.qcow2`, `qemu-img` from QEMU, and an 8 GB+ USB stick. **Everything on the stick is erased.**

1. Convert the disk image to raw:
   ```bash
   qemu-img convert -f qcow2 -O raw distro/out/rustonos-alpha.qcow2 rustonos-alpha.img
   ```
2. Write it to the stick:
   - **Windows:** use [Rufus](https://rufus.ie), select the `.img`, then choose **DD image mode** (not ISO mode); or use [balenaEtcher](https://etcher.balena.io).
   - **Linux/macOS:** check the device name first with `lsblk`, then:
     ```bash
     sudo dd if=rustonos-alpha.img of=/dev/sdX bs=4M status=progress conv=fsync
     ```
3. Boot the PC from the stick. Both Legacy/BIOS and UEFI work; pick the stick in the boot menu.
4. Shut down from the power menu (**Shut down**) or run `sudo poweroff` in a terminal.

There is no installer yet: the system runs from the stick and keeps changes on it. On real hardware, the kernel drivers decide what works.

### Option D - run the shell in a browser

```bash
npm ci
npm run dev
```

Open the URL Vite prints. This is the full desktop shell; native services are simulated and power actions show a hint instead of acting.

### First boot

1. GRUB starts RustonOS automatically (BIOS/MBR or UEFI).
2. The `ruston` user is logged in on `tty1` and Chromium opens the shell full-screen.
3. The **Welcome** wizard asks for language, apps and theme. Settings, Rustyfiles and Rustyard are locked to always install.
4. Nothing is written to the disk until you press **Enter RustonOS**.

There is no shipped password: the desktop user gets a random one per build (`RUSTONOS_RUSTON_PASSWORD` overrides it) and `root` is locked. Serial console login is available for debugging with that password.

## Applications

The catalog lives in [`apps/catalog.json`](apps/catalog.json) and is documented in [`APPS.md`](APPS.md). All 73 entries keep their exact upstream URL.

| Kind | Count | Examples |
|---|---|---|
| Desktop apps | 30 | Firefox, WezTerm, Zed, RSCode, Lapce, Ruffle, Pixelorama, Skykeep, kalker, clipcat, apexshot, Prism, Typst, RustDesk |
| ArtCraft suite | 17 | PhotoCraft, VectorCraft, FilmCraft, WordCraft, GridCraft, DeckCraft, CADCraft, SoundCraft, FigCraft, ... |
| Our projects | 7 | Qwark, Theta, RustonTun, Settings, Clock, Rustyard, Welcome |
| Libraries / engines | 9 | crossterm, tokimo archiver, lsblk-rs, blkid, tracing, tracing-logfmt, self_update, update-informer, systemd-boot-conf |
| References only | 7 | Argus, libmic-rs, File Converter, atomic-rollback, Codex, opencode-rune, rustunnel |
| System layers & servers | 3 | PowerShell, Nix, Vaultwarden |

- **54 apps** are selectable in the shell (apps, ArtCraft tools and our own projects).
- **45 entries** have an automated install recipe (`apt`, `cargo` or `rustyard`) served by `rustonos-appd`.
- **Libraries, references and servers** are marked as such and never installed as windows.
- The Store tab **"RustonOS list · 73"** shows every entry with search, category filters, install status and an install / remove button when the local service is available.
- The Store tab **"Updates"** lists available Debian package updates, can refresh the package lists or upgrade everything, and shows the job log. The shell checks for updates in the background and announces them with a notification, a bell entry and a badge in quick settings.
- **Notifications** work like Windows toasts in our own style: glass cards in the corner with the app icon, app name, time, title, message, optional action buttons and a countdown bar (hover pauses it). Categories have their own behaviour and sound - messages get a soft ping, calls stay on screen with **Answer / Decline** and a looping ringtone, alarms keep ringing with a dismiss/open action, downloads and errors get their own cues. Up to three stack at once, the bell keeps the history with category filters, per-item dismiss, "clear all", a notification-sound toggle and preview buttons for message/call/alarm. All sounds are **synthesised with Web Audio** (no audio files) at the current shell volume and respect do-not-disturb.

## Architecture

```mermaid
flowchart TB
  subgraph K["Kernel - Linux 6.18.68-rustonos"]
    KERNEL["tinyconfig + virtio-blk/net<br/>SATA/AHCI, VMSVGA, bochs DRM<br/>USB HID, ext4, namespaces, seccomp"]
  end
  subgraph U["Userspace - Debian 12 bookworm"]
    INIT["systemd"]
    XORG["Xorg (fbdev) + openbox"]
    CHROME["Chromium kiosk"]
    WEB["rustonos-web<br/>static server :8080"]
    APPD["rustonos-appd<br/>catalog + installer :8081"]
    SYSD["rustonos-sysd<br/>Rust metrics + power :8082"]
  end
  subgraph S["RustonOS shell - React 19 + TypeScript"]
    DESK["Desktop, dock, launcher, windows"]
    CAT["73-app catalog UI"]
    CLOCK["Clock - Rust / Leptos WASM"]
    SET["Settings - Ruston-Settings WASM"]
  end
  KERNEL --> INIT
  INIT --> XORG --> CHROME
  WEB --> CHROME
  CHROME --> DESK
  DESK --> CAT --> APPD
  DESK --> SYSD
  DESK --> CLOCK
  DESK --> SET
```

More detail - boot flow, services, the catalog pipeline, the security model and performance decisions - is in [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md).

### The Rust layer

| Component | Where | What it does |
|---|---|---|
| `rustonos-sysd` | `crates/sysd` | Dependency-free native daemon. Parses `/proc` (CPU, memory, load, processes, uptime) and exposes `GET /api/system`; `POST /api/power` accepts only `reboot`, `poweroff` or `lock`. |
| `rustonos-clock-core` | `crates/clock-core` | Pure Rust Clock engine: timer, stopwatch, alarms, time zones and DST, unit tested. |
| `rustonos-clock-app` | `crates/clock-app` | Leptos UI for Clock, compiled to WebAssembly, plus its runtime (scheduler, localStorage, Web Audio, 11 languages). |
| `rustonos-appd` | `distro/rootfs-overlay/opt/rustonos/appd.py` | Small stdlib Python service that validates catalog recipes and runs `apt`, `cargo` or `rustyard` jobs with a log. |

## Performance

RustonOS aims to be one of the fastest small desktops, and speed is treated as an engineering constraint, not a slogan:

- **A minimal kernel**: built from `tinyconfig` with only what the system needs - no modules, no debug info, no unused drivers.
- **A tiny native daemon**: `rustonos-sysd` has zero external crates and reads metrics straight from `/proc`.
- **A lean shell**: the clock tick lives in its own React context (`src/now.ts`), so a once-a-second update re-renders only the clock and calendar; the system context is memoized; heavy app windows do not re-render when other windows move.
- **Single-file web build**: Vite inlines the shell into one `index.html`, served from localhost.
- **No preinstalled bloat**: the image ships the system, not 73 apps.

## Security

- `rustonos-appd` and `rustonos-sysd` bind to `127.0.0.1` only, validate the `Host` header and allow CORS solely for the local shell origins.
- Install and launch requests carry an **app id**, never a command. `appd` maps ids to allowlisted recipes and binaries; `sysd` maps power requests to three fixed actions.
- No default passwords: `root` is locked, `ruston` gets a random per-build password.
- Chromium runs with its sandbox enabled (the kernel is built with `CONFIG_USER_NS=y`).
- Known limits: no disk encryption, no signed updates, no UEFI secure boot yet.

See [`SECURITY.md`](SECURITY.md) for reporting a vulnerability.

## Build from source

Requirements:

| Tool | Needed for |
|---|---|
| Linux, root, loop devices | building the disk image (or use GitHub Actions) |
| `mmdebstrap`, `debootstrap` deps, `grub-pc-bin`, `qemu-utils` | distro image |
| Node.js 22.12+ | the shell and docs |
| Rust stable + `wasm32-unknown-unknown` + `wasm-pack` | rebuilding Clock (optional - generated WASM is committed) |
| QEMU | running the image |

```bash
# 1. Kernel (Linux host or WSL): -> kernel/out/bzImage
bash kernel/build.sh

# 2. Shell -> dist/
npm ci
npm run build

# 3. Disk image (root): -> distro/out/rustonos-alpha.{qcow2,vdi}
sudo -E bash distro/build.sh
```

The GitHub Actions workflows do the same: **Kernel** builds the kernel, **Distro** downloads the latest kernel artifact and builds both disk images. Detailed instructions live in [`docs/BUILDING.md`](docs/BUILDING.md), [`kernel/README.md`](kernel/README.md) and [`distro/README.md`](distro/README.md).

## Repository layout

```text
RustonOS/
├─ kernel/            Linux 6.18.68 build: config, initramfs, workflow
├─ distro/            Debian-based disk image, rootfs overlay, VM launchers
├─ crates/
│  ├─ clock-core/     pure Rust Clock engine (+ tests)
│  ├─ clock-app/      Leptos UI, compiled to WebAssembly
│  └─ sysd/           native Rust system daemon (metrics + power)
├─ apps/
│  └─ catalog.json    single source of truth: 73 apps, URLs, licenses, recipes
├─ src/               the RustonOS shell (React + TypeScript, 11 locales)
├─ public/            wallpapers, app logos, embedded Settings build
├─ docs/              banners, architecture and build docs
├─ scripts/           i18n check, Clock WASM build
└─ .github/workflows/ kernel.yml, distro.yml
```

## CI

| Workflow | Trigger | Output |
|---|---|---|
| **Checks** | every push and pull request | typecheck, strict i18n check, shell build, Rust unit tests |
| **Kernel** | push touching `kernel/`, or manual | `rustonos-kernel`: `bzImage`, initramfs, config, System.map, checksums |
| **Distro** | manual | `rustonos-alpha`: `rustonos-alpha.qcow2`, `rustonos-alpha.vdi`, `SHA256SUMS`, `BUILD-INFO` - after a BIOS **and** UEFI boot smoke test |

All run on `ubuntu-24.04`. The Distro workflow picks the latest successful Kernel artifact, which is why a kernel change is released by running Distro afterwards.

## Help test the alpha

`rustonos-alpha` is the only release we have, and it needs testers more than features. If you can boot a VM, you can help.

1. **Get the image** - download `rustonos-alpha.qcow2` or `rustonos-alpha.vdi` from the latest **Distro** artifact.
2. **Boot it** - QEMU or VirtualBox (see [Install](#install)); 2 GB RAM is enough, 4 GB is smoother.
3. **Walk the checklist** - Welcome, languages (all 11), dock, launcher, every core app, Rustyard, a power action, a reboot. The full list is in [`docs/ALPHA-TESTING.md`](docs/ALPHA-TESTING.md).
4. **Report what broke** - open an issue with the **Bug report** template: what you did, what you expected, what happened, a screenshot and `BUILD-INFO`.

Even "it booted fine on my machine" is useful - use the **Alpha feedback** template. Honest works / doesn't-work lists are exactly what makes an alpha worth testing.

## Roadmap

RustonOS is an alpha, not a finished OS. This is the honest state of each piece - no dates are promised.

### Working in `rustonos-alpha`

- [x] Custom Linux kernel (`6.18.68-rustonos`) with a bootable test initramfs
- [x] Bootable Debian-based disk image with the RustonOS shell (BIOS/MBR and UEFI)
- [x] QEMU and VirtualBox images (`qcow2`, `vdi`), SATA/AHCI and VMSVGA support
- [x] 73-app GitHub catalog with local install / launch services
- [x] Native Rust system daemon (`rustonos-sysd`) and the WASM Clock
- [x] Update checks, update notifications and a general notification centre
- [x] Bootable USB instructions, NVMe / Intel / Realtek NIC / USB-storage drivers in the kernel

### Next

- [ ] Disk installer (partition a disk and copy the running system onto it)
- [x] UEFI boot (EFI system partition + GRUB EFI), verified by a CI boot smoke test
- [ ] Real package installation from Rustyard inside the image (needs the Rustyard CLI on the image)

### Long term

- [ ] Rust compositor and WebKitGTK shell host (replace Xorg + Chromium kiosk)
- [ ] Signed updates, rollback and disk encryption
- [ ] Wi-Fi firmware, NVIDIA and other hardware-specific drivers
- [ ] Full localization review by native speakers

Everything in "Next" and "Long term" is real work that has not been done yet. If you want to help with one of them, open an issue first.

## Contributing

Issues and pull requests are welcome. Read [`CONTRIBUTING.md`](CONTRIBUTING.md) first - it covers the code style, the i18n workflow and how to test changes. The short version:

```bash
npm ci
npx tsc --noEmit
npm run check:i18n -- --strict
npm run build
cargo test -p rustonos-clock-core -p rustonos-sysd
```

## License and credits

Our own code in this repository is released under the **MIT License**, © 2026 **Mentetiq** and **Yaroslav Potevskoy** - see [`LICENSE`](LICENSE). Third-party applications in the catalog keep their own licenses (MIT, Apache-2.0, MPL-2.0, GPL-3.0, AGPL-3.0, ...) and are not bundled with RustonOS: they are installed separately from their upstream sources. Every third-party component, dependency and attribution is listed in [`THIRD-PARTY-NOTICES.md`](THIRD-PARTY-NOTICES.md).

Built with [Linux](https://kernel.org), [Debian](https://debian.org), [React](https://react.dev), [Vite](https://vite.dev), [Tailwind CSS](https://tailwindcss.com), [Leptos](https://leptos.dev), [wasm-bindgen](https://github.com/rustwasm/wasm-bindgen), [chrono-tz](https://github.com/chronotope/chrono-tz), [Lucide](https://lucide.dev) and [Rustyard](https://rustyard.store).

App names and logos belong to their respective authors. The browser implementations of Argus, Prism and rustyfiles in RustonOS are independent web implementations, not official builds.

<div align="center">
  <img src="docs/footer.svg" alt="Fast. Native. Intelligent." width="100%" />
</div>
