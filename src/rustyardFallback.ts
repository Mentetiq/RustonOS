// ?????? ???????? Rustyard (api.rustyard.store) ?? 2026-12-19.
// ???????????? ?????? ??? ??????-??????, ???? API ??????????.
import type { RyApp, RyAppDetail } from "./rustyard";

export const RY_FALLBACK_DETAILS: Record<string, RyAppDetail> = {
  "argus": {
    "id": "argus",
    "name": "Argus",
    "kind": "application",
    "gui": true,
    "description": "A modern task manager for Windows.",
    "category": "system",
    "replaces": [
      {
        "name": "Windows Task Manager",
        "id": "task-manager",
        "relation": "direct",
        "notes": "Ctrl+Shift+Esc still opens the Windows one until you turn that on in Argus (Settings, Permissions).",
        "compared_on": null,
        "checked": null
      }
    ],
    "platforms": [
      "windows"
    ],
    "latest_version": "v0.9.1",
    "released_at": "2026-12-17T20:01:33Z",
    "stars": 26725,
    "license": "AGPL-3.0",
    "rust_percent": 78,
    "partly_rust": false,
    "unofficial": null,
    "new_project": false,
    "archived": false,
    "repository": "https://github.com/Ray-lea/Argus",
    "homepage": "https://argustask.com",
    "packages": {
      "winget": "Ray-lea.Argus"
    },
    "page": "https://rustyard.store/apps/argus/",
    "install": "rustyard install argus",
    "binaries": [],
    "files": [
      {
        "name": "Argus_0.9.1_arm64-setup.exe",
        "url": "https://github.com/Ray-lea/Argus/releases/download/v0.9.1/Argus_0.9.1_arm64-setup.exe",
        "size": 12971257,
        "sha256": "484ab42f009af91e832ea0d91dd8c7fed69af8c88fb832115d1f0fcbe7350423"
      },
      {
        "name": "Argus_0.9.1_arm64.exe",
        "url": "https://github.com/Ray-lea/Argus/releases/download/v0.9.1/Argus_0.9.1_arm64.exe",
        "size": 54334976,
        "sha256": "ccbdd00e3eb15de7643af1c1be4555e1bb2d155b7f01a16e1f401d69706cb77d"
      },
      {
        "name": "Argus_0.9.1_x64-setup.exe",
        "url": "https://github.com/Ray-lea/Argus/releases/download/v0.9.1/Argus_0.9.1_x64-setup.exe",
        "size": 15117731,
        "sha256": "8c77e69b1467583408d2921f0a025a4cd51c494456d05f90190c26233b3af918"
      },
      {
        "name": "Argus_0.9.1_x64.exe",
        "url": "https://github.com/Ray-lea/Argus/releases/download/v0.9.1/Argus_0.9.1_x64.exe",
        "size": 60072448,
        "sha256": "5a31d747612d70aaa94b4ea3822defb1ca948f0c1aa236446dc56589cd53d541"
      },
      {
        "name": "SHA256SUMS.txt",
        "url": "https://github.com/Ray-lea/Argus/releases/download/v0.9.1/SHA256SUMS.txt",
        "size": 1634,
        "sha256": null
      }
    ],
    "tested": [
      {
        "platform": "windows-x86_64",
        "os": "windows",
        "arch": "x86_64",
        "version": "v0.9.1",
        "outcome": "starts",
        "tested_at": "2026-12-18T23:20:25Z",
        "detail": null
      },
      {
        "platform": "windows-aarch64",
        "os": "windows",
        "arch": "aarch64",
        "version": "v0.9.1",
        "outcome": "starts",
        "tested_at": "2026-12-18T23:18:46Z",
        "detail": null
      }
    ]
  },
  "prism": {
    "id": "prism",
    "name": "Prism",
    "kind": "application",
    "gui": true,
    "description": "A download manager with up to 32 connections per file, browser integration, video and audio grabbing, torrents and resume after crashes.",
    "category": "productivity",
    "replaces": [
      {
        "name": "Internet Download Manager",
        "id": "idm",
        "relation": "direct",
        "notes": null,
        "compared_on": null,
        "checked": null
      }
    ],
    "platforms": [
      "windows",
      "macos",
      "linux"
    ],
    "latest_version": "v1.4.1",
    "released_at": "2026-12-18T16:40:08Z",
    "stars": 5769,
    "license": "MIT",
    "rust_percent": 44,
    "partly_rust": false,
    "unofficial": null,
    "new_project": false,
    "archived": false,
    "repository": "https://github.com/FortoGraphy/prism-download-manager",
    "homepage": "https://prismdl.site",
    "packages": {},
    "page": "https://rustyard.store/apps/prism/",
    "install": "rustyard install prism",
    "binaries": [],
    "files": [
      {
        "name": "Prism_1.4.1_aarch64.dmg",
        "url": "https://github.com/FortoGraphy/prism-download-manager/releases/download/v1.4.1/Prism_1.4.1_aarch64.dmg",
        "size": 20984454,
        "sha256": "dd878bae2e9b52413c954c2bdd7e4d95eae5d0f89372f6cea2137ae71ff3959b"
      },
      {
        "name": "Prism_1.4.1_amd64.AppImage",
        "url": "https://github.com/FortoGraphy/prism-download-manager/releases/download/v1.4.1/Prism_1.4.1_amd64.AppImage",
        "size": 100973048,
        "sha256": "91fae9d52f63ce28b4110dbbd5622ffd371736b6bae71bc7d14b5052aef17e70"
      },
      {
        "name": "Prism_1.4.1_x64-setup.exe",
        "url": "https://github.com/FortoGraphy/prism-download-manager/releases/download/v1.4.1/Prism_1.4.1_x64-setup.exe",
        "size": 14632006,
        "sha256": "bae3166c0c163735cf62a7294b16bb610ca2aba2464fd8afe05ae4a17f874238"
      },
      {
        "name": "Prism_1.4.1_x64.dmg",
        "url": "https://github.com/FortoGraphy/prism-download-manager/releases/download/v1.4.1/Prism_1.4.1_x64.dmg",
        "size": 22147046,
        "sha256": "cb133267ae79d1eedc1b163f939754ca38e798c789c9c9cc23df5c8cb11173d5"
      },
      {
        "name": "SHA256SUMS.txt",
        "url": "https://github.com/FortoGraphy/prism-download-manager/releases/download/v1.4.1/SHA256SUMS.txt",
        "size": 1094,
        "sha256": null
      }
    ],
    "tested": [
      {
        "platform": "macos-x86_64",
        "os": "macos",
        "arch": "x86_64",
        "version": "v1.4.1",
        "outcome": "starts",
        "tested_at": "2026-12-19T01:22:48Z",
        "detail": null
      },
      {
        "platform": "macos-aarch64",
        "os": "macos",
        "arch": "aarch64",
        "version": "v1.4.1",
        "outcome": "starts",
        "tested_at": "2026-12-19T01:21:00Z",
        "detail": null
      },
      {
        "platform": "linux-x86_64",
        "os": "linux",
        "arch": "x86_64",
        "version": "v1.4.1",
        "outcome": "starts",
        "tested_at": "2026-12-19T01:17:08Z",
        "detail": null
      }
    ]
  },
  "rustyfiles": {
    "id": "rustyfiles",
    "name": "rustyfiles",
    "kind": "application",
    "gui": true,
    "description": "A fast file manager for Windows and macOS that never freezes: tabs, dual panes, archives as folders, Quick Look-style previews. A File Explorer and Finder alternative written in Rust.",
    "category": "productivity",
    "replaces": [
      {
        "name": "File Explorer",
        "id": "file-explorer",
        "relation": "partial",
        "notes": "Tabs, dual panes, archives as folders and previews; Windows 11 only. Not code-signed yet, and some antivirus programs, including Microsoft Defender, flag the download as a trojan. The developer says this is a false positive.",
        "compared_on": null,
        "checked": null
      },
      {
        "name": "Finder",
        "id": "finder",
        "relation": "partial",
        "notes": "Tabs, dual panes, archives as folders and previews; needs macOS 26. The Mac version is a beta.",
        "compared_on": null,
        "checked": null
      }
    ],
    "platforms": [
      "windows",
      "macos",
      "linux"
    ],
    "latest_version": "v1.3.1",
    "released_at": "2026-12-19T07:18:05Z",
    "stars": 15184,
    "license": "MIT",
    "rust_percent": 94,
    "partly_rust": false,
    "unofficial": null,
    "new_project": false,
    "archived": false,
    "repository": "https://github.com/gelenmedya/rustyfiles",
    "homepage": "https://rustyfiles.com",
    "packages": {},
    "page": "https://rustyard.store/apps/rustyfiles/",
    "install": "rustyard install rustyfiles",
    "binaries": [],
    "files": [
      {
        "name": "rustyfiles-linux-x86_64.AppImage",
        "url": "https://github.com/gelenmedya/rustyfiles/releases/download/v1.3.1/rustyfiles-linux-x86_64.AppImage",
        "size": 58296824,
        "sha256": "58fd8587dfc117d99fe4d1dcaf00dd74060c9e4c5eb0c2eaf6170cb5e4c9aecf"
      },
      {
        "name": "rustyfiles-mac.dmg",
        "url": "https://github.com/gelenmedya/rustyfiles/releases/download/v1.3.1/rustyfiles-mac.dmg",
        "size": 21018004,
        "sha256": "d4344486219caa9f8539788d8e0dd2de269556cc8a4f2c8368192896899b6c48"
      },
      {
        "name": "rustyfiles-win-Setup.exe",
        "url": "https://github.com/gelenmedya/rustyfiles/releases/download/v1.3.1/rustyfiles-win-Setup.exe",
        "size": 75872096,
        "sha256": "ef319d53a684feb231fae9c14ce31d587f7566381c9ca2c77efe141ae7e94343"
      },
      {
        "name": "rustyfiles-linux-SHA256SUMS",
        "url": "https://github.com/gelenmedya/rustyfiles/releases/download/v1.3.1/rustyfiles-linux-SHA256SUMS",
        "size": 287,
        "sha256": null
      }
    ],
    "tested": [
      {
        "platform": "macos-x86_64",
        "os": "macos",
        "arch": "x86_64",
        "version": "v1.3.1",
        "outcome": "fails",
        "tested_at": "2026-12-19T10:11:46Z",
        "detail": "RustyFiles did not start: dyld[2564]: Library not loaded: /usr/lib/swift/libswift_DarwinFoundation1.dylib Referenced from: <B292771D-490A-32DD-A068-C31B7BA741BE> /private/var/folders/kl/lhh6k5f533nfshpqxfwsbm7r0000gn/T/rustyard-compat-1939/rustyfiles/Applications/rustyfiles.app/Contents/MacOS/Rusty…"
      },
      {
        "platform": "macos-aarch64",
        "os": "macos",
        "arch": "aarch64",
        "version": "v1.3.1",
        "outcome": "fails",
        "tested_at": "2026-12-19T10:11:29Z",
        "detail": "RustyFiles did not start: dyld[1350]: Library not loaded: /usr/lib/swift/libswift_DarwinFoundation1.dylib Referenced from: <4CC61925-9423-320C-A100-EED0CC859EF3> /private/var/folders/q5/xlpmsm3s0x30clpb_kxky0lr0000gn/T/rustyard-compat-1026/rustyfiles/Applications/rustyfiles.app/Contents/MacOS/Rusty…"
      },
      {
        "platform": "linux-x86_64",
        "os": "linux",
        "arch": "x86_64",
        "version": "v1.3.1",
        "outcome": "starts",
        "tested_at": "2026-12-19T10:11:25Z",
        "detail": null
      }
    ]
  }
};

export const RY_FALLBACK_POPULAR: RyApp[] = [{"alternative_to":null,"archived":false,"category":"system","description":"A desktop client for the Clash Meta (mihomo) proxy core, with profiles, rules and a system proxy switch.","gui":true,"homepage":"https://www.clashverge.dev","id":"clash-verge","install":"rustyard install clash-verge","kind":"application","latest_version":"v2.6.0","license":"GPL-3.0","name":"Clash Verge Rev","new_project":false,"packages":{"homebrew-cask":"clash-verge-rev","winget":"ClashVergeRev.ClashVergeRev"},"page":"https://rustyard.store/apps/clash-verge/","partly_rust":false,"platforms":["windows","macos","linux"],"released_at":"2026-12-15T10:03:04Z","replaces":[{"checked":"2026-12-19","compared_on":"windows","id":"clash-for-windows","name":"Clash for Windows","notes":"Runs Clash profiles and subscriptions with the Mihomo core, with a system proxy switch, TUN mode and rule and proxy group settings, on Windows, macOS and Linux. Clash for Windows itself stopped being developed in 2023. Profile changes that Clash for Windows made with its Parsers and Mixin settings have to be redone with Clash Verge Rev's Merge and Script profiles. Compared from both projects' doc…","relation":"partial"}],"repository":"https://github.com/clash-verge-rev/clash-verge-rev","rust_percent":46,"stars":165848,"unofficial":null},{"alternative_to":null,"archived":false,"category":"development","description":"A desktop app that switches API providers and manages MCP servers, skills and prompts for Claude Code, Codex, Gemini CLI, OpenCode and other AI coding tools.","gui":true,"homepage":"https://ccswitch.io","id":"cc-switch","install":"rustyard install cc-switch","kind":"application","latest_version":"v4.0.58","license":"MIT","name":"CC Switch","new_project":false,"packages":{"homebrew-cask":"cc-switch","winget":"farion1231.CC-Switch"},"page":"https://rustyard.store/apps/cc-switch/","partly_rust":false,"platforms":["windows","macos","linux"],"released_at":"2026-12-18T14:45:53Z","replaces":[],"repository":"https://github.com/farion1231/cc-switch","rust_percent":63,"stars":162480,"unofficial":null},{"alternative_to":null,"archived":false,"category":"development","description":"Coding agent that runs in your terminal","gui":false,"homepage":null,"id":"codex","install":"rustyard install codex","kind":"application","latest_version":"rust-v0.179.0","license":"Apache-2.0","name":"Codex","new_project":false,"packages":{},"page":"https://rustyard.store/apps/codex/","partly_rust":false,"platforms":["windows","macos","linux"],"released_at":"2026-12-17T22:51:58Z","replaces":[{"checked":null,"compared_on":null,"id":"claude-code","name":"Claude Code","notes":"Terminal coding agent from OpenAI; works with OpenAI models and needs an OpenAI account or API key.","relation":"partial"}],"repository":"https://github.com/openai/codex","rust_percent":97,"stars":139125,"unofficial":null},{"alternative_to":null,"archived":false,"category":"productivity","description":"An open-source remote desktop application designed for self-hosting, as an alternative to TeamViewer.","gui":true,"homepage":"https://rustdesk.com","id":"rustdesk","install":"rustyard install rustdesk","kind":"application","latest_version":"1.5.5","license":"AGPL-3.0","name":"RustDesk","new_project":false,"packages":{"flatpak":"com.rustdesk.RustDesk","homebrew-cask":"rustdesk","pacman":"rustdesk"},"page":"https://rustyard.store/apps/rustdesk/","partly_rust":false,"platforms":["windows","macos","linux"],"released_at":"2026-12-08T11:40:02Z","replaces":[{"checked":null,"compared_on":null,"id":"teamviewer","name":"TeamViewer","notes":"Remote access with self-hostable servers; some commercial TeamViewer features are missing.","relation":"partial"}],"repository":"https://github.com/rustdesk/rustdesk","rust_percent":69,"stars":136326,"unofficial":null},{"alternative_to":null,"archived":false,"category":"development","description":"A modern runtime for JavaScript and TypeScript.","gui":false,"homepage":"https://deno.com","id":"deno","install":"rustyard install deno","kind":"application","latest_version":"v2.9.9","license":"MIT","name":"Deno","new_project":false,"packages":{"cargo":"deno","homebrew":"deno","pacman":"deno","scoop":"deno","winget":"DenoLand.Deno"},"page":"https://rustyard.store/apps/deno/","partly_rust":false,"platforms":["windows","macos","linux"],"released_at":"2026-12-09T10:38:30Z","replaces":[{"checked":null,"compared_on":null,"id":"node","name":"Node.js","notes":"Largely Node-compatible, but some npm packages and Node APIs behave differently.","relation":"partial"}],"repository":"https://github.com/denoland/deno","rust_percent":61,"stars":109141,"unofficial":null},{"alternative_to":null,"archived":false,"category":"development","description":"Code at the speed of thought – Zed is a high-performance, multiplayer code editor from the creators of Atom and Tree-sitter.","gui":true,"homepage":"https://zed.dev","id":"zed","install":"rustyard install zed","kind":"application","latest_version":"v1.33.0","license":null,"name":"Zed","new_project":false,"packages":{"flatpak":"dev.zed.Zed","homebrew-cask":"zed","pacman":"zed","winget":"ZedIndustries.Zed"},"page":"https://rustyard.store/apps/zed/","partly_rust":false,"platforms":["windows","macos","linux"],"released_at":"2026-12-16T17:49:42Z","replaces":[{"checked":null,"compared_on":null,"id":"vscode","name":"VS Code","notes":"Different extension ecosystem; many VS Code extensions have no Zed equivalent yet.","relation":"partial"}],"repository":"https://github.com/zed-industries/zed","rust_percent":98,"stars":97219,"unofficial":null},{"alternative_to":null,"archived":false,"category":"development","description":"An extremely fast Python package and project manager, written in Rust.","gui":false,"homepage":"https://docs.astral.sh/uv","id":"uv","install":"rustyard install uv","kind":"application","latest_version":"0.14.0","license":"Apache-2.0","name":"uv","new_project":false,"packages":{"cargo":"uv","dnf":"uv","homebrew":"uv","pacman":"uv","scoop":"uv","winget":"astral-sh.uv"},"page":"https://rustyard.store/apps/uv/","partly_rust":false,"platforms":["windows","macos","linux"],"released_at":"2026-12-17T22:59:47Z","replaces":[{"checked":null,"compared_on":null,"id":"pip","name":"pip","notes":"pip's own commands are under `uv pip`, as in `uv pip install`.","relation":"direct"},{"checked":null,"compared_on":null,"id":"poetry","name":"Poetry","notes":null,"relation":"partial"}],"repository":"https://github.com/astral-sh/uv","rust_percent":98,"stars":93464,"unofficial":null},{"alternative_to":null,"archived":false,"category":"development","description":"Shortens the output of common dev commands such as tests, diffs and builds before an AI coding agent reads it, so the agent uses fewer tokens.","gui":false,"homepage":"https://www.rtk-ai.app","id":"rtk","install":"rustyard install rtk","kind":"application","latest_version":"v1.4.0","license":"Apache-2.0","name":"RTK","new_project":false,"packages":{},"page":"https://rustyard.store/apps/rtk/","partly_rust":false,"platforms":["windows","macos","linux"],"released_at":"2026-12-16T08:26:32Z","replaces":[],"repository":"https://github.com/rtk-ai/rtk","rust_percent":97,"stars":90343,"unofficial":null},{"alternative_to":null,"archived":false,"category":"productivity","description":"A layered photo and image editor that opens and saves PSD files.","gui":true,"homepage":"https://getartcraft.com/apps/photocraft","id":"photocraft","install":"rustyard install photocraft","kind":"application","latest_version":"v0.24.6","license":"Apache-2.0","name":"PhotoCraft","new_project":false,"packages":{},"page":"https://rustyard.store/apps/photocraft/","partly_rust":false,"platforms":["windows","macos","linux"],"released_at":"2026-12-10T22:33:27Z","replaces":[{"checked":null,"compared_on":null,"id":"photoshop","name":"Adobe Photoshop","notes":"Layers, masks, adjustment layers, layer styles, selections and type. Opens and saves PSD and PSB with their layers, and reads layered TIFF and Paint.NET files. Smart selection runs on your computer, with no cloud or account.","relation":"partial"}],"repository":"https://github.com/storytold/photocraft","rust_percent":98,"stars":85127,"unofficial":null},{"alternative_to":null,"archived":false,"category":"terminal","description":"ripgrep recursively searches directories for a regex pattern while respecting your gitignore","gui":false,"homepage":null,"id":"ripgrep","install":"rustyard install ripgrep","kind":"application","latest_version":"16.0.0","license":"Unlicense","name":"ripgrep","new_project":false,"packages":{"apt":"ripgrep","cargo":"ripgrep","dnf":"ripgrep","homebrew":"ripgrep","pacman":"ripgrep","scoop":"ripgrep","winget":"BurntSushi.ripgrep.MSVC"},"page":"https://rustyard.store/apps/ripgrep/","partly_rust":false,"platforms":["windows","macos","linux"],"released_at":"2026-11-22T22:59:48Z","replaces":[{"checked":null,"compared_on":null,"id":"grep","name":"grep","notes":null,"relation":"direct"},{"checked":null,"compared_on":null,"id":"ag","name":"The Silver Searcher","notes":null,"relation":"direct"},{"checked":null,"compared_on":null,"id":"ack","name":"ack","notes":null,"relation":"direct"}],"repository":"https://github.com/BurntSushi/ripgrep","rust_percent":95,"stars":71126,"unofficial":null},{"alternative_to":null,"archived":false,"category":"terminal","description":"A cross-platform, OpenGL terminal emulator.","gui":true,"homepage":"https://alacritty.org","id":"alacritty","install":"rustyard install alacritty","kind":"application","latest_version":"v0.17.0","license":"Apache-2.0","name":"Alacritty","new_project":false,"packages":{"apt":"alacritty","cargo":"alacritty","dnf":"alacritty","pacman":"alacritty","winget":"Alacritty.Alacritty"},"page":"https://rustyard.store/apps/alacritty/","partly_rust":false,"platforms":["windows","macos","linux"],"released_at":"2026-04-06T19:24:18Z","replaces":[{"checked":null,"compared_on":null,"id":"terminal","name":"Terminal emulator","notes":null,"relation":"direct"}],"repository":"https://github.com/alacritty/alacritty","rust_percent":96,"stars":66518,"unofficial":null},{"alternative_to":null,"archived":false,"category":"terminal","description":"A terminal with blocks for each command, an editor-like input and a built-in coding agent.","gui":true,"homepage":"https://warp.dev","id":"warp","install":"rustyard install warp","kind":"application","latest_version":"v0.2026.06.03.09.49.stable_00","license":"AGPL-3.0","name":"Warp","new_project":false,"packages":{"homebrew-cask":"warp","winget":"Warp.Warp"},"page":"https://rustyard.store/apps/warp/","partly_rust":false,"platforms":["windows","macos"],"released_at":"2026-06-03T09:49:25Z","replaces":[{"checked":"2026-12-19","compared_on":"macos","id":"terminal","name":"Terminal emulator","notes":"A terminal that groups each command with its output, has an editor-like input, and runs a built-in coding agent or CLI agents such as Claude Code and Codex. Its README says the agent workflows are powered by OpenAI's GPT models, so that part sends your prompts to a cloud service. It is a much larger app than Terminal; keep Terminal if you want a plain terminal. Compared from both projects' docume…","relation":"partial"}],"repository":"https://github.com/warpdotdev/warp","rust_percent":98,"stars":66358,"unofficial":null},{"alternative_to":null,"archived":false,"category":"terminal","description":"A cat(1) clone with wings.","gui":false,"homepage":null,"id":"bat","install":"rustyard install bat","kind":"application","latest_version":"v0.27.0","license":"Apache-2.0","name":"bat","new_project":false,"packages":{"apt":"bat","cargo":"bat","dnf":"bat","homebrew":"bat","pacman":"bat","scoop":"bat","winget":"sharkdp.bat"},"page":"https://rustyard.store/apps/bat/","partly_rust":false,"platforms":["windows","macos","linux"],"released_at":"2026-11-28T07:21:06Z","replaces":[{"checked":null,"compared_on":null,"id":"cat","name":"cat","notes":"Adds syntax highlighting, line numbers and a pager; prints plain text when piped.","relation":"direct"}],"repository":"https://github.com/sharkdp/bat","rust_percent":98,"stars":61867,"unofficial":null},{"alternative_to":null,"archived":false,"category":"terminal","description":"☄🌌️ The minimal, blazing-fast, and infinitely customizable prompt for any shell!","gui":false,"homepage":"https://starship.rs","id":"starship","install":"rustyard install starship","kind":"application","latest_version":"v1.28.0","license":"ISC","name":"Starship","new_project":false,"packages":{"apt":"starship","cargo":"starship","homebrew":"starship","pacman":"starship","scoop":"starship","winget":"Starship.Starship"},"page":"https://rustyard.store/apps/starship/","partly_rust":false,"platforms":["windows","macos","linux"],"released_at":"2026-12-06T14:16:52Z","replaces":[{"checked":null,"compared_on":null,"id":"oh-my-posh","name":"Oh My Posh","notes":null,"relation":"direct"}],"repository":"https://github.com/starship/starship","rust_percent":96,"stars":61221,"unofficial":null},{"alternative_to":null,"archived":false,"category":"server","description":"A lightning-fast search engine API bringing AI-powered hybrid search to your sites and applications.","gui":false,"homepage":"https://www.meilisearch.com","id":"meilisearch","install":"rustyard install meilisearch","kind":"application","latest_version":"v1.60.2","license":null,"name":"Meilisearch","new_project":false,"packages":{"homebrew":"meilisearch","scoop":"meilisearch"},"page":"https://rustyard.store/apps/meilisearch/","partly_rust":false,"platforms":["windows","macos","linux"],"released_at":"2026-12-17T13:57:52Z","replaces":[{"checked":null,"compared_on":null,"id":"elasticsearch","name":"Elasticsearch","notes":"Focused on instant end-user search rather than log analytics.","relation":"partial"}],"repository":"https://github.com/meilisearch/meilisearch","rust_percent":99,"stars":60256,"unofficial":null},{"alternative_to":null,"archived":false,"category":"productivity","description":"A markup-based typesetting system that is powerful and easy to learn.","gui":false,"homepage":"https://typst.app","id":"typst","install":"rustyard install typst","kind":"application","latest_version":"v0.15.1","license":"Apache-2.0","name":"Typst","new_project":false,"packages":{"cargo":"typst-cli","homebrew":"typst","pacman":"typst","scoop":"typst","winget":"Typst.Typst"},"page":"https://rustyard.store/apps/typst/","partly_rust":false,"platforms":["windows","macos","linux"],"released_at":"2026-07-17T11:12:06Z","replaces":[{"checked":null,"compared_on":null,"id":"latex","name":"LaTeX","notes":"Different markup language; LaTeX documents need converting.","relation":"partial"}],"repository":"https://github.com/typst/typst","rust_percent":84,"stars":57955,"unofficial":null},{"alternative_to":null,"archived":false,"category":"development","description":"an open source, extensible AI agent that goes beyond code suggestions - install, execute, edit, and test with any LLM","gui":false,"homepage":"https://goose-docs.ai/","id":"goose","install":"rustyard install goose","kind":"application","latest_version":"v1.64.0","license":"Apache-2.0","name":"goose","new_project":false,"packages":{"homebrew":"block-goose-cli"},"page":"https://rustyard.store/apps/goose/","partly_rust":false,"platforms":["windows","macos","linux"],"released_at":"2026-12-17T17:58:54Z","replaces":[{"checked":"2026-12-19","compared_on":"linux","id":"claude-code","name":"Claude Code","notes":"A general-purpose agent for coding and other work, with a CLI and a desktop app, MCP extensions, skills, hooks, plugins, subagents, recipes and scheduled tasks. It is not made by Anthropic and works with over 85 model providers or local models, so results depend on the model you pick. Its plugins and hooks follow the Open Plugins format rather than Claude Code's, it reads .goosehints unless you p…","relation":"partial"},{"checked":"2026-12-19","compared_on":"linux","id":"codex-cli","name":"Codex CLI","notes":"Covers the same terminal agent loop with many model providers, not only OpenAI's. It is not made by OpenAI; its commands, settings and permission modes differ from Codex CLI's, it runs in autonomous mode by default, and its docs describe no sandbox like the one Codex CLI puts around commands. To use a ChatGPT subscription it runs Codex itself as a provider. Keep Codex CLI if your scripts or team …","relation":"partial"}],"repository":"https://github.com/aaif-goose/goose","rust_percent":72,"stars":57875,"unofficial":null},{"alternative_to":null,"archived":false,"category":"terminal","description":"A terminal multiplexer for coding agents that keeps their sessions running in the background and shows which ones are working, blocked or idle.","gui":false,"homepage":"https://herdr.dev","id":"herdr","install":"rustyard install herdr","kind":"application","latest_version":"v0.9.5","license":"Apache-2.0","name":"herdr","new_project":false,"packages":{"homebrew":"herdr","scoop":"herdr","winget":"Herdr.Herdr"},"page":"https://rustyard.store/apps/herdr/","partly_rust":false,"platforms":["windows","macos","linux"],"released_at":"2026-10-14T16:07:28Z","replaces":[{"checked":"2026-12-19","compared_on":"linux","id":"tmux","name":"tmux","notes":"Keeps terminal panes running in a background server you detach from and reattach to, with splits, tmux-style prefix keys and the mouse, and adds a working, blocked or idle state for each pane and several machines in one window. It is built around coding agents, and .tmux.conf files and tmux plugins do not carry over. Keep tmux if you depend on its configuration or plugins. Compared from both proj…","relation":"partial"}],"repository":"https://github.com/herdrdev/herdr","rust_percent":93,"stars":55889,"unofficial":null},{"alternative_to":null,"archived":false,"category":"productivity","description":"Studies how a program works and helps you build your own version with a coding agent.","gui":true,"homepage":null,"id":"craft-anything","install":"rustyard install craft-anything","kind":"application","latest_version":"v0.7.0","license":"Apache-2.0","name":"Craft Anything","new_project":false,"packages":{},"page":"https://rustyard.store/apps/craft-anything/","partly_rust":false,"platforms":["windows","macos","linux"],"released_at":"2026-12-08T17:40:00Z","replaces":[],"repository":"https://github.com/storytold/craft-anything","rust_percent":98,"stars":54017,"unofficial":null},{"alternative_to":null,"archived":false,"category":"development","description":"An extremely fast Python linter and code formatter, written in Rust.","gui":false,"homepage":"https://docs.astral.sh/ruff","id":"ruff","install":"rustyard install ruff","kind":"application","latest_version":"0.17.8","license":"MIT","name":"Ruff","new_project":false,"packages":{"cargo":"ruff","dnf":"ruff","homebrew":"ruff","pacman":"ruff","scoop":"ruff","winget":"astral-sh.ruff"},"page":"https://rustyard.store/apps/ruff/","partly_rust":false,"platforms":["windows","macos","linux"],"released_at":"2026-12-17T17:08:56Z","replaces":[{"checked":null,"compared_on":null,"id":"flake8","name":"Flake8","notes":"Linting is `ruff check`.","relation":"direct"},{"checked":null,"compared_on":null,"id":"black","name":"Black","notes":"Formatting is `ruff format`.","relation":"direct"}],"repository":"https://github.com/astral-sh/ruff","rust_percent":96,"stars":52036,"unofficial":null},{"alternative_to":null,"archived":false,"category":"development","description":"A post-modern modal text editor.","gui":false,"homepage":"https://helix-editor.com","id":"helix","install":"rustyard install helix","kind":"application","latest_version":"25.07.1","license":"MPL-2.0","name":"Helix","new_project":false,"packages":{"apt":"hx","dnf":"helix","flatpak":"com.helix_editor.Helix","homebrew":"helix","pacman":"helix","scoop":"helix","winget":"Helix.Helix"},"page":"https://rustyard.store/apps/helix/","partly_rust":false,"platforms":["windows","macos","linux"],"released_at":"2025-07-18T15:13:19Z","replaces":[{"checked":null,"compared_on":null,"id":"vim","name":"Vim","notes":"Modal like Vim, but selection-first keybindings; no Vimscript plugins.","relation":"partial"}],"repository":"https://github.com/helix-editor/helix","rust_percent":76,"stars":47312,"unofficial":null},{"alternative_to":null,"archived":false,"category":"productivity","description":"Jan is an open source alternative to ChatGPT that runs 100% offline on your computer.","gui":true,"homepage":"https://jan.ai/","id":"jan","install":"rustyard install jan","kind":"application","latest_version":"v0.8.8","license":null,"name":"Jan","new_project":false,"packages":{"flatpak":"ai.jan.Jan","homebrew-cask":"jan","winget":"Jan.Jan"},"page":"https://rustyard.store/apps/jan/","partly_rust":false,"platforms":["windows","macos","linux"],"released_at":"2026-10-28T03:31:54Z","replaces":[{"checked":null,"compared_on":null,"id":"chatgpt","name":"ChatGPT","notes":"Runs open models locally and offline, or connects to cloud APIs with your own key. Local models are smaller than ChatGPT's hosted ones and need a capable machine.","relation":"partial"}],"repository":"https://github.com/janhq/jan","rust_percent":56,"stars":46745,"unofficial":null},{"alternative_to":null,"archived":false,"category":"terminal","description":"A simple, fast and user-friendly alternative to 'find'","gui":false,"homepage":null,"id":"fd","install":"rustyard install fd","kind":"application","latest_version":"v10.5.2","license":"Apache-2.0","name":"fd","new_project":false,"packages":{"apt":"fd-find","cargo":"fd-find","dnf":"fd-find","homebrew":"fd","pacman":"fd","scoop":"fd","winget":"sharkdp.fd"},"page":"https://rustyard.store/apps/fd/","partly_rust":false,"platforms":["windows","macos","linux"],"released_at":"2026-11-07T07:23:35Z","replaces":[{"checked":null,"compared_on":null,"id":"find","name":"find","notes":"Simpler syntax with different defaults: ignores hidden and .gitignored files unless asked.","relation":"direct"}],"repository":"https://github.com/sharkdp/fd","rust_percent":93,"stars":45437,"unofficial":null},{"alternative_to":null,"archived":false,"category":"terminal","description":"💥 Blazing fast terminal file manager written in Rust, based on async I/O.","gui":false,"homepage":"https://yazi-rs.github.io","id":"yazi","install":"rustyard install yazi","kind":"application","latest_version":"v26.9.1","license":"MIT","name":"Yazi","new_project":false,"packages":{"cargo":"yazi-cli","flatpak":"io.github.sxyazi.yazi","homebrew":"yazi","pacman":"yazi","scoop":"yazi","winget":"sxyazi.yazi"},"page":"https://rustyard.store/apps/yazi/","partly_rust":false,"platforms":["windows","macos","linux"],"released_at":"2026-09-01T08:52:30Z","replaces":[{"checked":null,"compared_on":null,"id":"ranger","name":"ranger","notes":null,"relation":"direct"}],"repository":"https://github.com/sxyazi/yazi","rust_percent":93,"stars":44174,"unofficial":null}];
