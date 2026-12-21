import { asyncDb } from "../../../lib/data/async-db";
import { schedulerHealth } from "../../../lib/phone/scheduler-health";

/** Public liveness check. Returns 503 when the scheduler (the VM cron on /api/cron) has not run for 5 minutes. */
export async function GET() {
  const headers = { "Cache-Control": "no-store" };
  try {
    const { late, started_at, ok, finished_at } = await schedulerHealth(asyncDb(), "reconcile");
    const healthy = !late && ok && finished_at !== null && Date.now() - finished_at <= 300_000;
    return Response.json({ ok: healthy, scheduler: { late, last_success: ok, completed_at: finished_at && new Date(finished_at).toISOString(), last_run_at: started_at && new Date(started_at).toISOString() } },
      { status: healthy ? 200 : 503, headers });
  } catch {
    return Response.json({ ok: false, database: "unavailable" }, { status: 503, headers });
  }
}
