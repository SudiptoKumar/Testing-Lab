import { test } from "node:test";
import assert from "node:assert/strict";
import { contentSecurityPolicy } from "./csp.ts";

test("production CSP: nonce strict-dynamic, no unsafe script sources", () => {
  const csp = contentSecurityPolicy("abc123");
  assert.match(csp, /script-src 'self' 'nonce-abc123' 'strict-dynamic'/);
  assert.doesNotMatch(csp, /script-src[^;]*unsafe/);
  assert.match(csp, /connect-src 'self' https:\/\/\*\.app\.github\.dev wss:\/\/\*\.app\.github\.dev/);
  assert.match(csp, /frame-ancestors 'none'/);
  assert.match(contentSecurityPolicy("abc123", true), /'unsafe-eval'/);
});
