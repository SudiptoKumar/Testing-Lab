<div align="center">

<img src="assets/logo.svg" width="96" alt="Android Testing Lab logo" />

# Android Testing Lab

**Test Android apps. Right here.**

Sign in with GitHub, start a cloud Android phone in your own Codespace,
install an APK, touch the screen and take screenshots — all inside one website.

[![Live](https://img.shields.io/badge/live-apptestlab.vercel.app-027a6b)](https://apptestlab.vercel.app)
[![License](https://img.shields.io/badge/license-MIT-101828)](LICENSE)
[![Next.js](https://img.shields.io/badge/Next.js-16-101828)](https://nextjs.org)

**Live:** https://apptestlab.vercel.app

| Phone | Desktop |
|---|---|
| <img src="docs/screenshots/home-phone.png" width="260" alt="Home on phone" /> | <img src="docs/screenshots/home-desktop.png" width="520" alt="Home on desktop" /> |

</div>

## Features

- GitHub sign-in with the `codespace` scope only — no repo access
- Create, start, stop and delete cloud Android phones in your own Codespace
- Live screen stream with touch, inside the page (no redirect main flow)
- APK drag-and-drop install and screenshots
- Honest quota: about 30 phone-hours a month on GitHub Free, estimate-only;
  storage counts too, and nothing here is unlimited
- One GitHub account per person — no pooling, no resale of access
- In-browser Android and real-phone mirroring as secondary options

## How it works

Each phone runs in the signed-in user's own GitHub Codespace (4 cores, 16 GB,
Android 16 x86_64) and burns that user's included Codespaces hours. This site
is the control room: auth, phone lifecycle, stream tickets, idle-stop and
keep-awake run here; the phone itself never runs on our servers.

## Privacy and safety

- GitHub tokens are sealed with AES-256-GCM in the database
- No analytics, no third-party trackers
- Strict CSP with per-request nonce; stream access uses short-lived tickets
- The operator of a hosted deployment can technically reach users' codespaces
  with the stored tokens — run your own deployment if that matters to you

## Tech stack

- Next.js, React, TypeScript, Tailwind CSS, Lucide icons
- Turso (libSQL) in production, local SQLite for self-host
- Vercel hosting plus a free Cloudflare Workers Cron scheduler
  (`deploy/cloudflare-cron/`)

## Setup

Hosted sign-in needs the owner setup below first (GitHub OAuth App, Turso,
secrets, cron). Until those env values are set in Vercel, the site loads but
GitHub sign-in will not complete.

See `BUILD-NOTE.md` for the env name list and the owner-only setup steps
(GitHub OAuth App, Turso, secrets, cron Worker). Values are set by the owner
in the host's env store, never committed.

```bash
pnpm install
pnpm build
pnpm test
```

## Credits

Built on [Emuly](https://github.com/codewarnab/emuly) by codewarnab, used
under the MIT License at pinned commit
`ea7273ac44818019eceb76172a4c9e2a66ed847a`. See `LICENSE` and `NOTICE.md`.
Third-party phone software notices: `docs/third-party-notices.md`.

## Author

Sudipto Kumar — https://sudiptokumar.vercel.app
