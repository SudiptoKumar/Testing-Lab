import test from 'node:test';
import assert from 'node:assert/strict';
import {
  isRuntimeOriginAllowed,
  parseAllowedRuntimeUrl,
  resolveRuntimeConfig,
  runtimeHandoffNotice
} from '../.test-build/lib/runtime-adapter.js';

test('uses the upstream demo as the unconfigured runtime destination', () => {
  const config = resolveRuntimeConfig({});
  assert.equal(config.url, 'https://wasmdroid.dev/');
  assert.equal(config.isUpstream, true);
});

test('accepts an HTTPS fork origin and normalizes its trailing slash', () => {
  const config = resolveRuntimeConfig({ VITE_RUNTIME_URL: 'https://runtime.example.test' });
  assert.equal(config.url, 'https://runtime.example.test/');
  assert.equal(config.origin, 'https://runtime.example.test');
});

test('allows HTTP only for exact localhost and loopback hosts', () => {
  assert.equal(parseAllowedRuntimeUrl('http://localhost:4173/').origin, 'http://localhost:4173');
  assert.equal(parseAllowedRuntimeUrl('http://127.0.0.1:4173/').origin, 'http://127.0.0.1:4173');
  assert.equal(parseAllowedRuntimeUrl('http://[::1]:4173/').origin, 'http://[::1]:4173');
});

test('rejects non-HTTPS remote URLs and every non-HTTP(S) scheme', () => {
  for (const value of [
    'http://runtime.example.test/',
    'ftp://localhost/',
    'ftp://runtime.example.test/',
    'javascript:alert(1)',
    'data:text/html,hello',
    'file://localhost/etc/passwd'
  ]) {
    assert.throws(() => parseAllowedRuntimeUrl(value), /URL|scheme|HTTPS|allowed/i, value);
  }
});

test('rejects credentials, query strings and fragments', () => {
  assert.throws(() => parseAllowedRuntimeUrl('https://user:pass@runtime.example.test/'), /credentials/);
  assert.throws(() => parseAllowedRuntimeUrl('https://runtime.example.test/?token=x'), /query string/);
  assert.throws(() => parseAllowedRuntimeUrl('https://runtime.example.test/#fragment'), /query string/);
});

test('checks the exact configured origin and rejects hostile schemes', () => {
  const config = resolveRuntimeConfig({});
  assert.equal(isRuntimeOriginAllowed('https://wasmdroid.dev/home', config), true);
  assert.equal(isRuntimeOriginAllowed('https://example.com/', config), false);
  assert.equal(isRuntimeOriginAllowed('ftp://wasmdroid.dev/home', config), false);
  assert.match(runtimeHandoffNotice(config), /select the same APK again/);
});
