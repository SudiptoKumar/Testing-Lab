<div align="center">

<img src="assets/logo.svg" width="112" alt="Android Testing Lab logo" />

# Android Testing Lab

**Test Android apps. Right here.**

Three ways to test an Android app: a cloud phone in your own GitHub
Codespace, Android running in a desktop browser tab, or your real phone
mirrored on Windows or Linux. The cloud phone is the main way — sign in,
install an APK, touch the screen and take screenshots inside one website.

[![Live](https://img.shields.io/badge/live-apptestlab.vercel.app-027a6b)](https://apptestlab.vercel.app)
[![License: MIT](https://img.shields.io/badge/license-MIT-101828)](LICENSE)
[![Next.js](https://img.shields.io/badge/Next.js-16-101828)](https://nextjs.org)
[![GitHub scope](https://img.shields.io/badge/GitHub%20scope-codespace%20only-027a6b)](#privacy-and-safety)

**Live:** https://apptestlab.vercel.app

| Phone | Desktop |
|---|---|
| <img src="docs/screenshots/home-phone.png" width="260" alt="Android Testing Lab home on a phone" /> | <img src="docs/screenshots/home-desktop.png" width="520" alt="Android Testing Lab home on desktop" /> |

</div>

## Screenshots

Real screenshots from the live site and a real cloud phone — not mockups.

| Your phones | Live screen in the browser |
|---|---|
| <img src="docs/screenshots/your-phones.png" width="300" alt="Your phones dashboard with a stopped cloud phone and 29.6 of 30.0 hours left" /> | <img src="docs/screenshots/live-screen-phone.png" width="300" alt="Live cloud Android screen streaming inside the website on a phone, 14 fps at 106 ms" /> |

| Android home | APK installed and opened |
|---|---|
| <img src="docs/screenshots/android-home.png" width="300" alt="Cloud Android home screen with the installed app in the dock" /> | <img src="docs/screenshots/app-installed.png" width="300" alt="Function Keyboard welcome screen after APK install on the cloud phone" /> |

| In-browser Android | Real phone |
|---|---|
| <img src="docs/screenshots/in-browser-phone.png" width="300" alt="In-browser Android guide page with the 440 MB first-download warning" /> | <img src="docs/screenshots/real-phone-phone.png" width="300" alt="Real phone guide page for mirroring with Paneless" /> |

## Three ways to test

- **Cloud Android** — the main way. Sign in with GitHub and run a phone in
  your own Codespace, streamed and controlled inside this website:
  https://apptestlab.vercel.app
- **In-browser Android** — no account. Android runs in a desktop Chrome or
  Edge tab on your own computer. The first launch downloads about 440 MB
  and needs 2–3 GB of free RAM, so a weak device may crash the tab; ARM64
  APKs only, guest internet off, no iPhone or iPad:
  https://apptestlab.vercel.app/in-browser
- **Real phone** — mirror your own Android phone on Windows or Linux with
  Paneless over USB or Wi-Fi debugging. It runs locally on your computer,
  not in the cloud, and debugging gives that computer full control of the
  phone, so pair only with a trusted machine:
  https://apptestlab.vercel.app/real-phone

## Features

- GitHub sign-in with the `codespace` scope only — no repo access, ever
- Create, start, stop and delete cloud Android phones from one dashboard
- Live screen stream with touch, volume, rotate, power and screenshot controls,
  inside the page
- APK drag-and-drop install, then open the app and screenshot it
- APK signature verification before install: a valid APK signed with the
  same key across v1, v2 and v3 signature schemes is accepted; unsigned,
  altered or signer-mismatched APKs are rejected with a clear reason
  instead of a vague failure
- Honest quota display: hours left, estimate-only, nothing dressed up as
  unlimited
- Idle-stop and keep-awake so a forgotten phone does not burn your hours
- Agent access through an API and CLI for automated testing
- Own-PC easy-setup in the repo (`easy-setup/`) for hosting on your own
  machine instead of the cloud

## How it works

- Each phone runs in the signed-in user's **own GitHub Codespace**
  (4 cores, 16 GB RAM, Android 16 x86_64) and uses that user's included
  Codespaces hours. This website is the control room — auth, phone
  lifecycle, stream tickets, idle-stop — the phone itself never runs on
  our servers.
- GitHub Free includes about **30 phone-hours a month** (GitHub Pro about
  45). That number is an estimate: Codespaces billing also counts storage,
  and the `codespace` scope cannot read your exact billing, so the
  countdown is honest but approximate.
- One GitHub account per person. No pooling, no resale of access — your
  account, your hours.
- First start can be slow. In our live test the first phone took about
  **12 minutes** to come up (Codespace queue plus Android boot; Android
  itself was ready in about 95 seconds once running). Later starts are
  faster. It works, but it is not instant — plan for the wait.
- The stream is a real video feed with touch sent back, so latency depends
  on your connection. Our phone test showed about 14 fps at 106 ms.

## Run it on your own computer (candidate — NOT VERIFIED)

The goal for non-technical users is one copy-paste line per platform:
open the terminal the site names, paste the single line, press Enter, and
everything downloads and installs automatically — nothing to download or
unpack by hand, and the browser opens when it is ready.

- **Windows** — paste one line into PowerShell
- **macOS** — paste one line into Terminal
- **Linux** — paste one line into a terminal

That one-click flow is **not live yet**. It is being built and tested as a
candidate, and this README will only publish the exact lines once each
platform has been verified end to end. Until then, do not treat any
copy-paste installer line for this project as official.

What exists today is the candidate in `easy-setup/` (Windows and Linux,
no macOS yet). It is **NOT VERIFIED** on real hardware: only dry-run and
script checks have passed. Today it still needs the folder downloaded
first, which is exactly what the one-click flow will remove. Its honest
limits, security notes and current commands are in
[`easy-setup/README.md`](easy-setup/README.md). Your computer must stay
on while you use it, and the Android guest has no internet and no route
to your home network.

## Privacy and safety

- GitHub sign-in asks for the `codespace` scope only — no `repo` access
- GitHub tokens are sealed with AES-256-GCM in the database, never sent to
  the browser
- Stream access uses short-lived, session-bound tickets
- Strict Content Security Policy with a per-request nonce; no analytics, no
  third-party trackers
- Secrets live only in the host's environment store — never in this repo
- Honest limit: the operator of a hosted deployment can technically reach
  users' codespaces with the stored tokens. If that matters to you, run
  your own deployment (see Setup) or the self-host option in
  `deploy/selfhost/`

## Tech stack

- Next.js 16, React 19, TypeScript, Tailwind CSS
- Turso (libSQL) in production, local SQLite for self-host
- Vercel hosting (Mumbai region) plus a free Cloudflare Workers Cron
  scheduler in `deploy/cloudflare-cron/`
- scrcpy-based streaming from the runner inside each codespace

## Setup

Hosted deployment needs a GitHub OAuth App, a Turso database and the
environment variables below, set by the owner in the host's env store
(values are never committed). The OAuth callback URL is
`https://<your-domain>/auth/callback`.

- `EMULY_BASE_URL` — public base URL of the deployment
- `EMULY_GITHUB_CLIENT_ID` — GitHub OAuth App client ID
- `EMULY_GITHUB_CLIENT_SECRET` — GitHub OAuth App client secret
- `EMULY_DATABASE_URL` — Turso database URL
- `EMULY_DATABASE_AUTH_TOKEN` — Turso auth token
- `EMULY_TOKEN_KEY` — 32-byte base64 key that seals stored GitHub tokens
- `EMULY_DIRECT_SECRET` — random 32+ character secret for direct stream
  tickets
- `CRON_SECRET` — random 32+ character secret; the Cloudflare cron Worker
  sends it when pinging `/api/cron` every minute
- Optional: `EMULY_MAX_PHONES`, `EMULY_TEMPLATE_REPO`,
  `EMULY_TEMPLATE_REPOSITORY_ID` for a fork template with prebuilds

Do not set `EMULY_COOKIE_INSECURE` in production.

```bash
pnpm install
pnpm build
pnpm test
```

See `BUILD-NOTE.md` for the owner-only setup steps and `docs/SELF-HOST.md`
for running it on your own machine with Docker instead.

## Project structure

- `app/` — Next.js routes: marketing pages, signed-in dashboard, auth,
  API and agent endpoints
- `components/` — UI components, including the phone live-screen controls
- `lib/` — phone lifecycle, GitHub Codespaces client, auth, database and
  migrations
- `phone/` — runner that runs inside each codespace (adb, scrcpy video)
- `deploy/` — Cloudflare cron Worker, Docker self-host and scheduler VM
- `easy-setup/` — one-command own-PC setup (Windows and Linux)
- `docs/` — guides, plans and screenshots
- `assets/` — logo

## Credits

- Built on [Emuly](https://github.com/codewarnab/emuly) by codewarnab,
  used under the MIT License at pinned commit
  `ea7273ac44818019eceb76172a4c9e2a66ed847a`. The upstream copyright and
  license notice are kept in `LICENSE`; see also `NOTICE.md`. The Emuly
  name and logo are not ours — this project uses its own name and mark.
- [Paneless](https://github.com/Stiviemain/paneless) by Stiviemain, used
  under the MIT License, powers the real-phone mirroring option. It is a
  separate local app — this website links to its releases and explains the
  setup; no Paneless code is bundled here.
- The in-browser option launches a self-hosted
  [WasmDroid](https://github.com/Aditya1404Sal/wasmdroid) runtime
  (Android in WebAssembly) on its own origin,
  https://android-lab-runtime.pages.dev — the WasmDroid page code is MIT,
  and its kernel and graphics components carry their own licenses
  (GPL-2.0 parts included), kept with that runtime.
- Third-party software inside each phone (scrcpy, eSpeak NG, sherpa-onnx
  and others) is listed in `docs/third-party-notices.md`.

## Author

Sudipto Kumar — https://sudiptokumar.vercel.app
