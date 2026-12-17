import type { RuntimeConfig } from '../types.js';

interface RuntimeEnvironment {
  VITE_RUNTIME_URL?: string;
  VITE_RUNTIME_NAME?: string;
}

const DEFAULT_RUNTIME_URL = 'https://wasmdroid.dev/';

function readEnvironment(): RuntimeEnvironment {
  try {
    return (import.meta.env ?? {}) as RuntimeEnvironment;
  } catch {
    return {};
  }
}

function isLoopbackHostname(hostname: string): boolean {
  return hostname === 'localhost' || hostname === '127.0.0.1' || hostname === '[::1]';
}

function isAllowedProtocol(parsed: URL): boolean {
  return parsed.protocol === 'https:' || (parsed.protocol === 'http:' && isLoopbackHostname(parsed.hostname));
}

export function parseAllowedRuntimeUrl(value: string): URL {
  let parsed: URL;
  try {
    parsed = new URL(value);
  } catch {
    throw new Error(
      'Runtime URL must be an absolute HTTPS URL. HTTP is allowed only for localhost development.'
    );
  }

  if (!isAllowedProtocol(parsed)) {
    throw new Error('Runtime URL scheme is not allowed. Use HTTPS, or HTTP on localhost only.');
  }
  if (parsed.username || parsed.password) {
    throw new Error('Runtime URL must not contain embedded credentials.');
  }
  if (parsed.search || parsed.hash) {
    throw new Error('Runtime URL must not contain a query string or fragment.');
  }
  return parsed;
}

export function resolveRuntimeConfig(environment: RuntimeEnvironment = readEnvironment()): RuntimeConfig {
  const rawUrl = environment.VITE_RUNTIME_URL?.trim() || DEFAULT_RUNTIME_URL;
  const parsed = parseAllowedRuntimeUrl(rawUrl);
  const normalized = new URL(parsed.href);
  if (!normalized.pathname.endsWith('/')) normalized.pathname += '/';
  const name =
    environment.VITE_RUNTIME_NAME?.trim() ||
    (normalized.origin === 'https://wasmdroid.dev'
      ? 'WasmDroid upstream demo'
      : 'Configured WasmDroid runtime');

  return {
    url: normalized.href,
    name,
    origin: normalized.origin,
    isUpstream: normalized.origin === 'https://wasmdroid.dev'
  };
}

export function runtimeHandoffNotice(config: RuntimeConfig): string {
  return `Open ${config.name} in a separate tab. The upstream page does not expose a documented file-transfer or control API, so select the same APK again in the runtime tab. This website cannot observe Android boot, installation or app navigation.`;
}

export function isRuntimeOriginAllowed(candidate: string, config: RuntimeConfig): boolean {
  try {
    const parsed = parseAllowedRuntimeUrl(candidate);
    return parsed.origin === config.origin;
  } catch {
    return false;
  }
}
