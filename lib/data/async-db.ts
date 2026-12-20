import "server-only";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { createClient } from "./async-database.ts";
import type { Client } from "@libsql/client";
import { env } from "../env.ts";
import { migrateHosted } from "./hosted-migrations.ts";

const globalDb = globalThis as unknown as { __emulyAsyncDb?: Client; __emulySchema?: Promise<void> };

/** Client only; call ensureHostedSchema() before the first hosted query in a request path. */
export function asyncDb(): Client {
  if (!globalDb.__emulyAsyncDb) {
    const remoteUrl = process.env.EMULY_DATABASE_URL;
    const authToken = process.env.EMULY_DATABASE_AUTH_TOKEN;
    if (remoteUrl && (!/^(libsql|https):\/\//.test(remoteUrl) || !authToken)) {
      throw new Error("Hosted database requires a remote URL and database auth token.");
    }
    globalDb.__emulyAsyncDb = createClient({
      url: remoteUrl || pathToFileURL(resolve(env.dbPath)).href,
      authToken: remoteUrl ? authToken : undefined,
    });
  }
  return globalDb.__emulyAsyncDb;
}

/**
 * A fresh hosted database (new Turso DB) has no tables, and Vercel never runs
 * db:migrate, so the first sign-in insert would fail. Migrations are idempotent
 * and serialized by a write transaction, so running them once per process here
 * is safe; after the first success this is a resolved promise. Local file
 * databases keep their existing migration path and are left alone.
 */
export function ensureHostedSchema(): Promise<void> {
  if (!process.env.EMULY_DATABASE_URL) return Promise.resolve();
  globalDb.__emulySchema ??= migrateHosted(asyncDb()).catch(error => {
    // Do not cache a failure: a later request may succeed once the DB is reachable.
    globalDb.__emulySchema = undefined;
    throw error;
  });
  return globalDb.__emulySchema;
}
