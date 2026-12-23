# Testing the RustonOS alpha

`rustonos-alpha` is the only release that exists, and it needs testers more than features. This page is the checklist and the reporting guide.

> **Use a virtual machine or an old spare computer.** The alpha can lose data or leave a disk unbootable; never test it on the machine you rely on. Every shortcoming, problem or idea is worth an issue - that is what makes the alpha better.

## What you need

- QEMU (or VirtualBox) and 2-4 GB of RAM for the VM
- 15-30 minutes
- Optional: a browser if you only want to test the shell (`npm ci && npm run dev`)

## Get the build

1. Open **Actions -> Distro** in the repository and download the `rustonos-alpha` artifact.
2. Unpack `rustonos-alpha.qcow2` (QEMU) or `rustonos-alpha.vdi` (VirtualBox).
3. Boot it with `distro/run-vm.cmd` / `distro/run-vbox.cmd`, or with the commands in the [README](../README.md#install).
4. Keep the artifact's `BUILD-INFO` - paste it into every report.

The last boot test on the development machine used QEMU with TCG (no KVM/WHPX), so software-emulated boots may take 2-4 minutes.

## Quick smoke test (5 minutes)

- [ ] The VM boots to the **Welcome** wizard
- [ ] Switching the language updates the UI (try Arabic for RTL)
- [ ] Continue through **Apps -> Theme -> Done**
- [ ] The desktop appears with the dock and the launcher
- [ ] The clock in the top bar ticks
- [ ] **Settings** opens
- [ ] **Rustyard -> RustonOS list · 73** shows 73 entries
- [ ] The power menu reboots the VM

## Full checklist

### Boot and VM

- [ ] QEMU (virtio disk) boots
- [ ] VirtualBox (SATA/AHCI, VMSVGA) boots
- [ ] No kernel panic; the login prompt appears on the serial console
- [ ] `graphical.target` is reached
- [ ] Chromium opens the shell full-screen

### Welcome wizard

- [ ] All 11 languages can be selected (English, Russian, German, French, Spanish, Portuguese (Brazil), Polish, Turkish, Chinese, Japanese, Arabic)
- [ ] The presets work: **Minimal**, **Comfort** (13 apps), **Everything** (54 apps)
- [ ] **Settings**, **Rustyfiles** and **Rustyard** are locked and cannot be switched off
- [ ] The desktop preview matches the selected apps
- [ ] The theme step switches dark/light
- [ ] The final step enters the desktop
- [ ] Re-running the wizard from Settings (cancel with Esc) works

### Desktop and shell

- [ ] The dock shows **all** installed apps, not just 8
- [ ] Hover lifts the icon; the tooltip shows the name and state
- [ ] Running apps have a dot, the active one a highlighted pill
- [ ] Right-clicking a dock icon closes it
- [ ] The launcher groups apps by category and search finds them
- [ ] Windows: open, focus, drag, minimize, maximize, close
- [ ] `Alt+Tab` switches windows
- [ ] Three workspaces switch
- [ ] Quick settings: brightness, volume, dark/light, night light, do not disturb, lock
- [ ] The power menu locks, reboots and powers off
- [ ] The lock screen unlocks with a click, Enter or Esc

### Applications

- [ ] Settings (all sections)
- [ ] Rustyfiles (folders, preview, search)
- [ ] Rustyard (catalog, detail card, the 73-app list, installed tab)
- [ ] Qwark (prompt, command such as "open terminal")
- [ ] Clock (clock, timer, stopwatch, alarm, time-zone dialog)
- [ ] Argus and Prism
- [ ] Installing an app from the 73 list (needs network + `rustonos-appd`)
- [ ] Launching a native app card (for example Firefox) - it should explain that the app is not installed until it is

### System services

In a terminal on the VM:

```bash
systemctl status rustonos-web rustonos-appd rustonos-sysd
curl -s 127.0.0.1:8081/api/health
curl -s 127.0.0.1:8082/api/health
rustonos-apps list | head
```

- [ ] All three services are active
- [ ] The Monitor app shows real memory, CPU and uptime (`Rust sysd` badge)
- [ ] Power actions work from the shell

### Performance

- [ ] Time to the desktop (note the acceleration: TCG, WHPX, KVM)
- [ ] Idle memory use in the Monitor
- [ ] Dock and window animations look smooth
- [ ] Enable the FPS overlay in Settings -> Advanced and note the frame rate

## Known limitations - not bugs

- No disk installer, no UEFI, no encryption, no updates yet
- Drivers for real PC hardware (NVMe, Wi-Fi, NVIDIA) are missing - use a VM
- Third-party apps are not preinstalled; some need network access
- Only BIOS/MBR boot
- The alpha may lose your settings on a crash - do not store important data in the VM

## How to report

- Open an issue with the **Bug report** template: one bug per issue.
- Include:
  - `BUILD-INFO` from the artifact,
  - the environment (QEMU/VirtualBox version, acceleration, RAM, CPU),
  - steps to reproduce, what you expected, what happened,
  - a screenshot or the serial log for boot problems.
- "It works on my machine" is useful too - use the **Alpha feedback** template.
- Security problems: do **not** open a public issue, follow [SECURITY.md](../SECURITY.md).

## For maintainers: how to get people to test it

The hard part is not writing the checklist, it is making testing cheap and visible.

1. **Remove friction.** A prebuilt image, a one-line QEMU command and a browser demo lower the barrier far more than any announcement. A tester should reach the desktop in under five minutes.
2. **Show, don't tell.** A 30-60 second video or GIF (boot -> Welcome -> desktop -> dock -> Store) is worth more than a page of text.
3. **Be honest.** Publishing "what works / what doesn't" makes people trust the alpha and report instead of silently giving up.
4. **Ask specific questions.** "Does it boot in VirtualBox on Windows?" gets answers; "please test" does not.
5. **Where to post** (check each community's rules first):
   - r/rust, r/linux, r/linuxquestions, r/virtualization
   - Hacker News as *Show HN: RustonOS - an alpha Linux desktop with a Rust shell*
   - Lobsters, the Rust users forum, This Week in Rust (submit the link)
   - DistroWatch (development release), It's FOSS, Phoronix tips
   - Mastodon/Bluesky with `#rust` `#linux` `#opensource`, Rust and Linux Discords
6. **Give credit.** Thank testers in release notes; people test again when their name is in the changelog.
7. **Close the loop.** Reply to every report, fix the small ones fast, and publish a short changelog per build.
8. **Keep expectations right.** Call it alpha everywhere, link the known limitations, and never promise a stable release date.
