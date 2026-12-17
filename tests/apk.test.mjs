import test from 'node:test';
import assert from 'node:assert/strict';
import { webcrypto } from 'node:crypto';
import {
  analyzeApkFile,
  formatBytes,
  MAX_APK_BYTES,
  parseApkZip,
  sha256Hex
} from '../.test-build/lib/apk.js';
import { makeZip } from './zip-fixture.mjs';

globalThis.crypto ??= webcrypto;

test('parses native ABI folders from the ZIP central directory', () => {
  const zip = makeZip([
    'AndroidManifest.xml',
    'classes.dex',
    'lib/arm64-v8a/libsample.so',
    'lib/x86_64/libsample.so'
  ]);
  const result = parseApkZip(new Uint8Array(zip));
  assert.deepEqual(result.abis, ['arm64-v8a', 'x86_64']);
  assert.equal(result.nativeLibraries.length, 2);
  assert.ok(result.entries.includes('AndroidManifest.xml'));
});

test('returns no ABI when the APK has no native libraries', () => {
  const zip = makeZip(['AndroidManifest.xml', 'classes.dex']);
  const result = parseApkZip(new Uint8Array(zip));
  assert.deepEqual(result.abis, []);
  assert.equal(result.nativeLibraries.length, 0);
});

test('rejects a non-ZIP file', () => {
  assert.throws(() => parseApkZip(new Uint8Array([1, 2, 3, 4])), /too small|valid ZIP/i);
});

test('rejects ZIP64 sentinel records', () => {
  const zip = makeZip(['AndroidManifest.xml']);
  const view = new DataView(zip.buffer, zip.byteOffset, zip.byteLength);
  view.setUint16(zip.length - 12, 0xffff, true);
  assert.throws(() => parseApkZip(new Uint8Array(zip)), /ZIP64/);
});

test('analyzes an ARM64 APK and calculates SHA-256', async () => {
  const zip = makeZip(['AndroidManifest.xml', 'lib/arm64-v8a/libsample.so']);
  const file = new File([zip], 'sample.apk', { type: 'application/vnd.android.package-archive' });
  const result = await analyzeApkFile(file);
  assert.equal(result.compatibility, 'compatible');
  assert.equal(result.abis[0], 'arm64-v8a');
  assert.match(result.sha256, /^[a-f0-9]{64}$/);
});

test('warns when no native libraries are present', async () => {
  const zip = makeZip(['AndroidManifest.xml', 'classes.dex']);
  const file = new File([zip], 'java-only.apk');
  const result = await analyzeApkFile(file);
  assert.equal(result.compatibility, 'warning');
  assert.match(result.notes.join(' '), /Java-only/);
});

test('marks a non-ARM64 native APK unsupported', async () => {
  const zip = makeZip(['AndroidManifest.xml', 'lib/x86/libsample.so']);
  const file = new File([zip], 'x86-only.apk');
  const result = await analyzeApkFile(file);
  assert.equal(result.compatibility, 'unsupported');
});

test('rejects split package formats with a direct explanation', async () => {
  const file = new File([makeZip(['AndroidManifest.xml'])], 'bundle.apks');
  await assert.rejects(() => analyzeApkFile(file), /single-file \.apk/);
});

test('formats byte counts', () => {
  assert.equal(formatBytes(512), '512 B');
  assert.equal(formatBytes(1024), '1.0 KB');
  assert.equal(formatBytes(1024 * 1024), '1.0 MB');
});

test('rejects an APK above the browser inspection size limit before reading it', async () => {
  const file = {
    name: 'oversized.apk',
    size: MAX_APK_BYTES + 1,
    arrayBuffer() {
      throw new Error('File bytes must not be read after the size gate.');
    }
  };
  await assert.rejects(() => analyzeApkFile(file), /250 MB browser inspection limit/);
});

test('marks an archive without AndroidManifest.xml unsupported', async () => {
  const zip = makeZip(['classes.dex', 'lib/arm64-v8a/libsample.so']);
  const file = new File([zip], 'not-an-apk.apk');
  const result = await analyzeApkFile(file);
  assert.equal(result.compatibility, 'unsupported');
  assert.match(result.notes.join(' '), /AndroidManifest.xml/);
});

test('matches the published SHA-256 known-answer vector for abc', async () => {
  const digest = await sha256Hex(new TextEncoder().encode('abc'));
  assert.equal(digest, 'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad');
});
