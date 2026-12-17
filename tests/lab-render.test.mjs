import test from 'node:test';
import assert from 'node:assert/strict';
import { renderApkDetails } from '../.test-build/controllers/lab-render.js';

class FakeElement {
  textContent = '';
  className = '';
  children = [];
  attributes = new Map();

  setAttribute(name, value) {
    this.attributes.set(name, value);
  }

  replaceChildren(...children) {
    this.children = [...children];
  }

  append(...children) {
    this.children.push(...children);
  }
}

test('renders a hostile APK filename as text, never as HTML', () => {
  const filename = '"><img src=x onerror=alert(1)>.apk';
  const nodes = new Map();
  const documentRef = {
    getElementById(id) {
      if (!nodes.has(id)) nodes.set(id, new FakeElement());
      return nodes.get(id);
    },
    createElement() {
      return new FakeElement();
    }
  };

  renderApkDetails(
    {
      fileName: filename,
      sizeBytes: 42,
      sha256: 'a'.repeat(64),
      abis: ['arm64-v8a'],
      nativeLibraryCount: 1,
      compatibility: 'compatible',
      notes: ['Test note'],
      analyzedAt: '2026-12-17T00:00:00.000Z'
    },
    documentRef
  );

  assert.equal(nodes.get('apk-name').textContent, filename);
  assert.equal(nodes.get('apk-name').innerHTML, undefined);
  assert.equal(nodes.get('apk-notes').children[0].textContent, 'Test note');
});
