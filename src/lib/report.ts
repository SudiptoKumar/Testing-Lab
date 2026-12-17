import type { ApkAnalysis, CheckResult, LabReport } from '../types.js';
import type { RuntimeConfig } from '../types.js';

export function createLabReport(
  apk: ApkAnalysis | null,
  preflight: CheckResult[],
  runtime: RuntimeConfig
): LabReport {
  return {
    schemaVersion: '1.0',
    product: 'Android Lab',
    generatedAt: new Date().toISOString(),
    apk,
    preflight,
    runtime: {
      configuredUrl: runtime.url,
      integrationMode: 'external-handoff',
      deviceSessionConnected: false,
      apkTransfer: 'manual-selection-required',
      note: 'The runtime opens separately. This website does not receive device telemetry or confirm installation, launch, screenshots, logs or navigation.'
    },
    verification: {
      androidBootedInThisSession: false,
      apkInstalledByThisWebsite: false,
      appNavigationVerified: false
    }
  };
}

export function downloadJsonReport(report: LabReport): void {
  const payload = new Blob([JSON.stringify(report, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(payload);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = `android-lab-report-${new Date().toISOString().replaceAll(':', '-')}.json`;
  anchor.rel = 'noopener';
  document.body.append(anchor);
  anchor.click();
  anchor.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export async function copyText(value: string): Promise<void> {
  if (navigator.clipboard?.writeText && window.isSecureContext) {
    await navigator.clipboard.writeText(value);
    return;
  }
  const field = document.createElement('textarea');
  field.value = value;
  field.setAttribute('readonly', '');
  field.className = 'clipboard-fallback';
  document.body.append(field);
  field.select();
  const copied = document.execCommand('copy');
  field.remove();
  if (!copied) throw new Error('Clipboard access was blocked by this browser.');
}

export function formatTimestamp(value: string): string {
  return new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' }).format(
    new Date(value)
  );
}
