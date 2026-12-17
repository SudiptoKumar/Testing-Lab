import type { ApkAnalysis, CheckResult } from '../types.js';
import { formatBytes } from '../lib/apk.js';
import { formatTimestamp } from '../lib/report.js';

type DocumentLookup = Pick<Document, 'getElementById' | 'createElement'>;

export function renderApkDetails(analysis: ApkAnalysis, documentRef: DocumentLookup = document): void {
  const setText = (id: string, value: string): void => {
    const node = documentRef.getElementById(id);
    if (node) node.textContent = value;
  };

  setText('apk-name', analysis.fileName);
  setText('apk-size', formatBytes(analysis.sizeBytes));
  setText('apk-sha', analysis.sha256);
  setText('apk-abis', analysis.abis.length ? analysis.abis.join(', ') : 'No native ABI folders');
  setText('apk-native-count', String(analysis.nativeLibraryCount));
  setText('apk-time', formatTimestamp(analysis.analyzedAt));

  const compatibility = documentRef.getElementById('apk-compatibility');
  if (compatibility) {
    compatibility.textContent =
      analysis.compatibility === 'compatible'
        ? 'ARM64 found'
        : analysis.compatibility === 'unsupported'
          ? 'Unsupported ABI'
          : 'Needs review';
    compatibility.className = `capability-tag ${
      analysis.compatibility === 'compatible'
        ? 'tag-live'
        : analysis.compatibility === 'unsupported'
          ? 'tag-error'
          : 'tag-next'
    }`;
  }

  const notes = documentRef.getElementById('apk-notes');
  if (notes) {
    notes.replaceChildren();
    for (const note of analysis.notes) {
      const item = documentRef.createElement('li');
      item.textContent = note;
      notes.append(item);
    }
  }
}

export function renderPreflight(results: CheckResult[], documentRef: DocumentLookup = document): void {
  const summary = documentRef.getElementById('preflight-summary');
  const container = documentRef.getElementById('preflight-results');
  const failures = results.filter((result) => result.status === 'fail').length;
  const warnings = results.filter((result) => result.status === 'warn').length;

  if (summary) {
    const label =
      failures > 0
        ? `${failures} requirement(s) failed`
        : warnings > 0
          ? `${warnings} warning(s) · checks completed`
          : 'Browser checks completed';
    const tone = failures > 0 ? 'summary-fail' : warnings > 0 ? 'summary-warn' : 'summary-pass';
    summary.replaceChildren();
    const indicator = documentRef.createElement('span');
    indicator.className = `summary-indicator ${tone}`;
    indicator.setAttribute('aria-hidden', 'true');
    const text = documentRef.createElement('span');
    text.textContent = label;
    summary.append(indicator, text);
  }

  if (!container) return;
  container.replaceChildren();
  for (const result of results) {
    const row = documentRef.createElement('div');
    row.className = `check-row check-${result.status}`;
    const marker = documentRef.createElement('span');
    marker.className = 'check-marker';
    marker.textContent = result.status === 'pass' ? 'OK' : result.status === 'info' ? 'i' : '!';
    marker.setAttribute('aria-hidden', 'true');
    const copy = documentRef.createElement('div');
    copy.className = 'check-copy';
    const title = documentRef.createElement('strong');
    title.textContent = result.label;
    const detail = documentRef.createElement('small');
    detail.textContent = result.detail;
    copy.append(title, detail);
    row.append(marker, copy);
    container.append(row);
  }
}
