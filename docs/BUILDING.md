# Building RustonOS

Everything can be built locally, but the disk image needs Linux with root and loop devices - GitHub Actions does it in the **Distro** workflow.

## What you need

| Tool | Version | For |
|---|---|---|
| Linux (or WSL2) with root | - | disk image only |
| `mmdebstrap` + Debian keyring | Debian 12 | rootfs |
| `grub-pc-bin`, `grub2-common`, `fdisk`, `e2fsprogs`, `util-linux`, `qemu-utils` | - | image |
| Node.js | 22.12+ | shell |
| Rust stable | 1.85+ | Clock, sysd |
| `wasm32-unknown-unknown` + `wasm-pack` | - | rebuilding Clock only |
| QEMU / VirtualBox | - | running the image |

## 1. Kernel

```bash
bash kernel/build.sh
```

Downloads and verifies the Linux 6.18.68 tarball, merges `kernel/configs/rustonos-qemu.config` over `tinyconfig`, and builds `bzImage`. Output in `kernel/out/` (not committed). Runs on Linux, WSL or macOS with GNU tools.

## 2. Shell

```bash
npm ci
npm run build        # -> dist/index.html (single file)
npm run dev          # live development
```

Type check and i18n check:

```bash
npx tsc --noEmit
npm run check:i18n -- --strict
```

## 3. Disk image

Needs `kernel/out/bzImage` and `dist/` first:

```bash
sudo -E bash distro/build.sh
```

This creates `distro/out/rustonos-alpha.qcow2` and `rustonos-alpha.vdi` plus checksums and `BUILD-INFO`. Useful environment variables: `RUSTONOS_RUSTON_PASSWORD`, `IMG_SIZE`, `DEBIAN_MIRROR`, `RUSTONOS_SYSD` (path to a prebuilt Linux binary of `rustonos-sysd`).

## Native Rust daemon

On Linux, the Distro workflow builds it automatically:

```bash
cargo build --release -p rustonos-sysd
```

The binary is installed to `/opt/rustonos/rustonos-sysd` and started by `rustonos-sysd.service`. If it is missing, the unit is skipped and the shell falls back to browser metrics.

Tests:

```bash
cargo test -p rustonos-clock-core
cargo test -p rustonos-sysd
```

## Rebuilding Clock (optional)

The generated WASM is committed under `src/clock-wasm/`, so a normal build does not need Rust. To rebuild it:

```bash
rustup target add wasm32-unknown-unknown
npm run build:clock            # release + wasm-opt
npm run build:clock -- --no-opt
```

## Running the image

QEMU:

```bash
qemu-system-x86_64 -m 3072 -smp 2 -vga std \
  -drive file=distro/out/rustonos-alpha.qcow2,format=qcow2,if=virtio \
  -netdev user,id=n0 -device virtio-net-pci,netdev=n0
```

Windows launchers: `distro/run-vm.cmd` (QEMU, WHPX with TCG fallback) and `distro/run-vbox.cmd` (VirtualBox, VDI/SATA/VMSVGA).

## CI

- **Checks** (`checks.yml`) - on every push/PR: `tsc --noEmit`, strict i18n check, shell build, `cargo test -p rustonos-clock-core -p rustonos-sysd`.
- **Kernel** (`kernel.yml`) - builds the kernel on `ubuntu-24.04`, uploads `rustonos-kernel`.
- **Distro** (`distro.yml`) - manual; downloads the latest kernel artifact, builds the shell and both disk images, uploads `rustonos-alpha`.

A kernel change is not in the distro until the Distro workflow runs again.
