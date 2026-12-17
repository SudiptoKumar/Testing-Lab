# CSP and performance ruling

## Main website policy

The Vercel website uses one strict policy on every route:

```text
default-src 'self'; base-uri 'self'; object-src 'none'; script-src 'self'; style-src 'self'; img-src 'self' data: blob:; font-src 'self'; connect-src 'self'; form-action 'self'; frame-ancestors 'none'; upgrade-insecure-requests
```

There is no `unsafe-inline`, `unsafe-eval`, `wasm-unsafe-eval`, inline event handler, inline style block, third-party script or runtime worker on the main origin.

## Explicit runtime exception

The Android runtime is not loaded by the Vercel website. It opens as a top-level page on a separate runtime origin. That origin may require:

- `Cross-Origin-Opener-Policy: same-origin`
- `Cross-Origin-Embedder-Policy: require-corp`
- `script-src 'wasm-unsafe-eval'`
- `worker-src blob:`
- exact runtime asset and Wisp relay origins in `connect-src`

This is a runtime-origin exception only. It does not relax the main website's CSP. The candidate header set is documented in `runtime-integration.md` and is NOT VERIFIED against a pinned fork.

## Performance budgets

Main-site target budgets:

- Initial JavaScript: at most 100 KB gzip.
- Initial transfer: at most 500 KB.
- Landing, agent and legal pages: no runtime binary/image downloads.
- Lab page: APK inspector and preflight only; runtime assets load only after the external runtime link is followed.

The Android image and snapshots are excluded from the main-site budgets because they are served by the separate runtime origin. The runtime may download hundreds of MB initially and can use around 3 GB of browser memory according to upstream documentation. The 39-minute first boot observed in Muse's Stage 0 environment remains a recorded risk.

Lighthouse mobile Performance 95+, Accessibility 100, Best Practices 100 and SEO 100 have not been measured in this chat environment. They remain acceptance targets, not claimed results.
