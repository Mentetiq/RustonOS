# RustonOS (alpha) — ядро Linux + веб-прототип оболочки

Репозиторий первой альфы RustonOS. Здесь два слоя:

- **`kernel/`** — сборка ядра Linux 6.18.68 LTS для x86_64 под QEMU: минимальная конфигурация, проверочная initramfs и GitHub Actions workflow, который собирает `bzImage` и `initramfs.cpio.gz`. Это этап «только ядро»: без userland, оболочки и дистрибутива.
- **Корень репозитория** — интерактивный веб-прототип рабочей среды (TypeScript, React, Tailwind CSS, Vite): окна, док, рабочие столы, приложения и интеграция с Rustyard. Приложение Clock при этом написано на Rust и собирается в WebAssembly. Это дизайн-макет и будущая оболочка, а не загрузочная ОС; Rust-композитора, WebKitGTK-хоста, ISO и установщика пока нет.

## Ядро Linux

Подробности — в [`kernel/README.md`](kernel/README.md).

- Версия: Linux 6.18.68 LTS (`kernel/version`), SHA-256 тарбола проверяется при сборке.
- Конфигурация: `kernel/configs/rustonos-qemu.config` поверх `tinyconfig` — serial-консоль `ttyS0`, initramfs, ELF, proc/sysfs/devtmpfs, ACPI poweroff, PCI + virtio (blk, net, console), ext4, базовая сеть; без модулей и отладочной информации. Localversion: `6.18.68-rustonos`.
- Initramfs: статический `/init` (`kernel/init/init.c`) монтирует `/proc`, `/sys`, `/dev`, печатает сведения о ядре и выключает машину.
- Сборка: `bash kernel/build.sh` в Linux/WSL или workflow **Kernel** в GitHub Actions. Артефакты: `bzImage`, `initramfs.cpio.gz`, `config`, `System.map`, `SHA256SUMS`, `BUILD-INFO` (в `kernel/out/`, не коммитятся).

## Дистрибутив (alpha)

Первый загрузочный образ RustonOS — `distro/` (подробности в [`distro/README.md`](distro/README.md)):

- собирается workflow **Distro** в GitHub Actions (артефакт `rustonos-distro`: `rustonos-alpha.qcow2` для QEMU, `rustonos-alpha.vdi` для VirtualBox, `SHA256SUMS`, `BUILD-INFO`);
- внутри: наше ядро `6.18.68-rustonos` (virtio-blk/net, AHCI/SATA, vmwgfx, боховский DRM, USB HID), Debian 12 bookworm (minbase), systemd, Xorg (fbdev), openbox и Chromium в kiosk-режиме с собранной веб-оболочкой `/opt/rustonos`;
- **`rustonos-sysd`** — нативный демон на Rust (`crates/sysd`, без внешних зависимостей, ~280 КБ): `GET /api/system` отдаёт нагрузку CPU, память, uptime, процессы из `/proc`, `POST /api/power` принимает только `reboot`/`poweroff`/`lock` (loopback `127.0.0.1:8082`, проверка Host/Origin, CORS только для локальной оболочки). Сервис `rustonos-sysd.service`;
- **`rustonos-appd`** — установщик приложений из вшитого каталога 73 позиций на `127.0.0.1:8081` (с CORS для `http://127.0.0.1:8080`, чтобы кнопки «Установить» работали из kiosk-браузера);
- автологин `ruston` на tty1 → `startx` → Chromium открывает `http://127.0.0.1:8080/` на весь экран: обои, верхняя панель, док, Rustic AI и остальные приложения;
- запуск в QEMU: `qemu-system-x86_64 -m 3072 -smp 2 -vga std -drive file=distro/out/rustonos-alpha.qcow2,format=qcow2,if=virtio -netdev user,id=n0 -device virtio-net-pci,netdev=n0`;
- запуск в VirtualBox: `distro\run-vbox.cmd` (или `.\distro\run-vbox.ps1`) — VM с SATA/AHCI, VMSVGA и VDI-диском; root в GRUB ищется по `root=PARTUUID=…` (без initramfs ядро понимает именно PARTUUID, а не UUID ФС), поэтому образ работает и на virtio, и на SATA.

Ограничения alpha: только BIOS/MBR; драйверы реального ПК (NVMe, Wi-Fi, GPU NVIDIA) не включены; установщика на диск и UEFI пока нет.

## Запуск веб-прототипа

Нужны Node.js 22.12+ и npm. Из корня распакованного проекта выполните `npm ci`, затем `npm run dev`. Откройте адрес из консоли. Для проверки типов — `npx tsc --noEmit`. Для релизной сборки — `npm run build`, для просмотра — `npm run preview`. Раздавайте всю папку dist по HTTP, включая обои и папку `apps/` с логотипами; WASM-модуль Clock в релизной сборке уже встроен в `dist/index.html` и отдельных файлов не требует.

Для пересборки только Clock на Rust нужны `rustup` с целью `wasm32-unknown-unknown` и `wasm-pack` в `PATH`; затем `npm run build:clock` (релиз + `wasm-opt`, около 1,5 МБ WASM вместе со встроенной базой часовых поясов IANA). Если `wasm-opt` недоступен, `npm run build:clock -- --no-opt` соберёт без оптимизации. Обычные `npm run build` и CI дистрибутива Rust не требуют: сгенерированные `src/clock-wasm/` уже лежат в репозитории.

## Первый запуск (Welcome) и языки

При первом открытии RustonOS показывает полноэкранный мастер настройки: **язык → приложения → тема → готово**. Он живёт в `src/onboarding/` и применяет выбор черновиком ко всей оболочке, но записывает его в `localStorage` только после кнопки «Войти в RustonOS». Живое превью справа — миниатюра настоящего рабочего стола: те же обои, таскбар с крабом, треем и часами, ярлыки, док с кнопкой запуска и окно Rustic AI (если приложение выбрано), в том же порядке и с теми же цветами, что и в оболочке.

- **Языки (11):** стандартный язык первого запуска — **English** (не зависит от языка браузера); далее English, Русский, Deutsch, Français, Español, Português (Brasil), Polski, Türkçe, 简体中文, 日本語 и العربية (RTL). Каталог языков — `src/i18n/locales.ts`, словари — `src/i18n/messages/`.
- **Приложения:** только реальные приложения из [`apps/catalog.json`](apps/catalog.json) (54 выбираемых позиции: приложения, набор ArtCraft и собственные проекты с GitHub) — со своими логотипами из `public/settings/assets/logos/` и без переименования upstream. «Минимум» = ядро + Firefox + WezTerm, «Комфорт» (13, по умолчанию) добавляет Qwark, RSCode, Prism, Clock, Skykeep, kalker, rusty-painter и apexshot, «Всё» = весь каталог. **Ядро `Settings`, `rustyfiles` и `Rustyard` (Store) всегда установлено и не отключается.** Прежние выдуманные Rustic-приложения (Files/Browser/Terminal/AI/Code/Notes/…) из каталога и дока убраны; ярлыки «Домашняя / Документы / Корзина» с рабочего стола удалены. Для нативных приложений без веб-сборки открывается карточка с логотипом, лицензией, ссылкой на GitHub и командой установки; кнопка «Запустить» в образе вызывает `rustonos-appd /api/launch` (фиксированный белый список бинарников), а вне образа показывает подсказку. Выбор хранится в `rustic-options.installed`.
- **Тема:** тёмная или светлая, применяется сразу и переключает панель, док, окна и превью; обои остаются прежними, как в оболочке.
- **Связь с Ruston Settings:** над встроенной WASM-панелью Settings находится нативная полоса RustonOS с выбором языка, счётчиком и иконками набора приложений и кнопками «Изменить набор» (открывает Welcome сразу на шаге приложений) и «Пройти приветствие заново» (с первого шага). Общий `rustic-options` и `localStorage['ruston-settings']` синхронизируются в обе стороны: смена языка в нативном селекторе применяется к оболочке, Welcome и iframe Settings; выбор в самом iframe возвращается в оболочку. В конце Welcome кнопка «Открыть Ruston Settings» завершает настройку и сразу открывает Settings. Повторный запуск можно отменить (Esc) — тогда черновик не сохраняется. Для разработки: `/?welcome=1`.
- **Хранение:** `rustic-options` содержит `locale`, `installed`, `light`, `onboarded`, `hue`, `motion`, `size`, `volume`, `brightness`. Старые сохранения нормализуются в `src/settings.ts`.
- **Локализация:** оболочка, мастер, каталог приложений и все встроенные приложения переведены на все 11 языков (595 строк на локаль). Приветствие, оболочка и часто используемые экраны переведены вручную; длинный хвост подписей внутри приложений — машинный перевод с защитой брендов и плейсхолдеров, перед публичным релизом желательна вычитка носителями. Строгая проверка полноты и плейсхолдеров — `npm run check:i18n -- --strict`.
- **RTL:** арабский переключает `dir="rtl"` у `<html>`; мастер, оболочка и основные окна используют логические CSS-свойства. В дистрибутив добавлены шрифты `fonts-noto-core` и `fonts-noto-cjk` для арабского, китайского и японского.

## Приложения

Полный каталог с выбранными основами, лицензиями и статусами — в [`APPS.md`](APPS.md).

### Встроенный каталог и установщик (73 позиции)

Машинный каталог всех ссылок из обсуждения лежит в [`apps/catalog.json`](apps/catalog.json): 73 записи с номером, upstream-ссылкой, лицензией, слотом/альтернативами и безопасным рецептом установки (`apt`, `cargo`, `rustyard`). В образе он копируется в `/opt/rustonos/catalog.json` и доступен из трёх мест:

- **Rustic Store → «Список RustonOS · 73»** (`src/upstreamCatalog.tsx`) — поиск по названию, задаче и ссылке, фильтр по категориям, статус установки, кнопка «Установить» / «Удалить» или команда для ручной установки.
- **Сервис `rustonos-appd.service`** (`distro/rootfs-overlay/opt/rustonos/appd.py`) — только `127.0.0.1:8081`, без произвольных команд: выполняются только рецепты из белого списка каталога; установка идёт в фоновой задаче с журналом (`GET /api/jobs/<id>`).
- **CLI `rustonos-apps`** внутри образа: `list [query]`, `show <id|n>`, `status`, `install <id...>`, `remove <id...>`.

Ничего стороннего в образ не предустанавливается: выбор делается в Welcome / Store. Приложения с GitHub сохраняют свои имена; библиотеки (`crossterm`, `tracing`, `tokimo`, `lsblk-rs` и др.), референсы и серверы помечены отдельным `kind` и не ставятся как окна.

- **Ядро (всегда установлено, нельзя отключить/удалить):** `Settings` (Ruston-Settings, WASM), `rustyfiles` (проводник), `Rustyard` (Store × Rustyard).
- **Встроенные веб-версии приложений из каталога:** `rustyfiles`, `Argus`, `Prism`, `Clock` (Rust/Leptos WASM: часы, таймер, секундомер, будильники, 34 города/26 стран, 11 языков), `Qwark` (ассистент), `Settings`, `Rustyard`.
- **Остальные приложения каталога** (Firefox, WezTerm, Zed, RSCode, Lapce, Ruffle, music-cli, rusty-painter, Pixelorama, clipcat, apexshot, Skykeep, kalker, blue-recorder, ArtCraft/FontCraft/…, Typst, Clash Verge Rev, RustDesk, Odilia, Ferrokey, rustdesk и др.) — настоящие нативные приложения с GitHub: в оболочке у них родные логотипы и карточка приложения, в образе их ставит Rustyard/`rustonos-appd` и запускает `/api/launch` (фиксированный белый список: firefox-esr, wezterm, zed, lapce, ruffle, rusty-painter, pixelorama, skykeep, kalker, blue-recorder, apexshot, rusnapshot, rustdesk, odilia, ferrokey, clash-verge, yoinks).
- **Clock** — приложение на Rust (Leptos → WebAssembly) с аналоговым циферблатом, таймером, секундомером и будильниками; движок работает в фоне при закрытом окне, состояние переживает перезагрузку (`rustonos.clock.v1`), настройки часового пояса — `rustonos.clock.settings.v1`. Интерфейс переведён на все 11 языков; язык следует за локалью оболочки. Кнопка с шестерёнкой открывает настройки времени (системный пояс или 34 города в 26 странах, летнее время через `chrono-tz`).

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

- **Док внизу** показывает все установленные приложения (без лимита в 8 иконок): кнопка-лаунчер слева, закреплённые Файлы/Браузер/Store/Часы, остальные по порядку, Settings отдельной группой. У запущенных приложений — точка, у активного — акцентная полоска. Наведение поднимает иконку с масштабированием (настраивается в Settings → Док), соседние иконки слегка приподнимаются, запуск даёт bounce-анимацию. Правый клик по иконке закрывает окно приложения. Всплывающая подсказка показывает имя и состояние («Открыто» / «Свернуто»). На узких экранах док прокручивается по горизонтали.
- **Лаунчер** (кнопка-сетка в доке или краб в верхней панели): поиск по приложениям и документам, группы «Система», «Работа и учёба», «Творчество и медиа», «Rustyard», счётчик установленных приложений.
- **Сверху справа**: поиск (Ctrl+K), трей, быстрые настройки (яркость, громкость, тема, ночной свет, «Не беспокоить», блокировка, переключатель рабочих столов, статус `rustonos-sysd`) и отдельная кнопка «Питание» — заблокировать, перезагрузить, выключить. В образе команды выполняет `rustonos-sysd`, в браузере показывается подсказка.
- **Экран блокировки**: крупные часы, дата, пользователь; разблокировка кликом, Enter, пробелом или Esc. `Alt+Tab` переключает окна текущего рабочего стола, `Ctrl+K` — поиск, `Super+Space` / `Alt+Space` / `Ctrl+Space` — ассистент (если сочетание не перехвачено системой).
- Двойной щелчок по заголовку разворачивает окно. Значок активного приложения в доке сворачивает и восстанавливает его. Три рабочих стола выбираются в верхней строке. Повторный запуск приложения переносит существующее окно на текущий стол.
- **Производительность:** тик часов вынесен в отдельный `NowContext` (`src/now.ts`), поэтому раз в секунду перерисовываются только часы и календарь, а не все окна; контекст `System` мемоизирован, тяжёлые окна не перерисовываются при перетаскивании других окон. Rust Clock собран WASM, `rustonos-sysd` читает `/proc` без аллокаций на запрос.
- Контекстное меню рабочего стола: полный экран, настройки и ZIP. Архив не содержит сам себя. Для обновления ссылки на скачивание соберите архив из корня до запуска сборки (без артефактов `kernel/out`, `kernel/.work`, `distro/out`, `distro/.work`): `zip -r public/RustonOS.zip .gitattributes .gitignore README.md APPS.md index.html package*.json tsconfig.json vite.config.ts Cargo.toml Cargo.lock crates scripts src public/sunset.jpg public/apps public/settings kernel/README.md kernel/build.sh kernel/version kernel/configs kernel/init distro/README.md distro/build.sh distro/rootfs-overlay distro/screenshot-alpha.png distro/run-vm.ps1 distro/run-vm.cmd distro/run-vbox.ps1 distro/run-vbox.cmd .github`.
- Команды ассистента: «открой терминал», «найди main», «проверь систему», «светлая тема». Голосовой ввод зависит от браузера, может использовать сетевую службу и требует разрешения.
- Для диалога запустите локальную Ollama с загруженной моделью. Укажите точное имя модели в Ruston Settings. Браузеру нужен доступ к http://localhost:11434/api/chat с адреса веб-приложения. В этом режиме при запросе к модели отправляется текущая история переписки. При отключении модели очистите поле. Модель не исполняет команды и не получает доступ к файлам.

## Границы версии

Clock работает, пока открыта страница RustonOS: будильник не разбудит при полностью закрытом браузере или выключенном компьютере, а после долгого простоя страницы отметит пропущенный сигнал вместо позднего звонка (в пределах двух минут после срабатывания звонок ещё прозвучит). Секундомер после перезагрузки начинается заново; таймер и будильники восстанавливаются. Будильники интерпретируют время в выбранном часовом поясе (по умолчанию — системном); при смене пояса ближайшие срабатывания пересчитываются сразу, а уже идущий таймер продолжает отсчёт по абсолютному времени. Для звука после перезагрузки браузер может попросить нажать «Включить звук» на экране звонка. Виртуальные документы, настройки, закладки, история Clipboard и URL вкладок хранятся в localStorage этого браузера. Заметки сохраняйте вручную перед закрытием окна. Для экспорта используйте «Скачать» в редакторе. Rustic Vault шифрует записи мастер-паролем, но остаётся демонстрационным хранилищем в браузере, а не полноценным менеджером паролей: мастер-пароль не сохраняется, а восстановить забытый пароль невозможно. Терминал исполняет только встроенные команды (help), монитор показывает окна веб-приложения, а в образе с `rustonos-sysd` — ещё и реальные нагрузку CPU, память, uptime и число процессов; кнопки питания в браузере вне образа являются демонстрацией и показывают подсказку. Браузер основан на iframe: сайты могут запрещать встраивание, используйте кнопку открытия во внешней вкладке. Rustic Store и стартовая страница Rustic Browser обращаются к внешним адресам api.rustyard.store и rustyard.store (и загружают аватары GitHub для карточек приложений); без сети они работают по кэшу и встроенному офлайн-снимку. Rustic Store не устанавливает системные пакеты: настоящая установка выполняется командой `rustyard install <id>` в RustOS. Prism скачивает файлы силами браузера, поэтому сайты без CORS доступны только по ссылке «Открыть напрямую». rustyfiles работает с реальными папками только в Chromium-браузерах на localhost/HTTPS после явного выбора папки. Переключатели, яркость и громкость действуют в пределах прототипа. Archive, Media и Paint работают только с файлами, которые вы им явно передали, а Screenshot и Clipboard требуют разрешения браузера и доступны на localhost или по HTTPS.

## Структура

- src/App.tsx — оболочка, управление окнами, рабочие столы, состояние, поиск и уведомления.
- src/shell.css — новый док, лаунчер, быстрые настройки, панель питания, экран блокировки и панель системного монитора.
- src/now.ts — отдельный контекст часов для календаря (меньше перерисовок).
- src/system.tsx — клиент `rustonos-sysd`: `/api/system`, `/api/power` и хук `useSystemInfo`.
- crates/sysd/ — нативный Rust-демон системы (метрики `/proc`, безопасные `reboot`/`poweroff`/`lock`, без внешних зависимостей; `cargo test -p rustonos-sysd`).
- distro/rootfs-overlay/etc/systemd/system/rustonos-sysd.service — systemd-юнит демона (loopback `127.0.0.1:8082`, hardening).
- distro/run-vbox.ps1, distro/run-vbox.cmd — запуск/создание VM в VirtualBox (VDI, SATA/AHCI, VMSVGA).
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
- Cargo.toml, Cargo.lock, crates/clock-core/ — чистое ядро Clock на Rust без браузера (таймер, секундомер, будильники, часовые пояса и летнее время, тесты `cargo test -p rustonos-clock-core`).
- crates/clock-app/ — UI Clock на Leptos и браузерный рантайм (планировщик, localStorage, Web Audio, фокус, i18n на 11 языков в `src/i18n.rs`, `timezone.rs` — IANA-пояса через `chrono-tz`, список городов/стран и поиск, `ui/time_settings.rs` — диалог настроек времени); `style.css` лежит рядом и импортируется адаптером.
- src/clock/ClockApp.tsx и src/clock/runtime.ts — тонкий React-адаптер: контейнер, загрузка WASM, локаль, событие `rustonos:clock-attention` и закрытие окна.
- src/clock-wasm/ — сгенерированные wasm-bindgen `clock.js`, `clock.d.ts` и `clock_bg.wasm` (пересобираются `npm run build:clock`).
- scripts/build-clock.mjs — сборка Rust Clock в WebAssembly (`npm run build:clock`).
- public/sunset.jpg — обои.
- public/apps/ — логотипы Rustyard, Argus, Prism и rustyfiles.

## Третьи стороны

- Rustyard — MIT, [rustyardorg/rustyard](https://github.com/rustyardorg/rustyard); логотип из `crates/rustyard/assets/logo-256.png`. Данные каталога принадлежат Rustyard и обновляются через его открытый API.
- Argus — AGPL-3.0, [Ray-lea/Argus](https://github.com/Ray-lea/Argus); логотип из `resources/icons/logo-48.svg`.
- Prism — MIT, [FortoGraphy/prism-download-manager](https://github.com/FortoGraphy/prism-download-manager); иконка из `assets/brand/png/app-icon-256.png`.
- rustyfiles — MIT, [gelenmedya/rustyfiles](https://github.com/gelenmedya/rustyfiles); иконка из `crates/rf-app/assets/rustyfiles.png`.
- Clock использует Leptos (MIT), wasm-bindgen, js-sys, web-sys (MIT/Apache-2.0), serde и serde_json (MIT/Apache-2.0), chrono и chrono-tz (MIT/Apache-2.0) с базой часовых поясов IANA.

Названия и логотипы принадлежат их авторам. Веб-версии Argus, Prism и rustyfiles в RustonOS — независимые реализации для браузера, а не официальные сборки этих приложений.
