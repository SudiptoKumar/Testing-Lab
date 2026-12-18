# Android Lab — Easy Setup (candidate, not published)

Anyone, one command, Android runs on **your own computer**, you use it in the
browser. Phone/laptop viewer is lite (video + tap only, no 440 MB download).

## The one command

**Linux** (Arch/CachyOS, Ubuntu/Debian, Fedora) — in a terminal, in this folder:

```bash
chmod +x install.sh && ./install.sh
```

**Windows 10/11** — in PowerShell, in this folder:

```powershell
powershell -ExecutionPolicy Bypass -File .\install.ps1
```

Then browser opens `http://127.0.0.1:8000` — username `lab`, password shown
by the installer (saved in `.env`, private). Android boots in ~1–2 minutes.
Drag & drop an APK onto the page to install it.

> Do **not** pipe a random internet script into your shell (`curl … | bash`).
> Download this folder, read the script, check its SHA-256 against the
> release page, then run it. The installer itself hash-verifies the Ubuntu
> ISO and pins the streamer to an exact git commit.

## Honest limits (read before promising anyone)

- **Windows needs a Linux VM.** Stock WSL2 and Docker Desktop use a kernel
  without Android *binder*, so redroid cannot boot there. A custom WSL2
  kernel with binder is possible (build from Microsoft source, ~30 min,
  fragile, supply-chain risk if prebuilt) — not the easy path. This
  installer auto-creates an Ubuntu VM in VirtualBox instead. First setup:
  ~3 GB ISO + Ubuntu install 15–30 min, and **one Windows restart may be
  needed** after VirtualBox installs (setup auto-resumes after login).
  Virtualization (VT-x/AMD-V) must be on in BIOS.
- **Linux is direct** — no VM. CachyOS/Arch kernels ship binder; Ubuntu
  needs `linux-modules-extra` (installer handles it).
- **Your computer must stay on.** Close laptop = lab offline. This is
  2–3 users while the host is on, not 24/7 cloud.
- **x86_64 PC** runs x86_64 / pure-Java-Kotlin APKs fine; arm64-only native
  apps go through translation — many work slower, some crash. Test first.
- Android version is redroid 14 (pinned image), not 17.
- Needs: 8 GB RAM min (16 GB comfortable), 25 GB free disk Linux /
  45 GB Windows, admin/sudo once for packages.

## What gets installed

Docker + Compose, redroid (Android in a container, guest internet **off**,
no route to your home LAN), ws-scrcpy streamer (upstream, shell/devtools
disabled), Caddy password gate on `127.0.0.1:8000` only. ADB is never
published. Optional later: Cloudflare Tunnel + Access for invite-only
remote use — never expose port 8000 directly.

## Commands

```bash
./install.sh            # install / resume / update (idempotent)
./install.sh start      # start again
./install.sh stop       # stop (data kept)
./install.sh status
./install.sh uninstall  # remove containers + Android data
./install.sh --dry-run  # show plan, change nothing
```
Windows: same with `.\install.ps1 -Start|-Stop|-Status|-Uninstall|-DryRun`.

## Security notes

- Password required even on localhost; `.env` is chmod 600. Don't share it.
- Untrusted APK = privileged container on your PC. Guest network is
  isolated (`internal: true`), but treat the host as a test machine, not
  your bank vault. Invite-only; wipe data with `uninstall` between strangers.
- VM password (Windows) is in `state.json` — keep this folder private.

## NOT VERIFIED yet

Real Windows run (VirtualBox unattended + guestcontrol provisioning),
binder on every distro kernel, arm64-translation per app, phone latency.
Candidate only — test on Karn's CachyOS laptop first (Linux path), then a
real Windows PC, before any public release.

## Audit fixes 2026-12-18 (candidate v2)
- Login hash: bcrypt `$` signs now single-quoted in `.env` (unquoted,
  Compose/bash ate them — password would never have worked). Old `.env`
  auto-repaired on re-run.
- Arch/CachyOS: no `-Sy` partial upgrade; full upgrade only if needed.
- Windows: guestcontrol argument order fixed (subcommand first, per Oracle
  reference), target folder created first, copy errors fail loudly,
  install runs as the VM user (not root) with passwordless sudo inside the
  dedicated NAT-only VM so it cannot stall on an unanswerable prompt.
- Still NOT VERIFIED on real hardware: Karn's CachyOS laptop + a Windows PC.
