# Contributing to RustonOS

Thanks for helping. RustonOS is an alpha project, so small, focused changes are the easiest to review.

## Before you start

- **Feedback counts as a contribution.** If something is broken, missing or just feels wrong, open an issue - use the *Bug report* or *Alpha feedback* template - or start a discussion. Shortcomings, problems and ideas are exactly what an alpha needs.
- Test the OS in a virtual machine or on an old spare computer first; it is an alpha and can lose data.
- Check existing issues and pull requests.
- For a big change (a new service, a new app category, a shell redesign), open an issue first and describe what you want to build.
- Never commit build artifacts: `dist/`, `target/`, `kernel/out/`, `distro/out/`, logs or the generated ZIP are ignored.

## Code style

- **TypeScript/React** (`src/`): keep components typed, prefer `const` and early returns, reuse the existing CSS variables (`--text`, `--muted`, `--accent`, `--border`) instead of hard-coded colors.
- **Rust** (`crates/`): `cargo fmt` and `cargo clippy` clean, small modules, unit tests for parsing and validation logic.
- **Shell/Python** (`distro/`): `bash -n`, `python -m py_compile`; quote every variable.

## UI text and translations

All UI strings go through `t("…")` from `src/i18n`.

- Russian is the source language: write the key as the Russian string.
- Add the English value to `src/i18n/messages/en.ts` - English is the runtime fallback and must always be complete.
- Other locales live in `<locale>.ts` / `<locale>-apps.ts`.
- Run `npm run check:i18n -- --strict` before opening a PR; it reports missing keys, duplicate keys and placeholder mismatches.

## Testing

```bash
npx tsc --noEmit
npm run check:i18n -- --strict
npm run build
cargo test -p rustonos-clock-core -p rustonos-sysd
```

If you change the kernel config or the distro, trigger the **Distro** workflow or build the image locally (`sudo -E bash distro/build.sh`) and boot it in QEMU or VirtualBox.

## Commits and pull requests

- One logical change per commit, imperative subject (`Add lock screen`, `Fix dock overflow`).
- Describe *why* in the body; screenshots for UI changes are very welcome.
- Reference the issue (`Refs #12`).
- Keep third-party app names and licenses intact - the catalog in `apps/catalog.json` documents every upstream URL.

## Licensing

By contributing you agree that your code is released under the MIT License of this repository. Third-party applications stay under their own licenses.
