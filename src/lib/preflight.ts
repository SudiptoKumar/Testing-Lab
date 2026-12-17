import type { BrowserCapabilities, CheckResult } from '../types.js';

export function evaluatePreflight(capabilities: BrowserCapabilities): CheckResult[] {
  const results: CheckResult[] = [];
  results.push({
    id: 'browser',
    label: 'Browser family',
    status:
      capabilities.browserSupported === true
        ? 'pass'
        : capabilities.browserSupported === false
          ? 'fail'
          : 'warn',
    detail:
      capabilities.browserSupported === true
        ? `${capabilities.browser} is in the documented browser family.`
        : capabilities.browserSupported === false
          ? `${capabilities.browser} is not in the documented Chrome / Edge browser family.`
          : `Could not confidently identify the browser (${capabilities.browser}).`
  });
  results.push({
    id: 'secure-context',
    label: 'Secure context',
    status: capabilities.secureContext ? 'pass' : 'fail',
    detail: capabilities.secureContext
      ? 'HTTPS or localhost is available.'
      : 'Use HTTPS or localhost for Web Crypto and secure browser APIs.'
  });
  results.push({
    id: 'jspi',
    label: 'JavaScript Promise Integration',
    status: capabilities.jspi ? 'pass' : 'fail',
    detail: capabilities.jspi
      ? 'WebAssembly.Suspending and WebAssembly.promising are available.'
      : 'JSPI APIs are not available in this browser context. Use a supported, current Chrome or Edge build.'
  });
  results.push({
    id: 'webgl2',
    label: 'WebGL 2',
    status: capabilities.webgl2 ? 'pass' : 'fail',
    detail: capabilities.webgl2
      ? 'A WebGL 2 context could be created.'
      : 'WebGL 2 is unavailable or disabled. Check browser graphics settings and hardware acceleration.'
  });
  results.push({
    id: 'memory',
    label: 'Estimated device memory',
    status:
      capabilities.deviceMemoryGb === null
        ? 'warn'
        : capabilities.deviceMemoryGb >= 4
          ? 'pass'
          : capabilities.deviceMemoryGb >= 2
            ? 'warn'
            : 'fail',
    detail:
      capabilities.deviceMemoryGb === null
        ? 'The browser does not expose deviceMemory. The upstream runtime reports roughly 3 GB browser memory use; allow additional headroom.'
        : `${capabilities.deviceMemoryGb} GB reported by the browser. This is a coarse estimate, not free-memory measurement.`
  });
  results.push({
    id: 'cpu',
    label: 'Logical CPU count',
    status: capabilities.hardwareConcurrency >= 4 ? 'pass' : 'warn',
    detail:
      capabilities.hardwareConcurrency > 0
        ? `${capabilities.hardwareConcurrency} logical processors reported. Four or more are preferable for the tested configuration.`
        : 'The browser did not expose a logical processor count.'
  });
  results.push({
    id: 'webcrypto',
    label: 'Web Crypto SHA-256',
    status: capabilities.cryptoSubtle ? 'pass' : 'fail',
    detail: capabilities.cryptoSubtle
      ? 'SubtleCrypto is available for local APK hashing.'
      : 'SubtleCrypto is unavailable; use a secure context.'
  });
  results.push({
    id: 'opfs',
    label: 'Origin Private File System',
    status: capabilities.opfs ? 'pass' : 'warn',
    detail: capabilities.opfs
      ? 'OPFS is exposed by this browser.'
      : 'OPFS is not exposed. Runtime persistence may be limited or unavailable.'
  });
  results.push({
    id: 'runtime-isolation',
    label: 'Runtime cross-origin isolation',
    status: 'info',
    detail:
      'Not checked on this website. The separate runtime origin must be tested for COOP, COEP and SharedArrayBuffer after it is deployed.'
  });
  return results;
}

export function detectBrowserCapabilities(scope: Window = window): BrowserCapabilities {
  const ua = scope.navigator.userAgent;
  const isEdge = /Edg\//.test(ua);
  const isChrome = /Chrome\//.test(ua) && !isEdge;
  const isAndroid = /Android/.test(ua);
  const browser = isEdge
    ? 'Microsoft Edge'
    : isChrome
      ? 'Google Chrome'
      : /Firefox\//.test(ua)
        ? 'Firefox'
        : /Safari\//.test(ua) && !/Chrome\//.test(ua)
          ? 'Safari'
          : 'Unknown browser';
  const browserSupported = isChrome || isEdge;
  const canvas = scope.document.createElement('canvas');
  let webgl2 = false;
  try {
    const context = canvas.getContext('webgl2');
    webgl2 = context !== null;
    context?.getExtension('WEBGL_lose_context')?.loseContext();
  } catch {
    webgl2 = false;
  }
  const wasm = WebAssembly as typeof WebAssembly & { Suspending?: unknown; promising?: unknown };
  const jspi = typeof wasm.Suspending === 'function' && typeof wasm.promising === 'function';
  const nav = scope.navigator as Navigator & { deviceMemory?: number; storage?: StorageManager };
  const memory =
    typeof nav.deviceMemory === 'number' && Number.isFinite(nav.deviceMemory) ? nav.deviceMemory : null;
  const opfs = typeof nav.storage?.getDirectory === 'function';
  return {
    browser: isAndroid ? `${browser} on Android` : browser,
    browserSupported,
    secureContext: scope.isSecureContext,
    jspi,
    webgl2,
    deviceMemoryGb: memory,
    hardwareConcurrency: nav.hardwareConcurrency || 0,
    cryptoSubtle: Boolean(scope.crypto?.subtle),
    opfs
  };
}
