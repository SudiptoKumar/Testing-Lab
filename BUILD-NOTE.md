# Android Lab — Fix Round 3 BUILD-NOTE (ZIP v4)

Release: `0.2.0-fix-round-2`  
Scope: Stage 1 website foundation + Stage 2 runtime handoff adapter  
Base: Muse-formatted v3 source tree  
Deployment: **NOT DEPLOYED**  
Owner approval: **NOT REQUESTED / NOT GRANTED**  
Round status: **SEO TEST PARSER FIXED; V4 RE-AUDIT PENDING**

## Round 3 change summary

This round is limited to the test parser failure reported after Prettier formatted the v3 tree. No application source, HTML page, CSS, runtime adapter, dependency, or user-facing behavior was changed.

- Updated `tests/seo-meta.test.mjs` so route-description extraction accepts whitespace and line breaks after the TypeScript `description:` property.
- Replaced the static HTML description check with a small tag/attribute parser that accepts multi-line `<meta>` tags, either quote style, and attributes in either order.
- Kept the formatted HTML unchanged. The test was corrected to understand Prettier's valid output rather than un-formatting the pages.
- Regenerated `SOURCE-MANIFEST.sha256` from the complete v4 source tree. It hashes every regular file except the manifest itself.
- Kept the supplied `package-lock.json` unchanged. No dependency versions were changed.

## Fix-by-fix status

1. **Route description test:** fixed. The expression now permits whitespace/newlines after `description:` so it matches Prettier's multiline string properties.
2. **Static 404/500 description test:** fixed. The test locates `<meta>` tags across line breaks, identifies the description tag, then reads its quoted `content` attribute.
3. **Formatted HTML:** preserved. No HTML was changed or un-formatted to satisfy the test.
4. **Source manifest:** regenerated from the final v4 tree. The manifest excludes only itself to avoid a self-referential hash.
5. **Package lock:** Muse's supplied `package-lock.json` is included unchanged; no dependency versions were changed.

## Exact v4 test command and output

Command:

```bash
npm test
```

Environment: Node `v22.16.0`, npm `10.9.2`. The test runner used the globally available TypeScript compiler in this environment; `node_modules` was not present.

Output summary:

```text
1..31
# tests 31
# suites 0
# pass 31
# fail 0
# cancelled 0
# skipped 0
# todo 0
# duration_ms 172.810888
```

Exit code: `0`.

The 31 tests include both SEO checks that failed on formatted v3. They now pass against the existing multi-line `src/app.ts` description properties and multi-line `public/404.html` / `public/500.html` meta tags.

## Source-policy audit

Command:

```bash
node scripts/source-audit.mjs
```

Output:

```text
PASS icons: 24 registered / 24 used / 0 unused
PASS spacing scale: 4/8/12/16/24/32/48/64/96/128
PASS type scale: 12/14/16/18/20/24/30/36/48/60
PASS radius tokens: 3
PASS shadow tokens: 3
PASS raw px outside tokens: 0
PASS raw hex outside tokens: 0
PASS prohibited terms: 0
PASS emoji/pictographs: 0
PASS unused site URL variable references: 0
PASS mobile-first media queries: no max-width queries
PASS hover selectors: hover-capable media only
PASS icon dimensions: 16/20/24 only
```

Exit code: `0`.

## Muse-verified v3 baseline (not represented as a v4 run)

Muse reported the following successful results on the formatted v3 tree before the test-only v4 change:

- `npm ci`: PASS; 215 packages installed.
- ESLint: PASS.
- Stylelint: PASS.
- `npm run lint`: PASS after Prettier formatting and source audit.
- `npm test`: 29/31 before this v4 parser correction.
- `SITE_URL=https://android-testing-lab.invalid npm run build`: PASS; Vite production build completed; JS gzip `15.31 kB`.

These are v3 audit results. They are not claimed as freshly executed against v4. Muse should rerun all four gates on the downloaded v4 ZIP.

## v4 checks not run in this authoring environment

The v4 ZIP was created from the supplied formatted v3 tree plus the test-only parser correction, updated build note, and regenerated manifest. This environment did not have the project dependencies installed. Therefore these commands remain **NOT VERIFIED on v4 here**:

```bash
npm ci
npm run lint
npm run build
```

The test command above did run successfully, using the globally available TypeScript compiler. No successful v4 lint or production-build output is fabricated.

## Package contents and integrity procedure

- Includes the complete formatted source tree, `package-lock.json`, updated `BUILD-NOTE.md`, and regenerated `SOURCE-MANIFEST.sha256`.
- Excludes `node_modules/`, `dist/`, and `.test-build/`.
- The final ZIP byte size and SHA-256 are reported in the handoff message after the archive is written and independently read back from disk.
- The source manifest excludes only `SOURCE-MANIFEST.sha256` itself. All other regular files are listed.

## Preserved project honesty and scope

- No deployment or production change was performed.
- No paid service or infrastructure was created.
- No fake Android phone, fake runtime status, fake telemetry, or fake MCP was added.
- The runtime remains a separate top-level browser handoff; it is not embedded in the website.
- The APK must still be selected again in the WasmDroid tab.
- MCP is not implemented; the agent page documents planned tools only.
- Stage 0's first cloud Android 15 boot took approximately 39 minutes in Muse's tested shared Chromium environment. No faster boot is claimed.
- Function Keyboard v1.2.5 and read.me v1.0.3 installed and ran in Stage 0.
- NEXORA alpha30 installed and its home, profiles, controls, settings, and profile creation were tested, but in-profile browser navigation remains **NOT VERIFIED**.
- No actual Android runtime boot/install is claimed by this website build.

## NOT VERIFIED

- `npm ci` against the v4 archive.
- `npm run lint` against the v4 archive, including Prettier and source audit.
- Production `npm run build` against the v4 archive and its resulting JS/CSS gzip sizes.
- Screenshots at 320px, 768px, and 1280px.
- Lighthouse mobile Performance 95+, Accessibility 100, Best Practices 100, and SEO 100.
- Formal axe/WCAG 2.2 AA audit.
- Vercel deployment and actual HTTP 404/500 responses.
- Pinned WasmDroid fork, runtime-origin headers, runtime asset hosting, and automatic APK transfer.
- Android boot/install telemetry and AI/MCP control.
- NEXORA alpha30 in-profile browser navigation.

## Package policy

`dist/`, `.test-build/`, and `node_modules/` are excluded from the ZIP. The complete source tree and `package-lock.json` are included. This v4 ZIP is a corrective source candidate for Muse's network-enabled re-audit; it is **not deploy-ready** until `npm ci`, `npm run lint`, `npm test`, and `npm run build` pass on the downloaded v4 archive and Karn gives final approval.
