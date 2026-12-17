import test from 'node:test';
import assert from 'node:assert/strict';
import { evaluatePreflight } from '../.test-build/lib/preflight.js';

const good = {
  browser: 'Google Chrome',
  browserSupported: true,
  secureContext: true,
  jspi: true,
  webgl2: true,
  deviceMemoryGb: 8,
  hardwareConcurrency: 8,
  cryptoSubtle: true,
  opfs: true
};

test('reports supported browser capabilities without claiming runtime boot', () => {
  const results = evaluatePreflight(good);
  assert.equal(results.find((item) => item.id === 'jspi')?.status, 'pass');
  assert.equal(results.find((item) => item.id === 'webgl2')?.status, 'pass');
  assert.equal(results.find((item) => item.id === 'runtime-isolation')?.status, 'info');
});

test('fails secure-context, JSPI and WebGL2 checks when missing', () => {
  const results = evaluatePreflight({ ...good, secureContext: false, jspi: false, webgl2: false });
  assert.equal(results.find((item) => item.id === 'secure-context')?.status, 'fail');
  assert.equal(results.find((item) => item.id === 'jspi')?.status, 'fail');
  assert.equal(results.find((item) => item.id === 'webgl2')?.status, 'fail');
});

test('treats unknown memory as a warning and low memory as a failure', () => {
  const unknown = evaluatePreflight({ ...good, deviceMemoryGb: null });
  const low = evaluatePreflight({ ...good, deviceMemoryGb: 1 });
  assert.equal(unknown.find((item) => item.id === 'memory')?.status, 'warn');
  assert.equal(low.find((item) => item.id === 'memory')?.status, 'fail');
});

test('does not treat absent OPFS as a fatal browser failure', () => {
  const results = evaluatePreflight({ ...good, opfs: false });
  assert.equal(results.find((item) => item.id === 'opfs')?.status, 'warn');
});
