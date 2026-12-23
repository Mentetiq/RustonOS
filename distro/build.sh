#!/usr/bin/env bash
# Сборка alpha-образа дистрибутива RustonOS.
# Основа: Debian bookworm (minbase) + Xorg + openbox + Chromium kiosk + веб-оболочка RustonOS.
# Ядро: kernel/out/bzImage (Linux 6.18.68-rustonos). Загрузчик: GRUB (BIOS/MBR).
# Запуск: sudo -E bash distro/build.sh (нужны root, loop-устройства и пакеты из distro/README.md).
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
DISTRO="$ROOT/distro"
WORK="$DISTRO/.work"
ROOTFS="$WORK/rootfs"
MNT="$WORK/mnt"
OUT="$DISTRO/out"
KERNEL_RELEASE="${KERNEL_RELEASE:-$(tr -d '[:space:]' < "$ROOT/kernel/version")-rustonos}"
BZIMAGE="${BZIMAGE:-$ROOT/kernel/out/bzImage}"
SYSMAP="${SYSMAP:-$ROOT/kernel/out/System.map}"
KCONFIG="${KCONFIG:-$ROOT/kernel/out/config}"
WEB_DIST="${WEB_DIST:-$ROOT/dist}"
SUITE="${DEBIAN_SUITE:-bookworm}"
MIRROR="${DEBIAN_MIRROR:-http://deb.debian.org/debian}"
IMG_SIZE="${IMG_SIZE:-5G}"
HOST="rustonos"

log() { printf '\n\033[1;33m==> %s\033[0m\n' "$*"; }

if [ "$(id -u)" -ne 0 ]; then
  echo "Запустите через sudo: sudo -E bash distro/build.sh" >&2
  exit 1
fi
if [ ! -f "$BZIMAGE" ]; then
  echo "Не найдено ядро: $BZIMAGE (сначала соберите kernel/)" >&2
  exit 1
fi
if [ ! -f "$WEB_DIST/index.html" ]; then
  echo "Не найдена веб-сборка: $WEB_DIST/index.html (выполните npm run build)" >&2
  exit 1
fi

log "Очистка рабочих каталогов"
rm -rf "$WORK" "$OUT"
mkdir -p "$WORK" "$MNT" "$OUT"

# Пакеты rootfs. Рекомендации apt отключены, поэтому всё нужное перечислено явно.
PKGS="systemd-sysv udev dbus ca-certificates fonts-dejavu-core fonts-noto-core fonts-noto-cjk xkb-data \
xserver-xorg-core xserver-xorg-legacy xserver-xorg-video-fbdev xserver-xorg-video-vesa \
xserver-xorg-input-libinput xinit x11-xserver-utils openbox libgl1-mesa-dri libegl1 libgles2 \
chromium python3 iproute2"
PKG_INCLUDE="$(printf '%s' "$PKGS" | tr -s '[:space:]' ',' | sed 's/,$//')"

log "mmdebstrap: Debian $SUITE (minbase + Xorg + Chromium)"
mmdebstrap \
  --variant=minbase \
  --arch=amd64 \
  --components=main \
  --include="$PKG_INCLUDE" \
  --keyring=/usr/share/keyrings/debian-archive-keyring.gpg \
  --aptopt='APT::Install-Recommends "false";' \
  --aptopt='APT::Install-Suggests "false";' \
  "$SUITE" "$ROOTFS" "$MIRROR"

log "Настройка rootfs"
echo "$HOST" > "$ROOTFS/etc/hostname"
cat > "$ROOTFS/etc/hosts" <<EOF
127.0.0.1 localhost $HOST
::1 localhost ip6-localhost ip6-loopback
EOF
printf 'nameserver 10.0.2.3\nnameserver 1.1.1.1\n' > "$ROOTFS/etc/resolv.conf"

# Фиксированный machine-id, чтобы systemd не запускал first-boot-мастер.
printf '%s\n' "$(cat /proc/sys/kernel/random/uuid | tr -d '-')" > "$ROOTFS/etc/machine-id"

# Пользователь ruston (пароль ruston) и root (пароль ruston; для alpha).
chroot "$ROOTFS" useradd -m -s /bin/bash ruston
# No shipped default passwords: the desktop user gets a random password per
# build (override with RUSTONOS_RUSTON_PASSWORD when a known one is needed for
# serial/debug login), and root is locked. Graphical autologin still works.
RUSTON_PASSWORD="${RUSTONOS_RUSTON_PASSWORD:-$(od -An -N16 -tx1 /dev/urandom | tr -d ' \n')}"
echo "ruston:$RUSTON_PASSWORD" | chroot "$ROOTFS" chpasswd
chroot "$ROOTFS" passwd -l root >/dev/null

# Ядро RustonOS
install -m 0644 "$BZIMAGE" "$ROOTFS/boot/vmlinuz-$KERNEL_RELEASE"
[ -f "$SYSMAP" ] && install -m 0644 "$SYSMAP" "$ROOTFS/boot/System.map-$KERNEL_RELEASE"
[ -f "$KCONFIG" ] && install -m 0644 "$KCONFIG" "$ROOTFS/boot/config-$KERNEL_RELEASE"

# Оверлей (systemd units, Xwrapper, .bash_profile, session.sh, appd)
cp -a "$DISTRO/rootfs-overlay/." "$ROOTFS/"
chmod 0755 "$ROOTFS/opt/rustonos/session.sh" \
          "$ROOTFS/opt/rustonos/appd.py" \
          "$ROOTFS/usr/local/bin/rustonos-apps"
# Единый каталог 73 приложений: в образ и в веб-оболочку (офлайн).
install -m 0644 "$ROOT/apps/catalog.json" "$ROOTFS/opt/rustonos/catalog.json"

# Нативный Rust-демон системы (метрики /proc + безопасное питание).
SYSD_BIN="${RUSTONOS_SYSD:-}"
if [ -z "$SYSD_BIN" ]; then
  for cand in \
    "$ROOT/target/x86_64-unknown-linux-musl/release/rustonos-sysd" \
    "$ROOT/target/x86_64-unknown-linux-gnu/release/rustonos-sysd" \
    "$ROOT/target/release/rustonos-sysd"; do
    if [ -x "$cand" ]; then SYSD_BIN="$cand"; break; fi
  done
fi
if [ -n "$SYSD_BIN" ] && [ -x "$SYSD_BIN" ]; then
  install -m 0755 "$SYSD_BIN" "$ROOTFS/opt/rustonos/rustonos-sysd"
  log "rustonos-sysd: $SYSD_BIN"
else
  log "rustonos-sysd не собран — монитор и питание останутся в веб-режиме"
  rm -f "$ROOTFS/etc/systemd/system/rustonos-sysd.service"
fi

# Веб-оболочка (собранный dist/)
mkdir -p "$ROOTFS/opt/rustonos"
cp -a "$WEB_DIST/." "$ROOTFS/opt/rustonos/"
chmod -R a+rX "$ROOTFS/opt/rustonos"
RUSTON_UID="$(chroot "$ROOTFS" id -u ruston)"
RUSTON_GID="$(chroot "$ROOTFS" id -g ruston)"
chown -R "$RUSTON_UID:$RUSTON_GID" "$ROOTFS/home/ruston"

log "systemd: включаю сервисы"
SERVICES="rustonos-web.service rustonos-appd.service systemd-networkd.service getty@tty1.service serial-getty@ttyS0.service"
if [ -f "$ROOTFS/etc/systemd/system/rustonos-sysd.service" ]; then
  SERVICES="$SERVICES rustonos-sysd.service"
fi
# shellcheck disable=SC2086
chroot "$ROOTFS" systemctl enable $SERVICES
chroot "$ROOTFS" systemctl mask systemd-firstboot.service >/dev/null 2>&1 || true
chroot "$ROOTFS" systemctl disable apt-daily.timer apt-daily-upgrade.timer >/dev/null 2>&1 || true

log "Чистка rootfs"
chroot "$ROOTFS" apt-get clean
rm -rf "$ROOTFS/var/lib/apt/lists/"* "$ROOTFS/var/cache/apt/archives/"*.deb
rm -rf "$ROOTFS/tmp/"* "$ROOTFS/usr/share/doc/"* "$ROOTFS/usr/share/man/"* "$ROOTFS/usr/share/info/"*
for d in "$ROOTFS/usr/lib/chromium/locales" "$ROOTFS/usr/lib/chromium-browser/locales"; do
  if [ -d "$d" ]; then
    find "$d" -type f -name '*.pak' ! -name 'en-US.pak' ! -name 'ru.pak' -delete
  fi
done
rm -rf "$ROOTFS/var/log/"* "$ROOTFS/root/.bash_history" 2>/dev/null || true
du -sh "$ROOTFS"

log "Сборка дискового образа ($IMG_SIZE, MBR + ESP + ext4 + GRUB BIOS/UEFI)"
IMG_RAW="$OUT/rustonos-alpha.img"
ESP_MB="${ESP_MB:-256}"
ESP_SECTORS=$(( ESP_MB * 2048 ))
ROOT_START=$(( 2048 + ESP_SECTORS ))
truncate -s "$IMG_SIZE" "$IMG_RAW"
sfdisk --quiet "$IMG_RAW" <<EOF
label: dos
unit: sectors
start=2048, size=$ESP_SECTORS, type=ef, bootable
start=$ROOT_START, type=83
EOF

LOOP="$(losetup --find --show --partscan "$IMG_RAW")"
cleanup_loop() {
  set +e
  mountpoint -q "$MNT/boot/efi" && umount "$MNT/boot/efi"
  mountpoint -q "$MNT" && umount "$MNT"
  losetup -d "$LOOP" 2>/dev/null
}
trap cleanup_loop EXIT

ESP_PART="${LOOP}p1"
PART="${LOOP}p2"
for _ in $(seq 1 50); do [ -b "$PART" ] && [ -b "$ESP_PART" ] && break; sleep 0.2; done
[ -b "$PART" ] && [ -b "$ESP_PART" ] || { echo "Не появились разделы $ESP_PART/$PART" >&2; exit 1; }

mkfs.vfat -F 32 -n RUSTONESP "$ESP_PART" >/dev/null
mkfs.ext4 -q -F -L rustonos-root -O '^orphan_file,^metadata_csum_seed' "$PART"
# PARTUUID раздела вместо /dev/vda1: образ грузится и на virtio-blk (QEMU), и на SATA/AHCI (VirtualBox).
# Без initramfs ядро умеет root=PARTUUID=..., но не root=UUID=... (UUID файловой системы).
ROOT_PARTUUID="$(blkid -s PARTUUID -o value "$PART")"
[ -n "$ROOT_PARTUUID" ] || { echo "Не удалось получить PARTUUID корня" >&2; exit 1; }
mount "$PART" "$MNT"
mkdir -p "$MNT/boot/efi"
mount "$ESP_PART" "$MNT/boot/efi"
cp -a "$ROOTFS/." "$MNT/"

mkdir -p "$MNT/boot/grub"
cat > "$MNT/boot/grub/grub.cfg" <<EOF
set default=0
set timeout=1
set gfxpayload=1024x768x32
insmod part_msdos
insmod ext2
insmod fat
search --no-floppy --file --set=root /boot/vmlinuz-$KERNEL_RELEASE
menuentry "rustonos-alpha (Linux $KERNEL_RELEASE)" {
  echo "Booting rustonos-alpha..."
  linux /boot/vmlinuz-$KERNEL_RELEASE root=PARTUUID=$ROOT_PARTUUID rw rootfstype=ext4 rootwait console=tty0 console=ttyS0,115200 loglevel=4
}
EOF

# BIOS (MBR) и UEFI (ESP, съёмный путь EFI/BOOT - работает на любом UEFI).
grub-install --target=i386-pc --boot-directory="$MNT/boot" --modules="part_msdos ext2" --recheck "$LOOP"
grub-install --target=x86_64-efi --efi-directory="$MNT/boot/efi" --boot-directory="$MNT/boot" \
  --bootloader-id=RustonOS --removable --no-nvram --modules="part_msdos ext2 fat" --recheck
# The EFI GRUB may look for its config relative to the ESP root (/boot/grub)
# or under its own EFI directory - keep a copy in both places.
mkdir -p "$MNT/boot/efi/boot/grub"
cp "$MNT/boot/grub/grub.cfg" "$MNT/boot/efi/boot/grub/grub.cfg"
cp "$MNT/boot/grub/grub.cfg" "$MNT/boot/efi/EFI/BOOT/grub.cfg"
find "$MNT/boot/efi" -maxdepth 3 | sed "s|$MNT/boot/efi|ESP|" | sort

sync
umount "$MNT/boot/efi"
umount "$MNT"
losetup -d "$LOOP"
trap - EXIT

log "Конвертация в qcow2 (QEMU) и VDI (VirtualBox)"
qemu-img convert -f raw -O qcow2 -c "$IMG_RAW" "$OUT/rustonos-alpha.qcow2"
qemu-img convert -f raw -O vdi "$IMG_RAW" "$OUT/rustonos-alpha.vdi"
rm -f "$IMG_RAW"

cat > "$OUT/BUILD-INFO" <<EOF
name: rustonos-alpha
base: Debian $SUITE (minbase)
kernel: $KERNEL_RELEASE
display: Xorg + openbox + Chromium kiosk (http://127.0.0.1:8080/)
web_shell: /opt/rustonos (RustonOS web prototype)
app_catalog: /opt/rustonos/catalog.json (73 apps), installer: rustonos-appd.service on 127.0.0.1:8081
sysd: rustonos-sysd.service on 127.0.0.1:8082$( [ -f "$ROOTFS/opt/rustonos/rustonos-sysd" ] && printf ' (native Rust)' || printf ' (not built)' )
login: ruston (autologin on tty1; random per-build password, override via RUSTONOS_RUSTON_PASSWORD); root locked; serial console asks for credentials
boot: GRUB on BIOS/MBR and UEFI (ESP), root=PARTUUID, virtio-blk (QEMU) or SATA/AHCI (VirtualBox)
images: rustonos-alpha.qcow2 (QEMU), rustonos-alpha.vdi (VirtualBox)
built_at_utc: $(date -u +%Y-%m-%dT%H:%M:%SZ)
EOF

(
  cd "$OUT"
  sha256sum rustonos-alpha.qcow2 rustonos-alpha.vdi > SHA256SUMS
)

log "Готово"
ls -lh "$OUT"
cat "$OUT/BUILD-INFO"
