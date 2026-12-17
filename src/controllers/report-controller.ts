import type { RuntimeConfig } from '../types.js';
import { createLabReport, downloadJsonReport } from '../lib/report.js';
import { currentApk, currentPreflight } from '../state/lab-state.js';
import { setMessage } from '../ui/messages.js';
import { announce } from '../ui/shell.js';

export function bindReport(runtime: RuntimeConfig | null): void {
  const button = document.getElementById('download-report');
  const error = document.getElementById('apk-error');
  button?.addEventListener('click', () => {
    if (!runtime) {
      setMessage(error, 'Cannot create a report because the runtime URL configuration is invalid.', 'error');
      return;
    }
    downloadJsonReport(createLabReport(currentApk, currentPreflight, runtime));
    announce('JSON report downloaded.');
  });
}
