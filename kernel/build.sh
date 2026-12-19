#!/usr/bin/env bash
# Сборка ядра Linux для RustonOS и минимальной проверочной initramfs.
# Запускается в Linux (GitHub Actions ubuntu-latest, WSL или обычный Linux).
# Результаты: kernel/out/{bzImage,initramfs.cpio.gz,config,System.map,SHA256SUMS,BUILD-INFO}
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
VERSION="${KERNEL_VERSION:-$(tr -d '[:space:]' < "$ROOT/version")}"
MAJOR="${VERSION%%.*}"
TARBALL="linux-${VERSION}.tar.xz"
if [ "$MAJOR" = "6" ]; then
  URL="${KERNEL_URL_BASE:-https://cdn.kernel.org/pub/linux/kernel/v6.x}/${TARBALL}"
elif [ "$MAJOR" = "7" ]; then
  URL="${KERNEL_URL_BASE:-https://cdn.kernel.org/pub/linux/kernel/v7.x}/${TARBALL}"
else
  echo "Неизвестная мажорная версия ядра: $MAJOR" >&2
  exit 1
fi
# SHA-256 из подписанного kernel.org файла sha256sums.asc (linux-6.18.68.tar.xz).
EXPECTED_SHA256="${KERNEL_SHA256:-9d7f704852de64d324b3583de3c639762895dfb4a00ef788a7109ac6591e340b}"

WORK="$ROOT/.work"
DL="$WORK/dl"
SRC="$WORK/linux-$VERSION"
BUILD="$WORK/build"
OUT="$ROOT/out"
JOBS="${JOBS:-$(nproc 2>/dev/null || echo 2)}"

mkdir -p "$DL" "$OUT"

echo "==> RustonOS kernel build: Linux $VERSION (jobs: $JOBS)"
if [ ! -f "$DL/$TARBALL" ]; then
  echo "==> Скачиваю $URL"
  curl -fL --retry 3 --retry-delay 2 -o "$DL/$TARBALL.part" "$URL"
  mv "$DL/$TARBALL.part" "$DL/$TARBALL"
fi
echo "$EXPECTED_SHA256  $DL/$TARBALL" | sha256sum -c -

if [ ! -d "$SRC" ]; then
  echo "==> Распаковываю $TARBALL"
  tar -C "$WORK" -xf "$DL/$TARBALL"
fi

echo "==> Конфигурирую ядро (tinyconfig + rustonos-qemu.config)"
rm -rf "$BUILD"
mkdir -p "$BUILD"
make -s -C "$SRC" O="$BUILD" ARCH=x86_64 tinyconfig
(
  cd "$BUILD"
  "$SRC/scripts/kconfig/merge_config.sh" -m -O "$BUILD" "$BUILD/.config" \
    "$ROOT/configs/rustonos-qemu.config"
)
make -s -C "$SRC" O="$BUILD" ARCH=x86_64 olddefconfig

echo "==> Собираю bzImage"
make -s -C "$SRC" O="$BUILD" ARCH=x86_64 -j"$JOBS" bzImage

cp "$BUILD/arch/x86/boot/bzImage" "$OUT/bzImage"
cp "$BUILD/System.map" "$OUT/System.map"
cp "$BUILD/.config" "$OUT/config"

echo "==> Собираю проверочную initramfs"
gcc -static -Os -s -Wall -Wextra -o "$ROOT/init/init" "$ROOT/init/init.c"
IR="$WORK/initramfs"
rm -rf "$IR"
mkdir -p "$IR/proc" "$IR/sys" "$IR/dev"
cp "$ROOT/init/init" "$IR/init"
chmod 0755 "$IR/init"
(
  cd "$IR"
  find . -print0 | cpio --null -o --format=newc 2>/dev/null | gzip -9n > "$OUT/initramfs.cpio.gz"
)

KERNELRELEASE="$(make -s -C "$SRC" O="$BUILD" ARCH=x86_64 kernelrelease)"
{
  echo "name: RustonOS kernel"
  echo "linux_version: $VERSION"
  echo "kernelrelease: $KERNELRELEASE"
  echo "compiler: $(gcc --version | head -n1)"
  echo "built_at_utc: $(date -u +%Y-%m-%dT%H:%M:%SZ)"
  echo "jobs: $JOBS"
} > "$OUT/BUILD-INFO"

(
  cd "$OUT"
  sha256sum bzImage initramfs.cpio.gz config System.map > SHA256SUMS
)

echo "==> Готово:"
ls -lh "$OUT"
cat "$OUT/BUILD-INFO"
