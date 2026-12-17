import { analyzeApkFile, formatBytes, MAX_APK_BYTES } from '../lib/apk.js';
import { copyText } from '../lib/report.js';
import { currentApk, setCurrentApk } from '../state/lab-state.js';
import { announce } from '../ui/shell.js';
import { setMessage } from '../ui/messages.js';
import { renderApkDetails } from './lab-render.js';

export function bindApkManager(): void {
  const fileInput = document.getElementById('apk-file') as HTMLInputElement | null;
  const apkError = document.getElementById('apk-error');
  const apkDetails = document.getElementById('apk-details');
  const copySha = document.getElementById('copy-sha') as HTMLButtonElement | null;
  const clearApk = document.getElementById('clear-apk') as HTMLButtonElement | null;
  const apkActionsHelp = document.getElementById('apk-actions-help');

  fileInput?.addEventListener('change', async () => {
    const file = fileInput.files?.[0];
    if (!file) return;
    setCurrentApk(null);
    if (copySha) copySha.disabled = true;
    if (clearApk) clearApk.disabled = true;
    if (apkActionsHelp) apkActionsHelp.hidden = false;
    if (apkError) apkError.hidden = true;
    if (apkDetails) apkDetails.hidden = true;

    if (file.size > MAX_APK_BYTES) {
      setMessage(
        apkError,
        `The selected file is ${formatBytes(file.size)}. The browser inspection limit is 250 MB. No upload was performed.`,
        'error'
      );
      return;
    }

    setMessage(apkError, 'Reading the APK locally. Large files may take a moment.', 'info');
    try {
      const analysis = await analyzeApkFile(file);
      setCurrentApk(analysis);
      renderApkDetails(analysis);
      if (apkError) apkError.hidden = true;
      if (apkDetails) apkDetails.hidden = false;
      if (copySha) copySha.disabled = false;
      if (clearApk) clearApk.disabled = false;
      if (apkActionsHelp) apkActionsHelp.hidden = true;
      announce(`APK inspected: ${analysis.fileName}. ${analysis.compatibility} ABI result.`);
    } catch (error) {
      setCurrentApk(null);
      setMessage(apkError, error instanceof Error ? error.message : 'APK inspection failed.', 'error');
    }
  });

  copySha?.addEventListener('click', async () => {
    if (!currentApk) return;
    try {
      await copyText(currentApk.sha256);
      copySha.textContent = 'Copied';
      announce('SHA-256 copied to clipboard.');
    } catch (error) {
      setMessage(apkError, error instanceof Error ? error.message : 'Clipboard copy failed.', 'error');
    }
  });

  clearApk?.addEventListener('click', () => {
    setCurrentApk(null);
    if (fileInput) fileInput.value = '';
    if (apkDetails) apkDetails.hidden = true;
    if (apkError) apkError.hidden = true;
    if (copySha) copySha.disabled = true;
    if (clearApk) clearApk.disabled = true;
    if (apkActionsHelp) apkActionsHelp.hidden = false;
    announce('Selected APK cleared from this page.');
  });
}
