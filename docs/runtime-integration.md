# WasmDroid runtime integration design

## Current integration state

This release uses a real external-runtime handoff. It does not embed WasmDroid, transfer the selected APK automatically, receive device telemetry, or control Android. The runtime link opens `https://wasmdroid.dev/` by default. A forked runtime can be selected with `VITE_RUNTIME_URL` and `VITE_RUNTIME_NAME`.

The upstream repository is a complete browser application, not a documented React component or public embedding SDK. The current upstream source layout includes `site/`, `worker/`, `relay/`, `local/`, `deploy/`, and the `unkernel` submodule. Its browser runtime uses a Linux kernel compiled to WebAssembly, an ARM64 emulator, WebGL 2 rendering and browser storage. The upstream README describes Android 15, 16 and 17, ARM64 apps, browser memory use around 3 GB, and internet through its relay. These are upstream statements, not a guarantee for every browser or machine.

Stage 0 evidence supplied by Muse is preserved separately: Android 15 / 1080p used about 288 MB of download in roughly 2 minutes; its first cloud boot took about 39 minutes of black screen on 4 shared CPUs with SwiftShader software Vulkan. The upstream roughly 1-minute normal-hardware claim has not been verified on desktop in this evidence set. Function Keyboard v1.2.5 installed, launched, worked as the system IME and typed `Hi` with suggestions. read.me v1.0.3 installed and its home/editor/settings worked. NEXORA alpha30 installed and its home, profiles, controls, settings and profile creation worked, but profile Open / Open browser did not navigate within 20 seconds; in-profile WebView navigation remains NOT VERIFIED. Muse's Linux VM had about 0.8 GB free RAM and no KVM. All three tested apps were ARM64; Stage 0 cost was $0.

## Origin separation

Use two origins:

- Main website: `https://<site-domain>` on Vercel.
- Runtime: `https://<runtime-domain>` on a Cloudflare Worker/Pages deployment backed by R2.

Do not iframe the upstream application as an assumed integration. Keep the runtime top-level in a separate tab. The main website uses a strict CSP and does not enable cross-origin isolation. The runtime origin owns its COOP/COEP and WebAssembly policy.

## Runtime-origin response headers

The following is a candidate policy for a forked runtime, not a verified upstream-compatible header set. Validate it against the pinned WasmDroid build in Chromium DevTools before release:

```http
Cross-Origin-Opener-Policy: same-origin
Cross-Origin-Embedder-Policy: require-corp
Origin-Agent-Cluster: ?1
Content-Security-Policy: default-src 'self'; base-uri 'self'; object-src 'none'; script-src 'self' 'wasm-unsafe-eval'; worker-src 'self' blob:; style-src 'self'; img-src 'self' data: blob:; font-src 'self'; connect-src 'self' wss://<relay-domain> https://<asset-domain>; form-action 'self'; frame-ancestors 'none'
X-Content-Type-Options: nosniff
Referrer-Policy: no-referrer
```

Important:

- `wasm-unsafe-eval` is a WebAssembly-specific CSP permission. It is not the JavaScript `unsafe-eval` permission.
- Do not add `unsafe-inline` or `unsafe-eval` without a separate evidence-backed owner exception.
- `worker-src blob:` is a candidate because worker creation may use Blob URLs. Confirm actual worker URLs in the selected upstream commit.
- If assets are served from another origin, they must satisfy COEP through CORS or an appropriate CORP response. Prefer serving runtime files through the runtime Worker origin to reduce cross-origin dependencies.
- The upstream relay uses WebSocket transport. Add only the exact relay origin to `connect-src` after confirming it in the browser network panel.
- The main Vercel origin must not receive the runtime's relaxed policy or COOP/COEP headers.

If the runtime fails under this policy, capture the exact browser console/CSP error and make a reviewed, minimal exception. Do not silently weaken the policy.

## Asset hosting decision: Cloudflare R2

Use R2 Standard for large runtime images and snapshots. Keep all large files out of the Vercel deployment. As of 17 December 2026, Cloudflare documents a free allowance of 10 GB-month Standard storage, 1 million Class A operations and 10 million Class B operations per month, with no egress charge. Usage beyond the allowance can incur charges; monitor it and configure owner billing limits before public launch.

Recommended initial asset scope: one tested Android version (Android 15), one 1080p / 4-CPU snapshot set. Do not mirror Android 16/17 or additional snapshot variants until Stage 0-style tests justify them. The current upstream release listing shows an Android image around 938 MB and snapshot assets in the hundreds of MB; actual sizes vary by release. Verify every downloaded asset against its published SHA-256 before use.

Suggested deployment flow:

1. Pin the WasmDroid commit and submodule commit used for the tested runtime.
2. Clone with submodules and follow the upstream build inputs in its README.
3. Build the runtime page and image from the pinned source.
4. Upload image chunks and snapshot assets to a private R2 bucket.
5. Serve them through the runtime Worker, which adds the required response headers and enforces read-only asset paths.
6. Deploy the Wisp relay separately and restrict its origin/traffic according to the upstream relay design.
7. Set `VITE_RUNTIME_URL=https://<runtime-domain>/` in the Vercel project after the runtime domain is deployed.
8. Verify cold boot, warm restore, APK install, browser network, file transfer, reset and persistence on the target cloud Chromium environment.

The current website does not upload APKs to R2. APKs remain in the browser tab. R2 is only for runtime distribution assets.

## Runtime URL validation

The website accepts only HTTPS runtime URLs on any host, or HTTP URLs on the exact loopback hosts `localhost`, `127.0.0.1` and `[::1]` for local development. It rejects FTP, JavaScript, data, file and other schemes, remote HTTP, embedded credentials, query strings and fragments. The parsed origin is used for origin comparisons; a same-origin string with a different scheme is not accepted.

## File transfer and AI-control path

The upstream project does not document a public embedding or parent-page file-transfer API. This release therefore requires the user to select the same APK again in the runtime tab.

For AI automation, prefer a Playwright-controlled browser session that opens the runtime directly and selects the APK from the agent's local filesystem in the runtime's own file input. This avoids relying on cross-origin `postMessage` across a COOP boundary. A future MCP server can expose Playwright operations after the runtime DOM/control path is inspected and tested.

Do not publish `lab.install`, `lab.tap`, `lab.swipe`, `lab.type`, `lab.screenshot`, `lab.app_info` or `lab.stop` as callable MCP tools until each operation has a verified runtime-side implementation and tests. The `/agent` page lists these as planned only.

## License and attribution gate

The WasmDroid repository identifies its own repository/page code as MIT. The upstream release notes also identify separate licenses for the `unkernel` code, Linux kernel patches, GL renderer, fonts, dependencies, LineageOS image components, microG and bundled apps. The Android image and snapshots are not covered by the repository's MIT license as a whole.

Before redistributing a forked image or snapshot:

1. Preserve the upstream MIT license and attribution.
2. Include the exact upstream `licenses.md` and component notices with the image release.
3. Audit the LineageOS image recipe and every bundled application license.
4. Preserve GPL source-offer/source-publication obligations for GPL components.
5. Do not redistribute any image whose complete component provenance is unresolved.

This source package links to the upstream project but does not contain or redistribute WasmDroid binaries, LineageOS images, snapshots or Android system files.
