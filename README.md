<div align="center">

<img src="assets/logo.png" alt="Android Testing Lab logo" width="160" height="160">

# Android Testing Lab

**Run Android in your browser. Test any APK — no phone, no Android Studio.**

Android Testing Lab is a free, open workspace for inspecting and running Android apps. Use the live in-browser runtime, or run the whole lab on your own computer with one setup command and stream it to any device — phone, laptop, or tablet — as lite video + tap.

[![Live site](https://img.shields.io/badge/Live-apptestlab.vercel.app-2DD4BF?style=flat-square)](https://apptestlab.vercel.app)
[![Runtime](https://img.shields.io/badge/Runtime-android--lab--runtime.pages.dev-0B1220?style=flat-square)](https://android-lab-runtime.pages.dev)
[![License](https://img.shields.io/badge/License-MIT-blue?style=flat-square)](LICENSE)
[![Cost](https://img.shields.io/badge/Cost-%240-success?style=flat-square)](#)
[![Platform](https://img.shields.io/badge/Setup-Windows%20%7C%20Linux-informational?style=flat-square)](#easy-setup-one-command)

[Open the lab](https://apptestlab.vercel.app) · [Open the runtime](https://android-lab-runtime.pages.dev) · [Easy setup](#easy-setup-one-command) · [How it works](#how-it-works)

</div>

## Screenshots

| Android home (live runtime) | App installed and launched |
| --- | --- |
| <img src="docs/screenshots/android-home.png" alt="Android 17 home screen in the browser runtime" width="420"> | <img src="docs/screenshots/app-installed.png" alt="Function Keyboard installed and launched in the runtime" width="420"> |

Real screenshots from the verified live boot test (Gate 3, 2026-12-18): Android 17 restored in 9.8 seconds, Function Keyboard installed and auto-launched, zero outbound network from the guest.

## Two ways to run

|  | In-browser runtime | Easy setup (your computer) |
| --- | --- | --- |
| Where Android runs | Your browser tab (WasmDroid) | Your PC/laptop (redroid container) |
| Download | ~440 MB first visit, then cached | One-time setup download |
| Viewer | Same device | Any device — lite video + tap only |
| Best for | Desktop Chrome/Edge, quick look | Phone testing, weak devices, 2–3 users |
| Honest limit | Heavy RAM; weak phones may crash | Host computer must stay on |

## Features

- **APK inspection, fully local** — package, version, ABIs, SHA-256, parsed in your browser. Nothing is uploaded.
- **Real Android in the browser** — Android 17 (LineageOS) restored from snapshot, guest internet off, no login, no human check.
- **Install and launch APKs** — drop an ARM64 APK, it installs and opens inside the runtime.
- **One-command own-PC lab** — Windows PowerShell or Linux shell installs every dependency automatically, then opens the lab in your browser.
- **Lite streaming viewer** — the phone only receives video and sends taps. No 440 MB download on the phone.
- **Password-gated, localhost-only** — the own-PC lab binds to `127.0.0.1` behind a generated password. ADB is never published.
- **$0 forever** — static hosting for the runtime, your own hardware for the lab. No accounts, no database, no tracking.

## How it works

**In-browser:** the runtime is a self-hosted WasmDroid build served as static chunks from Cloudflare Pages. Your browser downloads the Android image once, caches it, and restores a saved phone snapshot locally. A fail-closed offline network card keeps the guest fully offline — verified zero outbound requests, no session server, no Turnstile, no relay.

**Own PC:** `easy-setup/` installs Docker, runs Android 14 in a redroid container with guest internet off and no route to your home LAN, and streams it with ws-scrcpy behind a Caddy password gate. On Windows it auto-creates an Ubuntu VM (stock WSL2 kernels lack Android binder, so redroid cannot boot there); on Linux it runs directly.

## Easy setup (one command)

Download this repository, open a terminal in the `easy-setup` folder, run one command. Everything else is automatic.

**Linux** (Arch/CachyOS, Ubuntu/Debian, Fedora):

```bash
chmod +x install.sh && ./install.sh
```

**Windows 10/11** (PowerShell):

```powershell
powershell -ExecutionPolicy Bypass -File .\install.ps1
```

Then the browser opens `http://127.0.0.1:8000` — username `lab`, password shown by the installer. Drag and drop an APK onto the page to install it.

Commands: `./install.sh start | stop | status | uninstall | --dry-run` (Windows: `.\install.ps1 -Start|-Stop|-Status|-Uninstall|-DryRun`).

> Never pipe a random internet script into your shell. Download this folder, read the script, verify its SHA-256, then run it. The installer hash-verifies the Ubuntu ISO and pins the streamer to an exact git commit.

**Requirements:** 8 GB RAM minimum (16 GB comfortable for 2–3 sessions), 25 GB free disk on Linux / 45 GB on Windows, admin/sudo once, virtualization enabled on Windows. First Windows setup downloads ~3 GB and takes 15–30 minutes, with a possible one restart (setup auto-resumes). The host computer must stay on while the lab is in use.

**Status:** candidate. Self-tested (dry-run, script parse, compose validation, hashes — see below). Real boot on a CachyOS laptop and a Windows PC is **NOT VERIFIED** yet.

## Self-test results (2026-12-18)

| Check | Result |
| --- | --- |
| `install.sh --dry-run` | PASS (exit 0, nothing changed) |
| `bash -n install.sh`, `sh -n ws-entrypoint.sh` | PASS |
| `compose.yaml` parses | PASS |
| easy-setup v2 zip SHA-256 | `ad4c9348a1ccbac70b2494d2efd0f7b3033101d1afb4ce88471a9df8c056a951` |
| Live site `apptestlab.vercel.app` | HTTP 200 |
| Live runtime `android-lab-runtime.pages.dev` | HTTP 200, boot + APK launch verified (Gate 3) |
| Real own-PC Android boot | NOT VERIFIED — first test is a CachyOS laptop, then Windows |

Audit fixes in v2: login password hash quoting (unquoted `$` signs broke login), Arch/CachyOS partial-upgrade risk, Windows VM provisioning order and silent-copy failures.

## Privacy and safety

- APK inspection happens entirely in your browser; files never leave your device.
- The in-browser guest has internet off and makes zero outbound requests (verified by network log).
- The own-PC guest has no internet and no route to your home LAN; ADB is never exposed; a password is required even on localhost.
- An untrusted APK still runs in a privileged container on the host PC. Treat the host as a test machine, keep it invite-only, and wipe data between strangers (`uninstall`).
- No accounts, no analytics, no server-side APK storage.

## Tech stack

- **Website:** TypeScript + Vite, no framework, strict CSP and security headers, hosted on Vercel.
- **In-browser runtime:** WasmDroid/unkernel (Android 17, LineageOS), static chunk delivery on Cloudflare Pages, service-worker range streaming, offline fail-closed network backend.
- **Own-PC lab:** redroid (Android 14 container), ws-scrcpy streamer, Caddy password gate, Docker Compose; VirtualBox + Ubuntu VM on Windows.

## Project structure

```
├── src/              Website (landing, lab, agent, privacy, terms)
├── public/           Static assets, icons, manifest
├── easy-setup/       One-command own-PC lab (install.sh / install.ps1)
├── assets/           Logo (SVG + PNG)
├── docs/screenshots/ Verified runtime screenshots
├── tests/            Website test suite
└── LICENSES/         Third-party license notices
```

## Credits and licenses

- [WasmDroid / unkernel](https://github.com/Aditya1404Sal/wasmdroid) — in-browser Android runtime (MIT page/JS; kernel and virgl components GPL-2.0, notices in `LICENSES/`).
- [redroid](https://github.com/remote-android/redroid-doc) — Android in a container (Apache-2.0).
- [ws-scrcpy](https://github.com/NetrisTV/ws-scrcpy) — browser streamer (MIT), pinned to an exact commit by the installer.
- LineageOS, microG, and F-Droid — guest system image. No Google apps, no official Android branding. Android is a trademark of Google LLC; this is an independent project.
- This repository: [MIT](LICENSE).

## Author

Built by **Sudipto Kumar (Karn)** — [GitHub](https://github.com/SudiptoKumar) · [Portfolio](https://sudiptokumar.vercel.app) · [Buy Me a Coffee](https://buymeacoffee.com/sudiptokumar)

<div align="center">

**Android Testing Lab** — test the app, skip the phone.

</div>
