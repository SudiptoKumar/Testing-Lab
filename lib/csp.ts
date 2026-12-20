/** Content-Security-Policy for HTML responses. Scripts: nonce + strict-dynamic,
    no unsafe-inline, no unsafe-eval (dev only, for the Next dev runtime).
    Styles keep unsafe-inline: React inline style attributes cannot carry a nonce.
    The phone stream/upload runs on the user's own codespace origin
    (*.app.github.dev) over https/wss with short-lived tickets. */
export function contentSecurityPolicy(nonce: string, dev = false): string {
  return [
    "default-src 'self'",
    `script-src 'self' 'nonce-${nonce}' 'strict-dynamic'${dev ? " 'unsafe-eval'" : ""}`,
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: blob: https://avatars.githubusercontent.com",
    "media-src 'self' blob:",
    "connect-src 'self' https://*.app.github.dev wss://*.app.github.dev",
    "worker-src 'self' blob:",
    "font-src 'self' data:",
    "frame-ancestors 'none'",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self' https://github.com",
  ].join("; ");
}
