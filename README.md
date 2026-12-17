# Android Lab

Android Lab is an independent browser-based workspace for inspecting Android APK files and handing off to a separate browser-hosted Android runtime.

This repository contains the Stage 1 website foundation and the Stage 2 runtime handoff adapter. It does not bundle an Android system image or claim to control an Android session.

## Current release scope

Implemented:

- Responsive React-free TypeScript/Vite static website.
- Landing, lab, agent, privacy draft, terms draft and custom not-found pages.
- Local APK ZIP inspection, SHA-256 calculation and native ABI detection.
- Browser preflight for secure context, WebGL2, JSPI, memory estimate and OPFS.
- External WasmDroid runtime handoff in a separate tab.
- JSON report export.
- Exact HTTPS / localhost HTTP runtime URL allowlist.
- Route metadata, canonical URL, Open Graph image, JSON-LD, manifest and icons.
- Vercel headers and exact known-route rewrites.

Not implemented:

- WasmDroid embedding or parent-page SDK.
- Automatic APK transfer to the runtime tab.
- Android boot/install telemetry from the upstream page.
- MCP server or callable AI device-control tools.
- Cloud Android worker, user accounts, database, server-side APK storage or analytics.

The user must select the APK again in the separate WasmDroid tab. The website cannot verify that Android booted, the APK installed, or an app navigated successfully.

## Requirements

- Node.js 20.19 or newer.
- npm.
- Network access to the npm registry for the first dependency installation.
- A modern browser for local testing.

## Install and run

```bash
npm ci
cp .env.example .env.local
```

Set `SITE_URL` in `.env.local` to the canonical HTTPS origin. For local development, Vite falls back to `http://localhost:5173` if `SITE_URL` is not set.

```bash
npm run dev
```

Open the local URL printed by Vite.

## Tests and quality checks

```bash
npm test
npm run audit:source
npm run lint
```

The test script first compiles the application with the strict TypeScript configuration, then runs the Node test suite.

The lint command runs ESLint, Stylelint, Prettier and the source-policy audit. The production build runs `tsc --noEmit`, Stylelint/CSS validation, the source-policy audit and then Vite, in that order. Build and test runners print child-process spawn errors rather than returning an empty failure.

## Production build

Set `SITE_URL` to the final HTTPS origin before building:

```bash
SITE_URL=https://your-real-domain.example npm run build
npm run preview
```

`SITE_URL` is build-time only. It is used for canonical URLs, Open Graph URLs, JSON-LD, `robots.txt` and `sitemap.xml`. Production builds fail if it is missing or is not an HTTPS origin.

The generated sitemap contains `/`, `/lab` and `/agent`. The privacy and terms pages are legal drafts and are excluded from the sitemap and marked `noindex`.

## Vercel deployment

1. Import the repository into Vercel.
2. Set the project root to the repository root.
3. Set `SITE_URL` to the exact canonical HTTPS origin.
4. Set `VITE_RUNTIME_URL` only if a reviewed runtime fork is ready. The default is the upstream WasmDroid demo.
5. Set `VITE_RUNTIME_NAME` to the runtime label if overriding the default.
6. Use `npm ci` to install the exact dependency versions recorded in the committed `package-lock.json`.
7. Use `npm run build` as the build command and `dist` as the output directory.

The Vercel configuration rewrites only the known application routes. Unknown routes are not sent to the SPA; Vercel serves `404.html` with an HTTP 404 response. `500.html` is included as a static server-error page. Automatic replacement of Vercel platform error pages with `500.html` is an Enterprise-only Vercel feature; on Hobby, the file remains directly accessible but platform errors may still use Vercel's default page.

## Runtime handoff and CSP

The main Vercel origin uses a strict CSP and does not host the Android runtime. The runtime opens as a top-level page on its own origin. This avoids weakening the website CSP to accommodate WebAssembly workers or cross-origin isolation.

The current upstream runtime does not expose a documented embedding SDK or parent-page file-transfer API. A future fork needs a pinned commit, audited asset/licence provenance, runtime-origin response headers and a tested file-transfer/control path before automatic installation or MCP control can be claimed.

See:

- `docs/csp-performance.md`
- `docs/runtime-integration.md`
- `LICENSES/THIRD-PARTY-NOTICES.md`

## Storage and privacy

- APK bytes are read in the user's browser for inspection.
- The website does not upload APKs to a server.
- No account or database is required.
- No analytics or third-party script is included.
- The runtime is an external website and has its own privacy and storage behavior.
- The privacy and terms pages are drafts for legal review, not compliance statements.

## Build artifact policy

Do not commit or ship `dist/`, `.test-build/` or `node_modules/`. The ZIP source package is intended to be built from source in a network-enabled environment. Large Android runtime assets must stay outside the Vercel deployment and are not included here.

## License

The website source is MIT licensed. Third-party runtime assets are not bundled. Review the upstream WasmDroid, Linux, LineageOS and bundled application licences before redistributing any runtime image.
