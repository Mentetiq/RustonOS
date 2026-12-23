# RustonOS kernel (Linux, minimal configuration)

This directory contains everything needed to build the RustonOS kernel: the Linux version, a minimal configuration for x86_64, a test initramfs, and the GitHub Actions workflow that produces the artifacts. The build output is the base of the whole OS - the bootable kernel that the RustonOS shell and the distro run on.

- **Kernel source:** Linux 6.18.68 LTS (pinned in `kernel/version`, tarball SHA-256 verified during build).
- **Configuration:** `kernel/configs/rustonos-qemu.config` is merged over `tinyconfig`: serial console `ttyS0`, initramfs, ELF/script, proc/sysfs/devtmpfs, ACPI poweroff, EFI (stub), PCI + virtio (blk, net, console), ext4, basic IPv4 networking, SATA/AHCI, SCSI and NVMe, bochs/virtio/vmwgfx/vboxvideo DRM, VESA framebuffer, USB HID and storage, Intel/Realtek NICs. Everything else stays off.
- **Localversion:** `-rustonos`, so the release string is `6.18.68-rustonos`.
- **Initramfs:** a static `/init` written in C (`kernel/init/init.c`) mounts `/proc`, `/sys`, `/dev`, prints kernel and uptime information, then powers the machine off. This is a build check, not a userland.

## Build

Anywhere with Linux tooling (Linux, WSL, or macOS with GNU tools):

```bash
bash kernel/build.sh
```

Or use `.github/workflows/kernel.yml` (GitHub Actions, `ubuntu-24.04`): it runs on manual dispatch or on a push that touches `kernel/`. The workflow uploads the artifact `rustonos-kernel`.

You need: `build-essential bc bison flex libssl-dev libelf-dev cpio xz-utils gcc curl`.

## Artifacts (`kernel/out/`, not committed)

| File | What it is |
|---|---|
| `bzImage` | compressed x86_64 kernel image |
| `initramfs.cpio.gz` | minimal test initramfs with `/init` |
| `config` | the final kernel `.config` |
| `System.map` | kernel symbol table |
| `SHA256SUMS` | artifact checksums |
| `BUILD-INFO` | version, `kernelrelease`, compiler, build time |

## Boot test in QEMU (optional)

```bash
qemu-system-x86_64 \
  -m 1024 -smp 2 \
  -kernel kernel/out/bzImage \
  -initrd kernel/out/initramfs.cpio.gz \
  -append "console=ttyS0,115200 rdinit=/init panic=-1" \
  -nographic -no-reboot
```

What you should see: kernel messages on the serial console, the line `[RustonOS] init: kernel 6.18.68-rustonos ...`, then `minimal initramfs works, powering off`, after which QEMU exits.

## Limitations

- No userland in the initramfs (busybox, utilities, shell) - only the test `/init`.
- The RustonOS shell is not part of the initramfs; it runs in the distro image.
- No installer, ISO or UEFI yet.
- Kernel builds need a Linux toolchain: on Windows use WSL, or let GitHub Actions compile it.
