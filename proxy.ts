import { NextResponse, type NextRequest } from "next/server";
import { cookieName, SIGNED_IN_HINT, hintCookieOptions } from "./lib/auth/auth-cookies";
import { SESSION_MAX_AGE } from "./lib/auth/session-store.ts";
import { sessionCookieShape } from "./lib/auth/session-store.ts";
import { agentCookieShape } from "./lib/auth/browser-agent.ts";
import { env } from "./lib/env";
import { SELF_HOST } from "./lib/selfhost";
import { v1Refusal } from "./lib/v1-routes.ts";
import { addAgentHelp } from "./lib/agent-help.ts";
import { contentSecurityPolicy } from "./lib/csp.ts";

/** Redirect before streaming when there is no session cookie. The proxy reads no database:
    each page (requireUser in the (app) layout) and each route checks the session itself. */
export async function proxy(request: NextRequest) {
  const path = request.nextUrl.pathname;
  if (path === "/v1" || path.startsWith("/v1/")) return v1Guard(request);
  // Per-request CSP nonce. Next reads the policy from the request headers and
  // nonces its own inline scripts; the root layout reads x-nonce for the theme
  // script. Roll out report-only first in production (BUILD-NOTE.md).
  const nonce = Buffer.from(crypto.randomUUID()).toString("base64");
  const csp = contentSecurityPolicy(nonce, process.env.NODE_ENV === "development");
  const requestHeaders = new Headers(request.headers);
  requestHeaders.set("x-nonce", nonce);
  requestHeaders.set("Content-Security-Policy", csp);
  const next = () => {
    const response = NextResponse.next({ request: { headers: requestHeaders } });
    response.headers.set("Content-Security-Policy", csp);
    return response;
  };
  // Self-host has no session cookie. The one identity is resolved per request, so only
  // the private, no-store caching still applies.
  if (SELF_HOST) {
    const response = next();
    response.headers.set("Cache-Control", "private, no-store");
    return response;
  }
  if (path !== "/app" && !path.startsWith("/app/")) return next();
  const value = request.cookies.get(cookieName("session"))?.value;
  // A browser signed in at /device/start has an agent cookie instead. requireUser checks it.
  if (!sessionCookieShape(value) && !agentCookieShape(request.cookies.get(cookieName("agent"))?.value)) {
    const login = new URL("/login", env.baseUrl);
    login.searchParams.set("next", `${request.nextUrl.pathname}${request.nextUrl.search}`);
    const response = NextResponse.redirect(login);
    response.headers.set("Cache-Control", "no-store");
    if (request.cookies.has(SIGNED_IN_HINT)) response.cookies.set(SIGNED_IN_HINT, "", hintCookieOptions(0));
    return response;
  }
  const response = next();
  response.headers.set("Cache-Control", "private, no-store");
  // Sessions made before the hint existed get it on their next console visit.
  if (!request.cookies.has(SIGNED_IN_HINT)) response.cookies.set(SIGNED_IN_HINT, "1", hintCookieOptions(SESSION_MAX_AGE));
  return response;
}

/**
 * /v1: a pure check against V1_ROUTES, with no database read. It answers only what Next would
 * otherwise answer with HTML or an empty body; every other request goes on to its route.
 */
function v1Guard(request: NextRequest) {
  // The raw path, before Next decodes it: a bad %-sequence is what we must catch.
  const raw = new URL(request.url).pathname;
  const refusal = v1Refusal(request.method, raw);
  if (!refusal) return NextResponse.next();
  // The same docs and next step that withAgentHelp adds to a route's own error.
  const body = addAgentHelp(refusal.body, { status: refusal.status, pathname: raw, headers: request.headers, baseUrl: env.baseUrl });
  return NextResponse.json(body, { status: refusal.status, headers: { "Cache-Control": "no-store", ...refusal.headers } });
}

export const config = { matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\.(?:png|jpg|jpeg|svg|ico|webp|txt|xml|webmanifest)$).*)"] };
