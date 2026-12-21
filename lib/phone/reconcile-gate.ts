/** States that need the per-minute pass. A stopped/error/deleted phone needs no
    GitHub call, idle stop or keep-awake ping. */
export const ACTIVE_PHONE_STATES = ["running", "booting", "stopping", "pending"] as const;

type Queryable = { execute: (query: string) => Promise<{ rows: Record<string, unknown>[] }> };

export async function hasActivePhones(database: Queryable): Promise<boolean> {
  const row = (await database.execute(
    `SELECT EXISTS (SELECT 1 FROM phones WHERE state IN ('running', 'booting', 'stopping','pending'))
       OR EXISTS (SELECT 1 FROM phone_creations c JOIN phones p ON p.id=c.phone_id WHERE c.outcome='unconfirmed' AND p.state!='deleted') AS active`)).rows[0];
  return Number(row?.active) === 1;
}

/** Housekeeping (diagnostics prune, deleted-phone purge) still runs when idle,
    but once an hour instead of every minute, so a free per-minute cron tick with
    no phone running costs one indexed EXISTS read plus the scheduler-run record. */
export function housekeepingDue(now: number): boolean {
  return Math.floor(now / 60_000) % 60 === 0;
}

