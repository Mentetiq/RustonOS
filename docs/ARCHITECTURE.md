# Architecture

RustonOS is deliberately small: a kernel we build, a Debian userspace, a web shell, and two local services. This document explains how the pieces fit together and where each decision lives in the repository.

## Layers

```mermaid
flowchart TB
  subgraph L0["1. Kernel"]
    K["Linux 6.18.68-rustonos<br/>kernel/configs/rustonos-qemu.config"]
  end
  subgraph L1["2. Userspace"]
    S["systemd"]
    X["Xorg fbdev + openbox"]
    C["Chromium kiosk"]
    W["rustonos-web :8080"]
    A["rustonos-appd :8081"]
    Y["rustonos-sysd :8082 (Rust)"]
  end
  subgraph L2["3. Shell"]
    UI["React 19 + TypeScript<br/>src/App.tsx"]
    CAT["Catalog UI<br/>src/appCatalog.ts, src/upstreamCatalog.tsx"]
    CLK["Clock WASM<br/>src/clock-wasm"]
    SET["Settings iframe<br/>public/settings"]
  end
  K --> S
  S --> X --> C
  W --> C
  C --> UI
  UI --> CAT --> A
  UI --> Y
  UI --> CLK
  UI --> SET
```

## Boot flow

1. **GRUB (BIOS/MBR)** reads `/boot/grub/grub.cfg` and loads `vmlinuz-6.18.68-rustonos` with `root=PARTUUID=<disk>-01 rw rootfstype=ext4 rootwait console=tty0 console=ttyS0,115200`. PARTUUID is used because a kernel without an initramfs cannot resolve a filesystem UUID.
2. **The kernel** mounts the ext4 root directly - ext4, virtio-blk and AHCI/SATA are built in, so no initramfs is needed.
3. **systemd** starts `rustonos-web`, `rustonos-appd` and (when the Rust binary is present) `rustonos-sysd`.
4. **getty autologin** as `ruston` on `tty1`, `.bash_profile` runs `startx /opt/rustonos/session.sh`.
5. **Xorg + openbox** start, then Chromium opens `http://127.0.0.1:8080/` in kiosk mode.
6. **The shell** loads, the Welcome wizard runs on first launch, and the desktop appears.

## Components

### Kernel (`kernel/`)

- Source: Linux 6.18.68 LTS, tarball pinned by `kernel/version` and verified with SHA-256.
- Config: `tinyconfig` + `kernel/configs/rustonos-qemu.config`, merged with `merge_config.sh`, then `olddefconfig`.
- Enabled for the distro: virtio-blk/net/console, SATA/AHCI + SCSI, bochs/virtio/vmwgfx DRM, VESA framebuffer, USB HID, ext4, network namespaces, user namespaces, seccomp.
- No loadable modules and no debug info.
- Output: `bzImage`, a test initramfs, `config`, `System.map`, `SHA256SUMS`, `BUILD-INFO`.

### Disk image (`distro/`)

- Base: Debian 12 bookworm minbase via `mmdebstrap`.
- Packages: systemd, Xorg (fbdev driver), openbox, Chromium, Python 3, fonts (DejaVu, Noto Core/CJK), networking tools.
- `distro/build.sh` creates a 4 GB MBR disk, one ext4 partition, copies the rootfs, installs GRUB and converts the raw image to `qcow2` and `vdi`.
- Rootfs overlay: `distro/rootfs-overlay/` - systemd units, Xorg config, `.bash_profile`, session script, `appd.py`, `rustonos-apps` CLI.

### Local services

| Service | Port | Implementation | Endpoints |
|---|---|---|---|
| `rustonos-web` | 8080 | `python3 -m http.server` | the built shell (`/opt/rustonos`) |
| `rustonos-appd` | 8081 | `distro/rootfs-overlay/opt/rustonos/appd.py` (stdlib only) | `GET /api/health`, `/api/apps`, `/api/status`, `/api/updates`, `/api/jobs/<id>`; `POST /api/install`, `/api/remove`, `/api/launch`, `/api/updates/refresh`, `/api/upgrade` |
| `rustonos-sysd` | 8082 | `crates/sysd` (Rust, no crates) | `GET /api/health`, `/api/system`; `POST /api/power` |

Both services bind to `127.0.0.1`, require a loopback `Host`, reject foreign `Origin`s and answer CORS preflight only for the local shell origins.

### Updates

`GET /api/updates` parses `apt list --upgradable` (cached for an hour) and returns the packages, the catalog version and the installed Rustyard-managed apps. The shell polls it (every six hours in `App.tsx`, every ten minutes in the Store) and raises a toast, a bell entry and a quick-settings badge when packages are waiting. `POST /api/updates/refresh` runs `apt-get update`; `POST /api/upgrade` runs `apt-get -y upgrade` - both as background jobs with a log at `GET /api/jobs/<id>`. No client input reaches the command line. Rustyard-managed apps are updated by Rustyard itself, not by this service.

### Shell (`src/`)

- `App.tsx` - window manager, desktops, dock, launcher, panels, lock screen, hotkeys, session state.
- `appCatalog.ts` - bridges `apps/catalog.json` to the UI: core apps, selectable apps, presets, categories.
- `icons.tsx` - app names and logos (`public/settings/assets/logos`).
- `settings.ts` - `rustic-options` schema, defaults and validation of persisted settings.
- `upstreamCatalog.tsx` - the 73-app list inside Rustyard with install/remove.
- `system.tsx` - client for `rustonos-sysd` (`useSystemInfo`, `powerAction`).
- `now.ts` - separate clock context so a per-second tick does not re-render every window.
- `sound.ts` - Web Audio synthesis: the soft notification chime (no audio assets), unlocked on the first user gesture.
- `i18n/` - locale registry, provider, dictionaries and `Intl` formatting for 11 languages.
- `clock/` and `clock-wasm/` - React adapter and the generated Rust/Leptos WebAssembly.
- `onboarding/` - the Welcome wizard with a live desktop preview.

### App catalog pipeline

```text
apps/catalog.json                      73 entries: n, id, name, url, category,
        │                              license, kind, recipe, cmd, note
        ├─► src/appCatalog.ts          UI catalog: core ids, selectable kinds, presets
        │        └─► App.tsx / Welcome / icons
        ├─► distro/build.sh            copied to /opt/rustonos/catalog.json
        │        └─► rustonos-appd     validates recipes, runs jobs
        └─► src/upstreamCatalog.tsx    Store tab "RustonOS list · 73"
```

`kind` separates real windows from libraries, servers and references, so a library is never offered as an app. `recipe` is one of `apt`, `cargo` or `rustyard` with a package list or id - never a free-form command.

## Security model

- **No command injection surface**: clients send ids; the server maps ids to allowlisted recipes/binaries (`LAUNCH` in `appd.py`).
- **Loopback only** plus `Host` validation (DNS-rebinding protection) and an Origin allowlist.
- **No default credentials**: root locked, per-build random password for `ruston`.
- **Chromium sandbox** enabled (needs `CONFIG_USER_NS=y` in the kernel).
- **Hardening** for `rustonos-sysd.service`: `NoNewPrivileges`, `ProtectSystem=strict`, `ProtectHome`, `RestrictAddressFamilies`.

## Performance decisions

| Decision | Why |
|---|---|
| `tinyconfig` kernel | smallest possible image, fewer drivers probing at boot |
| No initramfs | ext4/virtio/AHCI are built in; one less userspace stage |
| Zero-dependency Rust daemon | 280 KB binary, no async runtime needed for a `/proc` read |
| Memoized React system context | window drags do not re-render unrelated apps |
| Separate clock context | one re-render per second instead of one per app |
| Single-file shell build | no request waterfall in the kiosk browser |
| No preinstalled third-party apps | the disk stays small and the first boot is fast |
