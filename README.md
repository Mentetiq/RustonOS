# RustonOS (alpha) — ядро Linux + веб-прототип оболочки

Репозиторий первой альфы RustonOS. Здесь два слоя:

- **`kernel/`** — сборка ядра Linux 6.18.68 LTS для x86_64 под QEMU: минимальная конфигурация, проверочная initramfs и GitHub Actions workflow, который собирает `bzImage` и `initramfs.cpio.gz`. Это этап «только ядро»: без userland, оболочки и дистрибутива.
- **Корень репозитория** — интерактивный веб-прототип рабочей среды (TypeScript, React, Tailwind CSS, Vite): окна, док, рабочие столы, приложения и интеграция с Rustyard. Это дизайн-макет и будущая оболочка, а не загрузочная ОС; Rust-композитора, WebKitGTK-хоста, ISO и установщика пока нет.

## Ядро Linux

Подробности — в [`kernel/README.md`](kernel/README.md).

- Версия: Linux 6.18.68 LTS (`kernel/version`), SHA-256 тарбола проверяется при сборке.
- Конфигурация: `kernel/configs/rustonos-qemu.config` поверх `tinyconfig` — serial-консоль `ttyS0`, initramfs, ELF, proc/sysfs/devtmpfs, ACPI poweroff, PCI + virtio (blk, net, console), ext4, базовая сеть; без модулей и отладочной информации. Localversion: `6.18.68-rustonos`.
- Initramfs: статический `/init` (`kernel/init/init.c`) монтирует `/proc`, `/sys`, `/dev`, печатает сведения о ядре и выключает машину.
- Сборка: `bash kernel/build.sh` в Linux/WSL или workflow **Kernel** в GitHub Actions. Артефакты: `bzImage`, `initramfs.cpio.gz`, `config`, `System.map`, `SHA256SUMS`, `BUILD-INFO` (в `kernel/out/`, не коммитятся).

## Дистрибутив (alpha)

Первый загрузочный образ RustonOS — `distro/` (подробности в [`distro/README.md`](distro/README.md)):

- собирается workflow **Distro** в GitHub Actions (артефакт `rustonos-distro`: `rustonos-alpha.qcow2`, `SHA256SUMS`, `BUILD-INFO`, ~420 МБ);
- внутри: наше ядро `6.18.68-rustonos`, Debian 12 bookworm (minbase), systemd, Xorg (fbdev), openbox и Chromium в kiosk-режиме с собранной веб-оболочкой `/opt/rustonos`;
- автологин `ruston` на tty1 → `startx` → Chromium открывает `http://127.0.0.1:8080/` на весь экран: обои, верхняя панель, док, Rustic AI и остальные приложения — тот самый внешний вид из HTML-прототипа;
- запуск в QEMU: `qemu-system-x86_64 -m 3072 -smp 2 -vga std -drive file=distro/out/rustonos-alpha.qcow2,format=qcow2,if=virtio -netdev user,id=n0 -device virtio-net-pci,netdev=n0`.

Ограничения alpha: только BIOS/MBR и QEMU-железо (virtio-blk/net, VGA std, PS/2), установщика и UEFI пока нет.

## Запуск веб-прототипа

Нужны Node.js 22.12+ и npm. Из корня распакованного проекта выполните `npm ci`, затем `npm run dev`. Откройте адрес из консоли. Для проверки типов — `npx tsc --noEmit`. Для релизной сборки — `npm run build`, для просмотра — `npm run preview`. Раздавайте всю папку dist по HTTP, включая обои и папку `apps/` с логотипами.

## Первый запуск (Welcome) и языки

При первом открытии RustonOS показывает полноэкранный мастер настройки: **язык → приложения → тема → готово**. Он живёт в `src/onboarding/` и применяет выбор черновиком ко всей оболочке (включая живое превью рабочего стола), но записывает его в `localStorage` только после кнопки «Войти в RustonOS».

- **Языки (11):** Русский, English, Deutsch, Français, Español, Português (Brasil), Polski, Türkçe, 简体中文, 日本語 и العربية (RTL). Каталог языков — `src/i18n/locales.ts`, словари — `src/i18n/messages/`.
- **Приложения:** «Минимум» (8), «Комфорт» (15, по умолчанию) и «Всё» (23), плюс ручная настройка. Files, Browser, Store и Settings закреплены. Выбор хранится в `rustic-options.installed` и фильтрует меню, поиск, док и команды ассистента; в веб-прототипе это набор доступных встроенных приложений, а не установка системных пакетов.
- **Тема:** тёмная или светлая, применяется сразу и переключает фон, панель и превью.
- **Настройки:** в Rustic Settings есть выбор языка, блок «Набор приложений» с кнопками «Изменить набор» и «Пройти приветствие заново». Повторный запуск можно отменить (Esc) — тогда черновик не сохраняется. Для разработки: `/?welcome=1`.
- **Хранение:** `rustic-options` содержит `locale`, `installed`, `light`, `onboarded`, `hue`, `motion`, `size`, `volume`, `brightness`. Старые сохранения нормализуются в `src/settings.ts`.
- **Локализация:** оболочка, мастер, каталог приложений и все встроенные приложения переведены на все 11 языков (540 строк на локаль). Приветствие, оболочка и часто используемые экраны переведены вручную; длинный хвост подписей внутри приложений — машинный перевод с защитой брендов и плейсхолдеров, перед публичным релизом желательна вычитка носителями. Строгая проверка полноты и плейсхолдеров — `npm run check:i18n -- --strict`.
- **RTL:** арабский переключает `dir="rtl"` у `<html>`; мастер, оболочка и основные окна используют логические CSS-свойства. В дистрибутив добавлены шрифты `fonts-noto-core` и `fonts-noto-cjk` для арабского, китайского и японского.

## Приложения

Полный каталог с выбранными основами, лицензиями и статусами — в [`APPS.md`](APPS.md).

- Files, Notes, Code, Browser, Terminal, AI, Store, Settings, Monitor, Gallery, Music, Calculator, Calendar и Clock — базовая оболочка и приложения первой версии.
- Rustic Media — локальный видеоплеер с плейлистом и автопереходом.
- Rustic Paint — рисование на холсте: кисть и ластик, палитра и толщина, отмена, очистка, экспорт в PNG.
- Clipboard — история скопированного внутри RustonOS текста (до 80 записей): поиск, копирование, удаление и добавление из системного буфера.
- Rustic Vault — хранилище паролей с генератором: шифрование AES-256-GCM (ключ из мастер-пароля через PBKDF2-SHA256), блокировка и разблокировка.
- Archive — создание ZIP из выбранных файлов, просмотр содержимого ZIP и сохранение отдельных файлов.
- Screenshot — снимок экрана в PNG и запись экрана в WebM через `getDisplayMedia` и `MediaRecorder`.
- Argus, Prism и rustyfiles — встроенные веб-версии приложений из Rustyard (подробнее ниже).

## Rustyard

RustonOS интегрирован с [Rustyard](https://rustyard.store) — открытым магазином и пакетным менеджером приложений на Rust ([rustyardorg/rustyard](https://github.com/rustyardorg/rustyard), MIT).

- **Rustic Store × Rustyard** — витрина настоящего каталога Rustyard. Поиск, категории и фильтр по системе работают через открытый API `https://api.rustyard.store/v1/search` (без ключа, CORS открыт, лимит 60 запросов в минуту). Карточка приложения показывает версию, звёзды GitHub, процент Rust, платформы, список того, что оно заменяет, команду `rustyard install <id>`, файлы релиза с размером и SHA-256 и результаты проверок запуска. Кнопка «Установить» в веб-прототипе только добавляет приложение в «Мои приложения»; настоящую установку на компьютере выполняет Rustyard этой командой.
- **Стартовая страница Rustic Browser** — локальная витрина rustyard.store: поиск Rust-альтернатив («vscode», «idm», «task manager»…), переход на страницы приложений rustyard.store и карточки встроенных приложений. Настоящий сайт открывается в новой вкладке или в iframe по прямой ссылке.
- **Офлайн-фолбэк.** Если API Rustyard не отвечает (он иногда отвечает медленно), клиент делает несколько попыток с коротким таймаутом, затем использует кэш в localStorage и встроенный снимок каталога `src/rustyardFallback.ts` (три встроенных приложения и 24 популярных). Интерфейс помечает такой режим как «офлайн-каталог».
- **Встроенные веб-версии приложений из Rustyard** (не официальные сборки, а самостоятельные веб-реализации в стиле этих программ; нативные версии ставит Rustyard):
  - **Argus** ([Ray-lea/Argus](https://github.com/Ray-lea/Argus)) — диспетчер задач: список открытых окон RustonOS с завершением процессов и вкладка «Производительность» с живыми метриками браузерного окружения (FPS по requestAnimationFrame, JS heap, хранилище, среда).
  - **Prism** ([FortoGraphy/prism-download-manager](https://github.com/FortoGraphy/prism-download-manager)) — менеджер загрузок: потоковая загрузка по ссылке с прогрессом, скоростью и ETA, пауза и продолжение (включая HTTP Range), отмена, повтор, фильтры и история. При ошибке сети или CORS появляется ссылка «Открыть напрямую». Для проверки есть кнопки «README Rustyard» и «RustonOS.zip».
  - **rustyfiles** ([gelenmedya/rustyfiles](https://github.com/gelenmedya/rustyfiles)) — файловый менеджер: реальные папки через File System Access API (список, переходы, предпросмотр текста и изображений, создание папок, скачивание, удаление, фильтр и сортировка) и виртуальные документы RustonOS как запасной режим.

## Управление

- Нажмите на краба или сетку в доке, чтобы открыть приложения. Ctrl+K — поиск. Super+Space, Alt+Space или Ctrl+Space — ассистент, если сочетание не перехвачено системой.
- Двойной щелчок по заголовку разворачивает окно. Значок активного приложения в доке сворачивает и восстанавливает его. Три рабочих стола выбираются в верхней строке. Повторный запуск приложения переносит существующее окно на текущий стол.
- Контекстное меню рабочего стола: полный экран, настройки и ZIP. Архив не содержит сам себя. Для обновления ссылки на скачивание соберите архив из корня до запуска сборки (без артефактов `kernel/out`, `kernel/.work`, `distro/out`, `distro/.work`): `zip -r public/RustonOS.zip .gitattributes .gitignore README.md APPS.md index.html package*.json tsconfig.json vite.config.ts src public/sunset.jpg public/apps kernel/README.md kernel/build.sh kernel/version kernel/configs kernel/init distro/README.md distro/build.sh distro/rootfs-overlay distro/screenshot-alpha.png distro/run-vm.ps1 distro/run-vm.cmd .github`.
- Команды ассистента: «открой терминал», «найди main», «проверь систему», «светлая тема». Голосовой ввод зависит от браузера, может использовать сетевую службу и требует разрешения.
- Для диалога запустите локальную Ollama с загруженной моделью. Укажите точное имя модели в Rustic Settings. Браузеру нужен доступ к http://localhost:11434/api/chat с адреса веб-приложения. В этом режиме при запросе к модели отправляется текущая история переписки. При отключении модели очистите поле. Модель не исполняет команды и не получает доступ к файлам.

## Границы версии

Виртуальные документы, настройки, закладки, история Clipboard и URL вкладок хранятся в localStorage этого браузера. Заметки сохраняйте вручную перед закрытием окна. Для экспорта используйте «Скачать» в редакторе. Rustic Vault шифрует записи мастер-паролем, но остаётся демонстрационным хранилищем в браузере, а не полноценным менеджером паролей: мастер-пароль не сохраняется, а восстановить забытый пароль невозможно. Терминал исполняет только встроенные команды (help), монитор показывает окна веб-приложения. Браузер основан на iframe: сайты могут запрещать встраивание, используйте кнопку открытия во внешней вкладке. Rustic Store и стартовая страница Rustic Browser обращаются к внешним адресам api.rustyard.store и rustyard.store (и загружают аватары GitHub для карточек приложений); без сети они работают по кэшу и встроенному офлайн-снимку. Rustic Store не устанавливает системные пакеты: настоящая установка выполняется командой `rustyard install <id>` в RustOS. Prism скачивает файлы силами браузера, поэтому сайты без CORS доступны только по ссылке «Открыть напрямую». rustyfiles работает с реальными папками только в Chromium-браузерах на localhost/HTTPS после явного выбора папки. Переключатели, яркость и громкость действуют в пределах прототипа. Archive, Media и Paint работают только с файлами, которые вы им явно передали, а Screenshot и Clipboard требуют разрешения браузера и доступны на localhost или по HTTPS.

## Структура

- src/App.tsx — оболочка, управление окнами, рабочие столы, состояние, поиск и уведомления.
- src/apps.tsx — приложения (включая Media, Paint, Clipboard, Vault, Archive и Screenshot), голосовой ввод, маршрутизация команд и адаптер Ollama.
- src/clip.ts — история буфера обмена для Clipboard.
- src/rustyard.ts — клиент открытого API Rustyard, типы, кэш и офлайн-фолбэк.
- src/rustyardFallback.ts — офлайн-снимок каталога Rustyard (Argus, Prism, rustyfiles и популярные приложения).
- src/store.tsx — Rustic Store × Rustyard.
- src/rustyardHome.tsx — стартовая страница Rustic Browser.
- src/prism.tsx, src/argus.tsx, src/rustyfiles.tsx — встроенные веб-версии приложений из Rustyard.
- src/utils/browser.ts — скачивание файлов, копирование в буфер и форматирование размера.
- src/icons.tsx — иконки и реестр приложений.
- src/index.css — темы и адаптивные стили.
- src/onboarding/Welcome.tsx и src/onboarding/welcome.css — мастер первого запуска, живое превью и анимации.
- src/i18n/ — 11 языков, провайдер, `Intl`-форматирование; src/i18n/messages/ — словари (ru — исходные строки и триггеры команд, en — полный fallback, остальные — ручное ядро `*-apps.ts` + машинно-переведённый хвост).
- src/appCatalog.ts — каталог приложений, пресеты и категории для мастера и настроек.
- src/settings.ts — схема `rustic-options` и нормализация сохранённых настроек.
- scripts/check-i18n.mjs — проверка словарей (`npm run check:i18n`).
- public/sunset.jpg — обои.
- public/apps/ — логотипы Rustyard, Argus, Prism и rustyfiles.

## Третьи стороны

- Rustyard — MIT, [rustyardorg/rustyard](https://github.com/rustyardorg/rustyard); логотип из `crates/rustyard/assets/logo-256.png`. Данные каталога принадлежат Rustyard и обновляются через его открытый API.
- Argus — AGPL-3.0, [Ray-lea/Argus](https://github.com/Ray-lea/Argus); логотип из `resources/icons/logo-48.svg`.
- Prism — MIT, [FortoGraphy/prism-download-manager](https://github.com/FortoGraphy/prism-download-manager); иконка из `assets/brand/png/app-icon-256.png`.
- rustyfiles — MIT, [gelenmedya/rustyfiles](https://github.com/gelenmedya/rustyfiles); иконка из `crates/rf-app/assets/rustyfiles.png`.

Названия и логотипы принадлежат их авторам. Веб-версии Argus, Prism и rustyfiles в RustonOS — независимые реализации для браузера, а не официальные сборки этих приложений.
