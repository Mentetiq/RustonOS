# RustonOS alpha - the distribution (QEMU and VirtualBox images)

The first alpha disk image of RustonOS: it boots through GRUB (BIOS/MBR or UEFI), starts our `6.18.68-rustonos` kernel and automatically opens the **RustonOS web shell** (the built `dist/` from the repository root) full screen - the same look as the HTML prototype: wallpaper, top bar, dock, Qwark, Rustyard Store and the rest of the apps.

![RustonOS alpha desktop](screenshot-desktop.png)

The image is verified by booting in QEMU (TCG, without KVM/WHPX): kernel `6.18.68-rustonos`, Xorg (fbdev), openbox and Chromium kiosk start automatically and the RustonOS desktop appears at 1280x800. Under TCG software emulation the path to a usable desktop takes ~2.5-3.5 minutes; on real hardware or with acceleration it is much faster.

## What is inside

- **Kernel:** `kernel/out/bzImage` (Linux 6.18.68-rustonos; DRM bochs/virtio-gpu/vmwgfx, framebuffer + vesafb, VT, evdev, virtio-blk/net, SATA/AHCI, SCSI, USB HID, ext4, the systemd minimum).
- **Base:** Debian 12 bookworm (`minbase`), systemd, systemd-networkd (DHCP on QEMU user-net or VirtualBox NAT).
- **Graphics:** Xorg (fbdev driver through `/dev/fb0` from bochs-drm), openbox, Chromium in kiosk mode.
- **Shell:** `/opt/rustonos` is served by a local `python3 -m http.server` on `127.0.0.1:8080` (`rustonos-web.service`); Chromium opens `http://127.0.0.1:8080/` in kiosk mode.
- **Services:** `rustonos-appd.service` - the 73-app installer and update API on `127.0.0.1:8081` (`/api/install`, `/api/remove`, `/api/launch`, `/api/updates`, `/api/updates/refresh`, `/api/upgrade`); `rustonos-sysd.service` - the native Rust daemon (`/opt/rustonos/rustonos-sysd`, built in CI with `cargo build --release -p rustonos-sysd`) on `127.0.0.1:8082`: `/proc` metrics and power actions. If the binary is not provided in a local build, the sysd unit is skipped.
- **Autostart:** autologin `ruston` on `tty1` -> `startx /opt/rustonos/session.sh`. The `ruston` password is random per build (override with `RUSTONOS_RUSTON_PASSWORD`), `root` is locked; the serial console does not autologin.
- **Bootloader:** GRUB (i386-pc) in the MBR; partition 1 (ext4, label `rustonos-root`) is the root; `grub.cfg` uses `root=PARTUUID=...` (a kernel without an initramfs cannot resolve `root=UUID=`), so the image boots from both virtio-blk (QEMU) and SATA/AHCI (VirtualBox).
- No initramfs is needed: ext4, virtio-blk and AHCI/SATA are built into the kernel.

## Build

Manually (Linux with root and loop devices; in CI the **Distro** GitHub Actions workflow):

```bash
# needs: mmdebstrap debian-archive-keyring fdisk e2fsprogs util-linux grub-pc-bin grub2-common qemu-utils zip
npm ci && npm run build
bash kernel/build.sh          # or take kernel/out/bzImage from the Kernel artifact
sudo -E bash distro/build.sh
```

Result in `distro/out/` (not committed):

| File | What it is |
|---|---|
| `rustonos-alpha.qcow2` | the disk image for QEMU (BIOS) |
| `rustonos-alpha.vdi` | the same disk in VirtualBox format |
| `SHA256SUMS` | image checksums |
| `BUILD-INFO` | kernel version, base, build time |

## Running in VirtualBox

1. Install Oracle VirtualBox (`VBoxManage` must be in `PATH` or in `%ProgramFiles%\Oracle\VirtualBox`).
2. Get `distro\out\rustonos-alpha.vdi` (the `rustonos-alpha` artifact from CI, or built by `distro/build.sh`).
3. Run `distro\run-vbox.cmd` or `.\distro\run-vbox.ps1` - it creates the VM `rustonos-alpha` (BIOS, 2048 MB RAM, 2 CPUs, VMSVGA without 3D, SATA/AHCI, NAT) and starts it. Options: `-MemoryMB 4096 -Cpus 4`, recreate with `-Recreate`.
4. Manually: disk controller **SATA (AHCI)**, graphics **VMSVGA**, 2+ GB RAM, disk `rustonos-alpha.vdi`. IDE/SCSI and the old VBoxVGA are not needed. Networking: NAT; DHCP picks up an address.

## Running in QEMU

In QEMU, `ruston` logs into the graphical session automatically. Its password is random per build; to set a known one for serial debugging, build with `RUSTONOS_RUSTON_PASSWORD=... sudo -E bash distro/build.sh`. `root` is locked.

## Bootable USB stick

1. `qemu-img convert -f qcow2 -O raw distro/out/rustonos-alpha.qcow2 rustonos-alpha.img` (about 4 GB).
2. Write it to an 8 GB+ stick: **Rufus** in DD mode or **balenaEtcher** on Windows, or `sudo dd if=rustonos-alpha.img of=/dev/sdX bs=4M status=progress conv=fsync` on Linux/macOS (check `/dev/sdX` with `lsblk`!).
3. Boot the PC from the stick in Legacy/BIOS or UEFI mode.

The stick is fully erased, and the alpha has no installer: it runs from the stick and keeps changes on it. Shut down through the power menu or with `sudo poweroff`.

## How to look at it on Windows (QEMU window)

1. You need QEMU for Windows. The script looks for it in `%LOCALAPPDATA%\tools\qemu` (download the installer from https://qemu.weilnetz.de/ and unpack with 7-Zip into that folder; or set `QEMU_EXE`).
2. `distro\out\rustonos-alpha.qcow2` should already be there (otherwise download the `rustonos-alpha` artifact from the **Distro** workflow in GitHub Actions).
3. Launch:
   - double-click `distro\run-vm.cmd`, or
   - in PowerShell: `.\distro\run-vm.ps1` (force TCG: `.\distro\run-vm.ps1 -Tcg`).

The script tries WHPX first and falls back to TCG automatically. With TCG the QEMU window opens immediately and shows the boot; the RustonOS desktop appears after ~2.5-4 minutes (Xorg and Chromium then take a few dozen more seconds to draw the UI - the screen may be white meanwhile).

Controls in the QEMU window: click inside the window to capture the mouse, `Ctrl+Alt+G` releases the cursor, `Ctrl+Alt+F` toggles full screen. Closing the QEMU window shuts the VM down (the image is modified - keep a copy of `rustonos-alpha.qcow2` for a clean test).

## Running in QEMU manually (headless)

```bash
qemu-system-x86_64 \
  -m 3072 -smp 2 -vga std \
  -drive file=distro/out/rustonos-alpha.qcow2,format=qcow2,if=virtio \
  -netdev user,id=n0 -device virtio-net-pci,netdev=n0 \
  -serial stdio
```

Without `-serial stdio` (in the background) serial can go to a file or TCP. For debugging:
`-serial tcp:127.0.0.1:4444,server,nowait` (ttyS0 with a normal login prompt) and the QEMU monitor `-monitor tcp:127.0.0.1:5555,server,nowait` (for example `screendump screen.ppm`). Do not expose these ports beyond localhost.

## Alpha limitations

- GRUB boots on both BIOS/MBR and UEFI (EFI system partition); there is no ISO image yet.
- Virtualization targets: QEMU (virtio-blk/net, VGA std) and VirtualBox (SATA/AHCI, VMSVGA, PS/2). The kernel also has NVMe, Intel/Realtek NICs and USB storage for real PCs; Wi-Fi firmware and NVIDIA GPUs are not included.
- Chromium runs with `--disable-gpu` (software rendering) and its normal sandbox (needs `CONFIG_USER_NS=y` in the kernel).
- Networking is set up for QEMU user-net / VirtualBox NAT: DHCP + DNS from the virtual network.
- No default passwords: root is locked, the `ruston` password is random per build (see `RUSTONOS_RUSTON_PASSWORD`).
- Data on the disk is not encrypted; there are no updates or installer yet.
