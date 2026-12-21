# Cloud phone start incident and recovery

## What the evidence establishes

Karn reported `phone-frosty-marlin` displaying “Starting the codespace” for 15 min 41 sec. This is the reported observation. The evidence folder contains a rendered reproduction with a synthetic local phone. No original screenshot binary, account timeline, provider request IDs, start response, deployment settings, VM logs or billing records for that phone were available.

Two unauthenticated GETs to [the site's health endpoint](https://apptestlab.vercel.app/api/health) on 21 December 2026 at 05:07 and 09:21 Dhaka returned HTTP 503, `late: true` and `last_run_at: null`. See `evidence/health.txt`. The responding deployment could not show a scheduler heartbeat. That finding warrants an operational check. It cannot identify the missing link or prove why a particular start waited. No authenticated endpoint was called against production, no phone was created and no scheduler was deployed.

## What changed in the code

| Finding in the supplied baseline | Change in this package |
| --- | --- |
| `lib/phone/phone-mutations.ts` confirmed create and started setup for Available, but a newly confirmed in-flight create lacked the short watch used by Wake. `pollStart` could return at the deadline or after errors without persisting a provider timeout. | `confirmCreation` records a durable start time, prebuild evidence when supplied and a fast watch when setup is connected. `pollStart` reads every 5 seconds for at most 90 seconds under a lease. A 403 or 429 or three consecutive read failures end the fast path. |
| Cards and detail read stored state. The event stream can stay healthy while no service contacts GitHub. The two pages arrange a gated sync after a server render. | `components/phone/phone-mutations.tsx` requests a fresh server render every 20 seconds while a waiting tab is visible, including when the stream is quiet. It checks again on return to the tab. `lib/phone/sync-gate.ts` enforces the shared 15-second floor and stored provider backoff for page calls. Both pages under `app/(app)/app` use the fallback. |
| The minute gate and scheduler could exclude an unresolved create with a provisional name, especially after a lost response. | `reconcile-gate.ts`, `scheduler.ts` and `poller.ts` include unresolved attempts. `recoverCreations` looks for one matching stored display name. No second create is submitted. Ambiguity stays unresolved. A successful listing with no match after the existing 30-minute window records a visible failure. Check GitHub before any new creation. |
| A missing list entry during startup could be treated as deletion. Status text could confuse a waiting machine with Android installation. | During an active hosted start the service gets the owned resource directly before deciding. An uncertain lookup fails safely. `phone-stage.ts`, `phone-status.ts` and `phone-lifecycle.ts` distinguish provider state, Android setup, emulator boot, stop pending, confirmed stop and uncertainty. A conflicting ID pauses automatic action. |
| Some custom template overrides omitted the requested devcontainer path, preventing a match with the intended prebuild. | `lib/phone/phone-template.ts` preserves the correct image path and uses main for the Testing-Lab override. Checks in `phone/scripts/setup.sh` and `boot.sh` avoid early-exit pipeline races under pipefail when looking for an existing AVD or successful remount. |
| Keep-awake already existed. A heartbeat at the start of a failed run alone could look healthy. | `app/api/health/route.ts` requires a recent completed success as well. `deploy/cloudflare-cron/worker.js` pins the target origin, disallows redirects, bounds waits, rejects off/error responses and treats a 409 lease conflict as busy. |

## Timeout policy and budget

The following thresholds are candidate engineering choices. The user's 15m41s report is the regression case. These thresholds require a working scheduler or an open, connected waiting page. A suspended tab or provider outage can delay a decision.

1. The regular transport has a 15-second request deadline. Wake that still reports Shutdown is retried once only if a fresh read confirms Shutdown in the second two-minute grace window. A create POST is never automatically replayed.
2. After five minutes of provider startup, `observeStart` makes an additional direct read and records `start.recheck`. The periodic jobs remain responsible once the short watcher ends.
3. At or beyond 15 minutes, only a still-starting, owned machine with idle Android can qualify. Verify the direct result against the name, provider ID, lease, original start and current state. A Keep request or existing Android setup attempt excludes it. Never send stop on a failed lookup. An Available result follows setup. Rows without a reliable start get a new full window.
4. The first stop is reserved durably with `stop_reason=start_timeout` and a `start.timeout` event before the POST. A 202 is only acceptance. A fresh Shutdown confirms the stop. If it still reports startup, retry once after at least 90 seconds and a fresh check. If confirmation fails, show “Stop unconfirmed” and a manual Stop action. A prolonged ShuttingDown acknowledgement becomes uncertain after three minutes without another automatic POST. Time may still be billed. No forced delete, replacement or reboot loop.
5. Once the provider is Available, the normal setup and Android deadlines apply independently. Inspect `startSetup` and `kickBoot`. The existing setup rules cover 30 minutes spent working and an hour of repeated setup failure. The existing boot limit is 15 minutes. No faster boot on real hardware is claimed.

## Restore the scheduler

Keep production secrets out of Git and out of browser variables. Choose one scheduler owner. This package targets the supplied Cloudflare Worker with Vercel. The optional VM scheduler uses the same database lease. If it is already running, inspect it before enabling another scheduler.

1. Deploy the reviewed hosted application with its existing database, GitHub OAuth configuration, seal key and canonical HTTPS base URL. The fixes require no new migration. Confirm the branch and database are the intended ones. Set `EMULY_CRON_OFF=0` and set the same high-entropy `CRON_SECRET` in Vercel and Worker Secrets. Rotate if previously exposed.
2. After authorizing a deployment in the correct Cloudflare account, use the commands below from the project root. The checked-in `wrangler.toml` schedules one UTC tick per minute. Check both copies of the canonical origin if the deployment domain changes.

```sh
cd deploy/cloudflare-cron
wrangler secret put CRON_SECRET
wrangler deploy
wrangler tail
```

3. Inspect trigger history and Worker failures, Vercel request logs and the `scheduler_runs` row named `reconcile`. A 401 suggests absent or differing secrets. An off result means `EMULY_CRON_OFF` needs review. A 409 means another pass owns the lease. Repeated conflicts without a recent completion need investigation. An unexpected redirect, 403 or HTML response can indicate deployment protection, routing or a wrong origin. Never paste bearer values into logs or screenshots.
4. Observe two advancing run timestamps and completed successes at `/api/health`, then alert on 503 or a heartbeat older than five minutes. Watch rate limits, function time, database writes and quota. Do not repeatedly trigger the authenticated production cron for a test. It can act on existing users' machines.
5. In `lib/phone/reconcile.ts` idle shutdown runs before `createKeepAwake`. The latter persists its ping and retry times, with budget and retention work delegated to the poller. Keep-awake protects eligible running sessions against provider idle expiry. It cannot start a queued machine. The browser refresh fallback cannot perform all unattended maintenance.

## Prebuild path

Keep the existing upstream template unless the owner configures a matching prebuild on Testing-Lab. For a prebuild owned by SudiptoKumar, use the following host values after enabling it in the repository settings.

```dotenv
EMULY_TEMPLATE_REPO=SudiptoKumar/Testing-Lab
EMULY_TEMPLATE_REPOSITORY_ID=1500542827
EMULY_TEMPLATE_REF=main
EMULY_DEVCONTAINER_PATH=.devcontainer/phone/devcontainer.json
EMULY_PLAYSTORE_DEVCONTAINER_PATH=.devcontainer/phone-playstore/devcontainer.json
```

Configure the standard profile first in the intended region. Configure Play Store separately if used. Both existing onCreate commands run `phone/scripts/prebuild.sh`. Prebuilds can consume Actions time and storage. Review their cost and retry policy, inspect the prebuild run, the returned `prebuild` flag when supplied and the guest `~/.emuly-prebuild` report. A cache miss must still permit cold setup. Leave user credentials and APKs out of snapshots. Speed-up is NOT VERIFIED.

For a future authorized incident review, collect redacted timestamps for create, provider state and ID, `user_syncs`, `poller_retries`, heartbeat, setup attempts, runner health, events and the last usage interval. Compare server and provider clocks before assigning a cause. For rollback, restore the previous application and Worker together, keep the database and check pending stops individually. Never assume a rollback stopped a billable machine.

References include [Codespaces lifecycle endpoints](https://docs.github.com/en/rest/codespaces/codespaces), [prebuild settings](https://docs.github.com/en/codespaces/prebuilding-your-codespaces/configuring-prebuilds) and [Cloudflare Cron Triggers](https://developers.cloudflare.com/workers/configuration/cron-triggers/).
