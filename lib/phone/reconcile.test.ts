import { test } from "node:test";
import assert from "node:assert/strict";
import { createClient } from "../data/async-database.ts";
import { migrateHosted } from "../data/hosted-migrations.ts";
import { hasActivePhones, housekeepingDue } from "./reconcile-gate.ts";

test("early exit: no active phone means no per-minute work", async () => {
  const database = createClient({ url: "file::memory:" });
  await migrateHosted(database);
  try {
    assert.equal(await hasActivePhones(database), false);
    await database.executeMultiple(`
      INSERT INTO users (id, github_id, login, token_cipher, token_scopes, created_at, last_seen_at)
        VALUES (1, 11, 'synthetic-user', X'00', 'codespace', '2026-01-01', '2026-01-01');
      INSERT INTO phones (id, user_id, codespace_name, repo_full_name, machine, state, android_state, created_at)
        VALUES ('p1', 1, 'space-1', 'fixture/template', 'fixture', 'stopped', 'stopped', '2026-11-01');`);
    assert.equal(await hasActivePhones(database), false, "stopped phone is not active");
    for (const state of ["running", "booting", "stopping"]) {
      await database.execute({ sql: "UPDATE phones SET state = ?", args: [state] });
      assert.equal(await hasActivePhones(database), true, state);
    }
    // Persisted keep-awake columns exist after migration.
    const cols = (await database.execute("PRAGMA table_info(phones)")).rows.map(r => String(r.name));
    assert.ok(cols.includes("last_ping_at") && cols.includes("last_ping_retry_at"));
  } finally { database.close(); }
});

test("housekeeping runs once an hour while idle", () => {
  const hour = Date.parse("2026-12-20T12:00:00Z");
  assert.equal(housekeepingDue(hour), true);
  assert.equal(housekeepingDue(hour + 60_000), false);
  assert.equal(housekeepingDue(hour + 59 * 60_000), false);
  assert.equal(housekeepingDue(hour + 60 * 60_000), true);
});
