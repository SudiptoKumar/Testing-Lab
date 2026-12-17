import test from 'node:test';
import assert from 'node:assert/strict';
import { createLabReport } from '../.test-build/lib/report.js';
import { resolveRuntimeConfig } from '../.test-build/lib/runtime-adapter.js';

test('report preserves unverified device and navigation claims', () => {
  const report = createLabReport(null, [], resolveRuntimeConfig({}));
  assert.equal(report.runtime.integrationMode, 'external-handoff');
  assert.equal(report.runtime.deviceSessionConnected, false);
  assert.equal(report.runtime.apkTransfer, 'manual-selection-required');
  assert.equal(report.verification.androidBootedInThisSession, false);
  assert.equal(report.verification.apkInstalledByThisWebsite, false);
  assert.equal(report.verification.appNavigationVerified, false);
});
