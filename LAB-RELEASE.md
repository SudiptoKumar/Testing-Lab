# Android Testing Lab · candidate release · 21 December 2026

**Decision for Muse and Karn. Keep Cloud first. Keep In-browser and Real phone. Hold Own PC as a private candidate pending proof on Karn’s CachyOS laptop. Do not fork Paneless or Holtdroid at this stage.**

The complete source tree is based on [SudiptoKumar/Testing-Lab at 5e278877](https://github.com/SudiptoKumar/Testing-Lab/tree/5e278877f6182347216139a8b8e53048b1f0f520). The BRIEF and supplied Holtdroid audit informed this implementation. The baseline Real phone guide and easy-setup matched the supplied material. The ZIP includes full replacement files. No account settings, forks, live deployments, Codespaces or physical devices were changed.

## Start here

| Need | Files in the ZIP |
| --- | --- |
| Open a preview | `app/(marketing)/own-pc/`, `app/(marketing)/real-phone/`, shared `lab-shell.tsx` and styles |
| Test on a computer before hosting | `easy-setup/README.md` and `public/own-pc/1.0.0/`, or `public/self-phone/1.0.0/` for a real Android phone |
| Review the installer | `scripts/own-pc/`, `scripts/self-phone/` and each page’s generated `commands.json` |
| Investigate Cloud | [CLOUD-START.md](CLOUD-START.md), `lib/phone/`, `deploy/cloudflare-cron/`, `app/api/health/` and the signed-in phone pages |
| Check the evidence | `evidence/screens/`, `evidence/logs/`, `evidence/health.txt`, `evidence/verification.md` and `evidence/changes.txt` |
| Check integrity | `SHA256SUMS` at the root covers every other file in this ZIP. Verify the archive itself against the separately supplied ZIP digest. |

## Permissions and user flow

Only use your own computer and authorized Android devices. Start as an ordinary user. Do not disable security checks, publish ports or accept unexpected elevation. The app keeps the existing Design 1 palette and Logo C. The guides use text steps and tabs. GitHub source actions use the real mark. The page does not pretend to know the state of a terminal on another computer. The local command reports actual progress.

**Real phone** at `/real-phone` needs no admin rights. Pick Windows, macOS or Linux, then USB or Wi-Fi. Follow the phone settings shown, copy one line and paste it into the named terminal. Approve debugging on the device. For Wi-Fi use Android 11 or newer on a private network and the separate pairing and connection ports. Enter the one-time code only in the local ADB prompt. Multiple devices, unauthorized connections, public addresses, port 5555 and invalid ports are rejected. The browser must support WebCodecs. Expect the desktop, browser and USB permissions or drivers to work already. No tool download or unpacking by hand is required on a supported system.

**Own PC** at `/own-pc` runs a local Android 15 portal. Copy the line into the terminal on the target machine, wait and use the password printed when the tab opens. Sign in locally, create a session, then upload the intended APK. The command prepares the portal. It does not silently launch or install private APKs. OS consent, a possible restart, login and phone approval remain human actions. The page provides View command, clipboard fallback, keyboard navigation and separate one-line status, stop and uninstall operations. Use the same setup line to resume. Completed installs, verified artifacts and VM state are reused. An interrupted file download can restart from the beginning.

| Own PC route | Prerequisites and cost | Behavior |
| --- | --- | --- |
| Linux x86-64 or ARM64 | 8 GB RAM, 12 GiB free, binder and binderfs, ordinary desktop user, Bash, curl and SHA-256 tools | Checks the kernel and can load binder. Installs Docker from configured signed package repositories for supported pacman, Ubuntu apt or dnf environments. May request sudo. Requires Docker Engine 28+ and Compose 2.23.1+. No automatic kernel replacement. |
| macOS Apple silicon | 12 GiB host RAM, 40 GiB free, virtualization and a supported macOS with VZ | Fetches pinned Lima and Ubuntu ARM64. Starts a private VM with 4 CPUs, 8 GiB and a 40 GiB virtual disk. The guest runs the same Linux script. Only the portal is forwarded to host loopback. Intel Macs cannot use this Own PC route. |
| Windows x64 | 12 GB host RAM, 40 GiB free, firmware virtualization and Windows PowerShell or compatible PowerShell | No native server and no WSL2 dependency. Uses a signed Oracle VirtualBox installer and Windows OpenSSH if missing. Generates private SSH keys and a NoCloud ISO. Installs Ubuntu x64 in a NAT VM with 4 CPUs and 8 GiB. Allow several GB, 15–30 minutes or longer, driver permission, temporary network interruption and a possible reboot. Paste the same line after reboot. |

A missing binder kernel, blocked software policy, unavailable packages, missing system tools, restricted external downloads, untrusted signature or occupied port can prevent setup. Never disable Secure Boot, Gatekeeper, Defender, SSH verification or execution policies to bypass an error. VM service installation and kernel support vary by OS release. The times are planning estimates.

## Before the site is published

The hosted one-liners download from `https://apptestlab.vercel.app`. They require the exact release bytes at the versioned public paths. They were tested against local serving. This package does not make them live. For the laptop proof, verify the ZIP independently, extract it, open the extracted root in Terminal and run just one of these local entry points. No separate upstream downloads are needed.

| Purpose | Linux | macOS | Windows PowerShell |
| --- | --- | --- | --- |
| Own PC | `bash easy-setup/install.sh` | `bash easy-setup/install.sh` | `.\easy-setup\install.ps1` |
| Real phone USB | `bash public/self-phone/1.0.0/install-linux.sh usb` | `bash public/self-phone/1.0.0/install-darwin.sh usb` | `.\public\self-phone\1.0.0\install.ps1 usb` |

For Own PC append `status`, `stop` or `uninstall`. For Real phone replace `usb` with `wifi` or `uninstall`. Linux and Windows Paneless open automatically with a fresh managed profile if the local mirror is available. Existing profiles that disable the listener retain that preference and need a click on **Mirror in browser**. Mac uses a separate scrcpy viewer with video, touch, Home, Back and Stop. Audio and the rest of Paneless are unavailable on that route.

Close mirroring and quit Paneless or end the Mac stream. Forget Wi-Fi pairing and turn off debugging afterwards. The Real phone uninstaller requires REMOVE and only removes the managed copy in `~/.android-testing-lab-phone`. It preserves unrelated profiles, shared ADB keys and Windows Paneless settings. Debugging grants broad control. Paneless binds its own loopback server, and the separate Mac viewer requires a random session token and checks Host and Origin. Neither real-phone viewer uses the Own PC portal password. Keep your local computer private and close the viewer when done.

## Security and removal

- Powered by Holtdroid (Apache-2.0). The upstream Docker template enables unauthenticated access and publishes an unrestricted host port. This integration changes those defaults before startup. The only published portal address is `127.0.0.1:18808`. The provider has no published port. No host ADB port, LAN proxy, public tunnel or public share is configured. In Windows only a loopback SSH NAT rule on 22973 connects to the guest. Its host key is pinned and a local SSH tunnel carries the portal. Lima ignores other forwarded ports. Loopback does not isolate hostile programs or other users of the same computer.
- Password authentication is mandatory. The installer generates a random 128-bit password and a separate session secret in the Linux host or guest private folder. It checks Docker's effective bind address, health, rejection of anonymous access and successful password login before opening the tab. It stops Compose on a failing portal check. It never writes the password to the progress log. It is printed in the local terminal and visible to administrators with access to Docker. Avoid recording the terminal or copying credentials into support messages.
- The Docker provider needs root access to the Docker socket. Treat that as host administrator access. Android shares the Linux kernel and the guest can use the network. Use a dedicated isolated test machine, trusted APKs and no production accounts. Do not run a second Holtdroid provider on the same engine. Upstream manages session containers with host-wide labels. This is not a multi-tenant security boundary.
- The Compose file has one slot, one pinned Android version, no Chromium sync or remote app source, and no enabled browser ADB, SSH gateway, recordings, MCP, scripting or WebDriver service. AOSP has no Google Play guarantee. A driver, distribution package or pre-existing hypervisor can change independently of the downloaded release. Signed OS package channels handle Docker, OpenSSH and kernel modules. They are not independently byte-pinned in this ZIP. A compromised site could replace both a command and its hash. Independently review release hashes before production.
- Windows logs are under `%LOCALAPPDATA%\AndroidTestingLab-OwnPC\progress.log` and `ssh-last.log`. Mac and Linux use `~/.android-testing-lab-own-pc/progress.log`. VM guests also have the Linux log. Progress and stage errors are recorded. External programs can print additional details in the terminal. Read the last error before resuming. Do not share keys, VM seed files, APKs, session URLs, passwords, cookies, tokens or complete inspect output.
- End sessions in the portal before Stop. Stop preserves the environment. Uninstall requires REMOVE, removes the dedicated VM or project volumes and its private credentials, and leaves shared packages, Docker image layers and OS features intact. The legacy unverified Caddy and Android container recipe has been retired in this tree. The new installer neither imports nor deletes an older setup. Back up any wanted data first.

## Release and integration

1. Base a review branch on the commit above. If the working branch has advanced, integrate the full files in `evidence/changes.txt` and reconcile conflicting changes before applying them. Remove the four retired legacy files listed there. Keep private environment variables, the production database and owner secrets outside this archive. No migration is needed for this change.
2. Use Node 24.24.0 and pnpm 12.8.1. Install dependencies with `pnpm install --frozen-lockfile`. Supply `EMULY_BASE_URL` and existing settings as described by `.env.example`. To render the private candidate on Linux or Mac, run the following in an isolated environment with local database storage. The regular public build must leave both Own PC variables unset until the proof decision.
   
```sh
export EMULY_BASE_URL=http://localhost:4321
export LAB_OWN_PC_PREVIEW=1
pnpm build
pnpm lint
pnpm test
pnpm verify:setup
pnpm verify:setup-ui
```

3. The UI test uses Playwright Chromium. Set `CHROMIUM` to an installed Chrome for Testing executable if needed. Its own loopback server uses a new test database and synthetic session. For a manual private preview, use the project's normal local application startup with the preview variable. Do not expose a preview deployment to the public. The flag controls page visibility, not authentication of static script URLs. The home page remains at three choices during preview.
4. For a new release, create a new version directory, update the version paths in both generators, recheck original vendor hashes and image indexes, review the entire scripts and regenerate with `node scripts/own-pc/release.mjs` and `node scripts/self-phone/release.mjs`. Never replace an already distributed version in place. Check in the generated JSON and exact UTF-8/LF payloads together. CI checks regeneration, installer tests and the PowerShell syntax helper. A failing digest must stop release. Keep the existing pinned release available for rollback unless unsafe.
5. Run the device proof below and independent Windows and Apple-silicon acceptance before claiming platform support. On an authorized deployment, serve the reviewed installer files unchanged over HTTPS and compare SHA-256 of bytes received with the generated manifests. Verify paths, no redirects, same headers, no HTML error page and clipboard behavior. Publish versioned files before enabling the page. The public command host is fixed in the generators. Origin changes require rebuilding and retesting the commands.
6. **Only after a reviewed pass** set `LAB_OWN_PC_CACHYOS_PROOF_SHA256` to the actual lowercase SHA-256 of Karn’s signed-off proof record, then rebuild. This is an operator attestation. The code checks its format and does not independently authenticate evidence. The next build adds Own PC as option four. Other platforms remain labelled candidates. Clear both flags and rebuild to withdraw the option. Keep Paneless until a separate decision about a proven physical-device replacement.
7. The hosted scheduler uses a different deployment from the site. See [CLOUD-START.md](CLOUD-START.md). An app-only deployment cannot create a missing external trigger. No deployment or fork was performed here.

## Fork decision and component pins

**Do not fork any upstream project now.** Maintain the UX, verified bootstrap, guest provisioning, private Compose configuration and release tooling in Testing-Lab. These changes need no upstream source modification. A fork would require build infrastructure, OS signing, vulnerability triage and merging upstream fixes across additional repositories. Holtdroid is young and its [security policy](https://github.com/holtdroid/holtdroid/blob/v1.0.0/SECURITY.md) limits patch coverage. Monitor advisories continuously and review upstream releases monthly or immediately for a security fix. Pinning still requires these updates.

| Component | Review and pin |
| --- | --- |
| [Paneless](https://github.com/Stiviemain/paneless/releases/tag/v1.0.0-beta.10) | v1.0.0-beta.10, commit `4075ed0da9643a51de50dd38a609d7fd61deee16`. The official Windows portable ZIP and Linux x64 tar include ADB and scrcpy 5.0.1. `Platform.cs` and `Stores.cs` define the profile. `BrowserBridgeServer.cs` supplies loopback viewing. The Mac asset is absent, so the Mac integration uses [scrcpy 5.1](https://github.com/Genymobile/scrcpy/releases/tag/v5.1) directly. |
| Real phone dependencies | `public/self-phone/1.0.0/setup.mjs` stores all four archive sizes, SHA-256 values and deterministic extracted file hashes. `scripts/self-phone/release.mjs` pins four [Node.js 24.24.0](https://nodejs.org/dist/v24.24.0/) archives and executables. Detailed results are in `evidence/logs/artifacts.log`. |
| [Holtdroid](https://github.com/holtdroid/holtdroid/tree/v1.0.0) | v1.0.0, commit `88694683fef28031adf9d0f3fccb438ab999abeb`. `deploy/docker/compose.yaml` and `internal/auth/auth.go` allow external authentication configuration. `internal/api/server.go`, `internal/api/auth.go` and `internal/provider/docker/docker.go` define the health, login and pull policy behavior. |
| API and Docker provider | `ghcr.io/holtdroid/holtdroid` tag 1.0.0 pinned to `sha256:bdabb0f9b385189834f6100ce2cb822b51dc87c0713aa028f1315d3044f21307` |
| Session | `ghcr.io/holtdroid/holtdroid-session` tag 1.0.0 pinned to `sha256:006bddb577b2b2d4ad84cb394c7d2174933aac69a49af3d37109799e94f40fd5` |
| Android | `ghcr.io/holtdroid/holtdroid-redroid` tag 15 pinned to `sha256:862da632fbafe94086b21ebadc58d9692cd8607cec2e65b358c4aa8a8b121892` |
| VM tools | [Lima 2.3.1](https://github.com/lima-vm/lima/releases/tag/v2.3.1), [VirtualBox 7.2.24 build 175303](https://download.virtualbox.org/virtualbox/7.2.24/), [Ubuntu Noble cloud images dated 20261213](https://cloud-images.ubuntu.com/releases/noble/release-20261213/). Full SHA values and sizes are in `evidence/downloads.txt`. The Windows installer also checks Oracle Authenticode on Windows. |

All three saved OCI index documents match their own SHA-256 digests and list Linux amd64 and arm64. Docker verifies layer content when pulling. No layers were run here. The original [Docker port guidance](https://docs.docker.com/engine/network/port-publishing/) explains the minimum Engine version. Use [Android debugging](https://developer.android.com/tools/adb) only with trusted hosts.

### Escalation only if a reproducible source defect blocks release

- Muse should document a failing fixture and first attempt an upstream fix. If the wrapper cannot solve a required Paneless change, fork only `Stiviemain/paneless` into `SudiptoKumar/paneless`. Branch `lab/browser-launch-v1` from the reviewed commit. Add explicit loopback launch and profile options in `src/Paneless.App/App.axaml.cs`, `Views/MainWindow.axaml.cs`, `Services/BrowserBridgeServer.cs` and `src/Paneless.Core/Stores.cs` as needed. Add launch and listener tests, amend `.github/workflows/release.yml` and keep a separate upstream remote. Do not copy upstream publishing credentials or enable its package distribution workflows.
- Only if a required portal or provider change demonstrably cannot be configured, fork `holtdroid/holtdroid` alone to `SudiptoKumar/holtdroid`. Branch `lab/private-provider-v1` from the reviewed commit. Limit edits to the demonstrated defect in `internal/api/config.go`, `internal/provider/docker/docker.go` or the portal source, with regression tests, `deploy/docker/compose.yaml` and `.github/workflows/release.yml`. Leave companion project images pinned. Use distinct Lab image names and retain upstream attribution.
- For either future fork use protected release tags from a tested branch, review upstream diffs monthly, run OS-specific smoke tests, build in isolated runners, generate SBOMs, sign artifacts and publish SHA-256 checksums and attestations. For containers publish multi-architecture images and record index digests. Update the Testing-Lab pins in a separate reviewed change, keep rollback pins and rebuild the one-liners. If the owner cannot sustain that work, hold the affected feature.
- Preserve `LICENSE` and `NOTICE.md` for Emuly, `docs/self-phone/Paneless-LICENSE.txt`, Paneless third-party notices and scrcpy's license. Retain the full Apache license, attribution, relevant upstream notices and prominent change statements for Holtdroid. No top-level upstream NOTICE was present in v1.0.0. The modified recipe includes `docs/own-pc/NOTICE`. Do not use any upstream project’s trademark or logo as the Lab brand.

## Karn’s CachyOS proof · NOT VERIFIED

Use an isolated machine with an expendable test account and trusted APKs. Record OS, kernel, RAM, storage, architecture, Docker and Compose versions, exact installer digest, date and redacted results. The supplied i5, 16 GB and 50 GB estimate does not prove kernel support.

1. Check binder and binderfs. Record the result of `grep -w binder /proc/devices` and `grep -w binder /proc/filesystems` before and after the installer. If the module cannot load, stop and report the kernel and exact error.
2. Run the local Linux entry point. Save redacted progress and Compose health. Confirm only loopback port 18808, no host ADB or public forwarding, anonymous sessions denied, password login accepted, and no secrets in logs. Confirm the portal opens automatically.
3. Create one Android 15 device. Observe actual Android boot and responsive controls. Record timings and a real screenshot. Install and open **Function Keyboard** and **NEXORA** separately. Record APK hashes, versions, any ABI or Play dependency failures and screenshots.
4. Check USB on a personally authorized phone through the retained Real phone option. Record approval, live picture, interaction, disconnect and revocation. This does not establish Holtdroid physical-provider compatibility. That provider is intentionally absent from default Compose. Its upstream Helm profile uses privileged host networking and USB access. Do not expose host ADB to make it work. A replacement decision needs an additional isolated, independently reviewed Holtdroid USB test.
5. End sessions, test status, stop, start twice, reboot/resume and uninstall. Verify the app data deletion boundary and unchanged unrelated Docker resources. Redact all keys, serials, passwords, tokens and personal content. Retain failures as evidence. If any acceptance item is missing, keep the fourth option off and retain Paneless.

**Still NOT VERIFIED** — real hardware, fresh OS package installs, VM creation and reboot, Ubuntu binder availability, Docker engine pull/up, actual portal authentication, APK installs, USB or Wi-Fi pairing, real video latency, Play compatibility, split packages, root or ABI behavior, real cleanup and upgrades, remote security review, deployed script URLs, production scheduler recovery, real billing, actual prebuild hits or timing, and the original phone’s root cause. No verification of an operational Windows, Mac, CachyOS or live Codespace start is implied by the local tests.
