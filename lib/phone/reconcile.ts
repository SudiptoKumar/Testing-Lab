import { asyncDb } from "../data/async-db.ts";
import { withLease } from "../data/coordination.ts";
import { latestPhoneControl } from "./phone-control.ts";
import { createStatePoller } from "./poller.ts";
import { webhookOutbox } from "../webhooks/webhook-control.ts";
import { createDiagnostics } from "../diagnostics/diagnostics.ts";
import { purgeDeletedPhones } from "../data/purge-deleted-phones.ts";
import { stopIdlePhones } from "./idle-stop.ts";
import { runnerAndroidIdleMs } from "./phone-runner.ts";
import { createSyncGate } from "./sync-gate.ts";
import { recordSchedulerRun } from "./scheduler-health.ts";
import { createKeepAwake } from "./keep-awake.ts";
import { codespaceKeepAlive } from "../github/codespace-tunnel.ts";
import { getAccessToken } from "../github/github-token.ts";
import { hasActivePhones, housekeepingDue } from "./reconcile-gate.ts";

export async function reconcile(clock: () => number = Date.now) {
  const database = asyncDb();
  return withLease(database, "scheduled:reconcile", () => recordSchedulerRun(database, "reconcile", async () => {
    const active = await hasActivePhones(database);
    if (!active && !housekeepingDue(clock())) return; // early exit: nothing running
    const diagnostics = createDiagnostics(database);
    await diagnostics.reconcile();
    await diagnostics.prune();
    await purgeDeletedPhones(database);
    if (!active) return;
    const control = latestPhoneControl();
    await stopIdlePhones({ database, stop: (userId, id) => control.idleStop(userId, id),
      androidIdleMs: phone => runnerAndroidIdleMs(phone.userId, phone.id, phone.codespaceName) });
    // After the idle stop, so a phone stopped this minute gets no ping. Ping times
    // are persisted (phones.last_ping_at), so this stateless pass is safe per minute.
    await createKeepAwake({ database,
      ping: async phone => codespaceKeepAlive({ token: await getAccessToken(phone.userId), codespaceName: phone.codespaceName, timeoutMs: 30_000 }) })();
    // The scheduler always syncs; the gate records the result so page loads skip a second GitHub call.
    const gate = createSyncGate({ database, sync: id => control.sync(id) });
    await createStatePoller({ database, sync: async id => { await gate.run(id, "always"); },
      autoStop: (userId, id) => control.autoStop(userId, id),
      autoKeep: (userId, id) => control.autoKeep(userId, id), deliver: webhookOutbox() })();
  }));
}
