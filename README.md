<div align="center">

<img src="assets/logo.svg" width="112" alt="Android Testing Lab logo" />

# Android Testing Lab

**Test Android apps. Right here.**

Four ways to test an Android app: a cloud phone in your own GitHub
Codespace, Android running in a desktop browser tab, your real phone
mirrored on Windows, Linux or macOS, or AI testers that explore your app
in parallel and report bugs with screenshots. The cloud phone is the main way — sign in,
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

## Candidate handoff · 21 December 2026

**Own PC and the new installers are NOT VERIFIED on hardware.** Cloud stays first.
The new [release report](LAB-RELEASE.md) contains the access gate, complete
commands for the extracted package, fork judgment, pinned downloads, deployment
sequence, proof requirements and known limits. See [the start investigation](CLOUD-START.md)
for the 15m41s report and scheduler recovery. The delivery ZIP contains current
rendered screenshots and test output in `evidence/`. No production changes were made.

## Historical screenshots

The existing README images are from an earlier release. They do not establish
that this candidate has run on a phone, VM or Codespace.

| Your phones | Live screen in the browser |
|---|---|
| <img src="docs/screenshots/your-phones.png" width="300" alt="Your phones dashboard with a stopped cloud phone and 29.6 of 30.0 hours left" /> | <img src="docs/screenshots/live-screen-phone.png" width="300" alt="Live cloud Android screen streaming inside the website on a phone, 14 fps at 106 ms" /> |

| Android home | APK installed and opened |
|---|---|
| <img src="docs/screenshots/android-home.png" width="300" alt="Cloud Android home screen with the installed app in the dock" /> | <img src="docs/screenshots/app-installed.png" width="300" alt="Function Keyboard welcome screen after APK install on the cloud phone" /> |

| In-browser Android | Real phone |
|---|---|
| <img src="docs/screenshots/in-browser-phone.png" width="300" alt="In-browser Android guide page with the 440 MB first-download warning" /> | <img src="docs/screenshots/real-phone-phone.png" width="300" alt="Real phone guide page for mirroring with Paneless" /> |

## Four ways to test

- **Cloud Android** — the main way. Sign in with GitHub and run a phone in
  your own Codespace, streamed and controlled inside this website:
  https://apptestlab.vercel.app
- **In-browser Android** — no account. Android runs in a desktop Chrome or
  Edge tab on your own computer. The first launch downloads about 440 MB
  and needs 2–3 GB of free RAM, so a weak device may crash the tab; ARM64
  APKs only, guest internet off, no iPhone or iPad:
  https://apptestlab.vercel.app/in-browser
- **Real phone** — use USB or private Wi-Fi with Paneless on Windows or Linux.
  Mac uses a separate scrcpy viewer. Debugging gives this computer control of your
  phone. Use only your own trusted machine. The updated page and commands require
  deployment together.
- **AI Testers** — 20 AI personas explore your Android and iOS app in
  parallel on GitHub Actions (sizes, languages, RTL, large text) and return
  one bug report with screenshots. It is a batch report, not a live phone.
  Start with 4 testers. Model cost applies: Claude median about $0.27 per
  phone; a Gemini free route is conditional and its quota and quality are
  NOT VERIFIED yet, and free-tier content may be used by Google to improve
  its products, so use test data only:
  https://apptestlab.vercel.app/ai-testers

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
- AI Testers guide: copy-paste setup for parallel AI persona testing with
  screenshot bug reports (batch, not a live phone; model cost applies)
- Private Own PC preview, subject to the CachyOS acceptance checklist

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
- A long wait for a machine now triggers a fresh check and a bounded stop
  attempt. The status differentiates provider progress, Android setup and boot.
  Actual speed and charges depend on the provider and the account.

## Own PC · NOT VERIFIED

Powered by Holtdroid (Apache-2.0). The fourth public option stays off until the
owner accepts the CachyOS proof. Use the [local commands](easy-setup/README.md)
only on an isolated test machine. Linux needs binder and binderfs. Apple silicon
uses Lima. Windows uses a multi-GB VirtualBox Linux VM and may need a restart.
The portal binds to loopback with password authentication. No public ADB
or portal forwarding is configured. Guests may use the network.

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
- `easy-setup/` — ZIP launchers for Linux, Apple silicon and Windows
- `public/own-pc/` and `public/self-phone/` — versioned installers
- `scripts/own-pc/` and `scripts/self-phone/` — release tooling and tests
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
  separately downloaded local app. See [the notices](NOTICE.md).
- Powered by Holtdroid (Apache-2.0). See [the change record](docs/own-pc/NOTICE).
- [Mobile Agent Testers](https://github.com/pierridotite/mobile-agent-testers)
  by pierridotite, used under the MIT License, powers the AI Testers
  option. It runs in the user's own testers repository; it is linked, not
  bundled.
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
