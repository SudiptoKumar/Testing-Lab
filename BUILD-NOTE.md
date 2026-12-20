# Build note — hosted merged candidate (not deployed)

Base: Emuly pinned commit `ea7273ac44818019eceb76172a4c9e2a66ed847a` (MIT,
see NOTICE.md) + Design 1 Light minimal (ink #101828, canvas #fbfbfd, teal
#027a6b, wallpaper-a, Lucide only, zero emojis) + Astra fixes below.
Everything runs inside this website: GitHub sign-in (codespace scope only),
create/start/stop/delete cloud phone, stream + touch in page, APK drag-drop
install, screenshot, honest quota (~30 phone-hours/month GitHub Free,
estimate-only). In-browser Android and Paneless stay secondary.

## Astra fixes applied
- Keep-awake ping/retry times persisted (`phones.last_ping_at`,
  `phones.last_ping_retry_at`, append-only migration) and keep-awake now runs
  inside `reconcile()` after idle-stop, so the stateless `/api/cron` pass is
  safe every minute without a VM scheduler.
- `/api/cron` early-exits when no phone is running/booting/stopping: one
  indexed EXISTS read + scheduler-run record per idle minute; housekeeping
  (diagnostics prune, deleted-phone purge) runs hourly while idle.
- CSP: per-request nonce + strict-dynamic for scripts (no unsafe-inline /
  unsafe-eval in production), connect-src allows https/wss
  `*.app.github.dev`, frame-ancestors 'none'. Style attributes still need
  style-src unsafe-inline (React inline styles cannot carry a nonce).
  Production rollout: ship report-only first, watch violations, then enforce.
- Analytics removed (components and dependencies). Phosphor icons replaced
  with Lucide. Passkey relying party moved to apptestlab.vercel.app.

## Free infra
Vercel Hobby (bom1) + Turso Free (aws-ap-south-1) + Cloudflare Workers Cron
every minute pinging `GET /api/cron` with the bearer secret
(`deploy/cloudflare-cron/`, 409 lease = OK). Watch Turso writes (10M/month)
and Vercel Active CPU (4h/month) in week 1; fallback pinger every 2 minutes.
Idle-stop still has GitHub's own idle timer as backup if cron is down.

## Env names only (values set by Karn in Vercel, never in chat)
EMULY_BASE_URL, EMULY_GITHUB_CLIENT_ID, EMULY_GITHUB_CLIENT_SECRET,
EMULY_TOKEN_KEY, EMULY_DATABASE_URL, EMULY_DATABASE_AUTH_TOKEN,
EMULY_DIRECT_SECRET, CRON_SECRET. Optional: EMULY_MAX_PHONES,
EMULY_RELAY_DAILY_MB, EMULY_TEMPLATE_REPO, EMULY_TEMPLATE_REPOSITORY_ID,
EMULY_DEVCONTAINER_PATH, EMULY_PLAYSTORE_DEVCONTAINER_PATH.
EMULY_COOKIE_INSECURE must stay off in production.

## Karn-only taps
1. Create GitHub OAuth App (homepage https://apptestlab.vercel.app, callback
   https://apptestlab.vercel.app/auth/callback); put client ID/secret in
   Vercel himself.
2. Create Turso DB; put EMULY_DATABASE_URL / EMULY_DATABASE_AUTH_TOKEN in
   Vercel himself.
3. Generate EMULY_TOKEN_KEY (32-byte base64), EMULY_DIRECT_SECRET (32+ chars),
   CRON_SECRET into Vercel himself.
4. Deploy the Cloudflare cron Worker and set its CRON_SECRET secret himself.
5. Fork template repo + enable Codespaces prebuild (billed to him), or approve
   the upstream template for phase 1.
6. Approve one live Codespace test using his hours, then phone-test.

## Known limits
- Undocumented GitHub Dev Tunnels path can break without notice (biggest
  platform risk). One GitHub account per person; no pooling or resale.
- Quota countdown is estimate-only: codespace scope cannot read billing.
- Guide/comparison pages and agent-skill content still carry upstream text
  (rebranded name/domain); prune or rewrite before public launch.
- Live phone boot, stream, APK install and quota: NOT VERIFIED (no deploy,
  no Codespace hours used for this candidate).

## Verification (local, 2026-12-20)
- `next build` PASS; `tsc --noEmit` PASS. Note: the CSP nonce makes routes
  dynamic (`export const instant = false` in the root layout); static
  marketing pages are no longer prerendered. That is the nonce cost.
- Targeted tests PASS 22/22 (keep-awake persistence, reconcile early-exit,
  CSP, passkeys) plus database migration test 4/4.
- Full suite: 992 pass, 17 fail, 7 skip of 1017 before the migration-test
  expectation fix; remaining failures are environment-bound in this VM
  (runner disk-space check, file-mode, proxy/forwarder) and pre-date this
  merge. Full suite NOT VERIFIED green.
- Local production server: home/login 200, /app redirects to login,
  /api/cron without auth 401, CSP nonce header present, zero console errors,
  no horizontal scroll at 390 or 1280. Screenshots in `screenshots/`.

## Icons pass (2026-12-20)
Lucide icons added/normalized across nav, sign-in, cards/steps, buttons, quota, phone controls, APK panel, screenshot/record, status pills/menus. Sizes 16/20/24, strokeWidth 1.75, zero emojis/glyph icons in touched UI. Build PASS, lint PASS (424 pre-existing warnings, 0 errors), home/login screenshots overflow 0, console errors 0.
