# RustonOS — ядро (этап «только ядро»)

На этом этапе собирается только ядро Linux для x86_64 и минимальная проверочная initramfs, без userland, оболочки и дистрибутива. Следующий этап — собрать вокруг ядра корневую файловую систему и оболочку, затем дистрибутив.

- **Версия ядра:** Linux 6.18.68 LTS (закреплена в `kernel/version`, SHA-256 проверяется при сборке).
- **Конфигурация:** `kernel/configs/rustonos-qemu.config` поверх `tinyconfig`: serial-консоль `ttyS0`, initramfs, ELF/скрипты, proc/sysfs/devtmpfs, ACPI poweroff, PCI + virtio (blk, net, console), ext4, базовый IPv4. Без модулей и отладочной информации.
- **Localversion:** `-rustonos` → ядро представляется как `6.18.68-rustonos`.
- **Initramfs:** статический `/init` на C (`kernel/init/init.c`) — монтирует `/proc`, `/sys`, `/dev`, печатает версию ядра и uptime, затем выключает машину. Это заглушка для проверки загрузки, а не userland.

## Сборка

Локально (Linux, WSL или macOS с GNU-утилитами):

```bash
bash kernel/build.sh
```

В облаке: workflow `.github/workflows/kernel.yml` (GitHub Actions, `ubuntu-24.04`) запускается вручную (`workflow_dispatch`) или при изменениях в `kernel/`. Результат — артефакт `rustonos-kernel`.

Нужные пакеты: `build-essential bc bison flex libssl-dev libelf-dev cpio xz-utils gcc curl`.

## Артефакты (`kernel/out/`, не коммитятся)

| Файл | Что это |
|---|---|
| `bzImage` | сжатое загрузочное ядро x86_64 |
| `initramfs.cpio.gz` | минимальная проверочная initramfs с `/init` |
| `config` | итоговый `.config` ядра |
| `System.map` | карта символов |
| `SHA256SUMS` | контрольные суммы артефактов |
| `BUILD-INFO` | версия, `kernelrelease`, компилятор, время сборки |

## Запуск в QEMU (для проверки)

```bash
qemu-system-x86_64 \
  -m 1024 -smp 2 \
  -kernel kernel/out/bzImage \
  -initrd kernel/out/initramfs.cpio.gz \
  -append "console=ttyS0,115200 rdinit=/init panic=-1" \
  -nographic -no-reboot
```

Ожидаемый результат: сообщения ядра в serial-консоли, затем строки `[RustonOS] init: kernel 6.18.68-rustonos ...` и `minimal initramfs works, powering off`, после чего QEMU завершается.

## Чего здесь ещё нет

- корневой файловой системы и userland (busybox, системные библиотеки, пакеты);
- оболочки RustonOS и приложений;
- установщика, ISO и загрузчика;
- постоянного диска: ядро пока проверяется с initramfs в памяти.

Скрипты ВМ из предыдущего шага удалены по команде «откат»; для сборки ядра достаточно GitHub Actions или любого Linux-окружения.
