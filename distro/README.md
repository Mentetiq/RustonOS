# RustonOS alpha — дистрибутив (образ для QEMU и VirtualBox)

Первый alpha-образ дистрибутива RustonOS: загружается через GRUB (BIOS/MBR), стартует наше ядро `6.18.68-rustonos` и автоматически открывает **веб-оболочку RustonOS** (собранный `dist/` из корня репозитория) на весь экран — с тем самым внешним видом из HTML-прототипа: обои, верхняя панель, док, Rustic AI, Store × Rustyard и остальные приложения.

![RustonOS alpha в QEMU: рабочий стол с Rustic AI](screenshot-alpha.png)

Образ проверен загрузкой в QEMU (TCG, без KVM/WHPX): ядро `6.18.68-rustonos`, Xorg (fbdev), openbox и Chromium kiosk поднимаются автоматически, на экране 1280×800 открывается рабочий стол RustonOS с окном Rustic AI и доком. При программной эмуляции TCG путь до готового интерфейса занимает ~2,5–3,5 минуты; на реальном железе или с аппаратным ускорением существенно быстрее.

## Что внутри

- **Ядро:** `kernel/out/bzImage` (Linux 6.18.68-rustonos; DRM bochs/virtio-gpu/vmwgfx, framebuffer+vesafb, VT, evdev, virtio-blk/net, SATA/AHCI, SCSI, USB HID, ext4, systemd-минимум).
- **База:** Debian 12 bookworm (`minbase`), systemd, systemd-networkd (DHCP в QEMU user-net).
- **Графика:** Xorg (драйвер `fbdev` через `/dev/fb0` от bochs-drm: modesetting+glamor в QEMU/TCG падал на инициализации), openbox, Chromium в режиме kiosk (UI на русском, перевод выключен политикой `/etc/chromium/policies/managed/00-rustonos.json`).
- **Оболочка:** `/opt/rustonos` (веб-сборка) раздаётся локальным `python3 -m http.server` на `127.0.0.1:8080` (systemd unit `rustonos-web.service`); Chromium открывает `http://127.0.0.1:8080/` в kiosk-режиме.
- **Сервисы:** `rustonos-appd.service` — установщик 73 приложений на `127.0.0.1:8081`; `rustonos-sysd.service` — нативный Rust-демон (`/opt/rustonos/rustonos-sysd`, собирается в CI `cargo build --release -p rustonos-sysd`) на `127.0.0.1:8082`: метрики `/proc`, питание. Если бинарник не передан при локальной сборке, юнит sysd опускается.
- **Автозапуск:** автологин `ruston` на `tty1` → `startx /opt/rustonos/session.sh`. Пароль `ruston` генерируется случайным при каждой сборке (переопределяется `RUSTONOS_RUSTON_PASSWORD`), `root` заблокирован; serial-консоль пароля не подставляет.
- **Загрузчик:** GRUB (i386-pc) в MBR; раздел 1 (ext4, метка `rustonos-root`) — корень; в `grub.cfg` — `root=PARTUUID=...` (без initramfs ядро не умеет `root=UUID=`), поэтому образ грузится и с virtio-blk (QEMU), и с SATA/AHCI (VirtualBox).
- Initramfs для загрузки не нужен: ext4, virtio-blk и AHCI/SATA встроены в ядро.

## Сборка

Вручную (Linux с root и loop-устройствами; в CI — GitHub Actions workflow **Distro**):

```bash
# нужны: mmdebstrap debian-archive-keyring fdisk e2fsprogs util-linux grub-pc-bin grub2-common qemu-utils zip
npm ci && npm run build
bash kernel/build.sh          # или взять kernel/out/bzImage из артефакта Kernel
sudo -E bash distro/build.sh
```

Результат в `distro/out/` (не коммитится):

| Файл | Что это |
|---|---|
| `rustonos-alpha.qcow2` | готовый диск дистрибутива для QEMU (BIOS) |
| `rustonos-alpha.vdi` | тот же диск в формате VirtualBox |
| `SHA256SUMS` | контрольные суммы образов |
| `BUILD-INFO` | версия ядра, база, время сборки |

## Как запустить в VirtualBox

1. Установите Oracle VirtualBox (нужен `VBoxManage` в `PATH` или в `%ProgramFiles%\Oracle\VirtualBox`).
2. Возьмите `distro\out\rustonos-alpha.vdi` (артефакт `rustonos-distro` из CI или собранный `distro/build.sh`).
3. Запустите `distro\run-vbox.cmd` или `.\distro\run-vbox.ps1` — скрипт создаст VM `RustonOS-alpha` (BIOS, 2048 МБ RAM, 2 CPU, VMSVGA без 3D, SATA/AHCI, NAT) и стартует её. Параметры: `-MemoryMB 4096 -Cpus 4`, пересоздать: `-Recreate`.
4. Вручную: контроллер диска **SATA (AHCI)**, графика **VMSVGA**, 2+ ГБ RAM, образ `rustonos-alpha.vdi`. IDE/SCSI и VBoxVGA (старый) не нужны. Сеть — NAT; системный DHCP подхватит адрес.

QEMU и VirtualBox используют один и тот же ext4-образ: ядро находит корень по UUID, а нужные драйверы встроены в него.

## Как посмотреть на Windows (окно QEMU)

1. Нужен QEMU для Windows. Скрипт ищет его в `%LOCALAPPDATA%\tools\qemu` (скачайте установщик с https://qemu.weilnetz.de/ и распакуйте 7-Zip в эту папку; либо задайте `QEMU_EXE`).
2. Образ `distro\out\rustonos-alpha.qcow2` уже лежит в репозитории (иначе скачайте артефакт `rustonos-distro` из workflow **Distro** в GitHub Actions).
3. Запустите:
   - двойным кликом по `distro\run-vm.cmd`, или
   - в PowerShell: `.\distro\run-vm.ps1` (принудительно TCG: `.\distro\run-vm.ps1 -Tcg`).

Скрипт пробует WHPX, а если он недоступен (на этой машине Hypervisor Platform выключен) — автоматически запускает TCG. В TCG окно QEMU открывается сразу и показывает загрузку; рабочий стол RustonOS появляется через ~2,5–4 минуты (в этот момент Xorg и Chromium ещё несколько десятков секунд рисуют интерфейс — экран может быть белым).

Управление в окне QEMU: клик внутрь окна захватывает мышь, `Ctrl+Alt+G` — освобождает курсор, `Ctrl+Alt+F` — полный экран. Закрытие окна QEMU выключает виртуалку (данные в образе при этом меняются — для чистой проверки держите копию `rustonos-alpha.qcow2`).

## Запуск в QEMU (вручную, headless)

```bash
qemu-system-x86_64 \
  -m 3072 -smp 2 -vga std \
  -drive file=distro/out/rustonos-alpha.qcow2,format=qcow2,if=virtio \
  -netdev user,id=n0 -device virtio-net-pci,netdev=n0 \
  -serial stdio
```

Без `-serial stdio` (в фоне) serial можно направить в файл или TCP. Для отладки удобно:
`-serial tcp:127.0.0.1:4444,server,nowait` (ttyS0 с обычным приглашением входа) и монитор QEMU `-monitor tcp:127.0.0.1:5555,server,nowait` (например, `screendump screen.ppm`). Не публикуйте эти порты за пределы localhost.

В QEMU пользователь `ruston` входит в графический сеанс автоматически. Его пароль случаен для каждой сборки; чтобы задать известный пароль для serial-отладки, собирайте образ с `RUSTONOS_RUSTON_PASSWORD=... sudo -E bash distro/build.sh`. `root` заблокирован.

Чтобы получить raw-образ для записи на USB (BIOS): `qemu-img convert -O raw distro/out/rustonos-alpha.qcow2 rustonos-alpha.img`.

## Ограничения alpha

- Только BIOS/MBR (UEFI-загрузка и ISO-образ — позже).
- Виртуализация: QEMU (virtio-blk/net, VGA std) и VirtualBox (SATA/AHCI, VMSVGA, PS/2). Драйверы для реального ПК (NVMe, сетевые карты, Wi-Fi, GPU NVIDIA) не включены.
- Chromium запущен с `--disable-gpu` (программный рендеринг) и штатной песочницей (нужен `CONFIG_USER_NS=y` в ядре; не отключайте `--no-sandbox`).
- Сеть настроена под QEMU user-net: DHCP + DNS `10.0.2.3` в `/etc/resolv.conf`.
- Пароли по умолчанию не задаются: root заблокирован, пароль `ruston` случаен для каждой сборки (см. `RUSTONOS_RUSTON_PASSWORD`).
- Данные в образе не шифруются, обновлений и установщика нет.
