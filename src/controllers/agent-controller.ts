import { copyText } from '../lib/report.js';
import { announce } from '../ui/shell.js';

export function bindAgent(): void {
  const copyButton = document.getElementById('copy-playwright');
  copyButton?.addEventListener('click', async () => {
    const code = document.querySelector('.code-block code')?.textContent;
    if (!code) return;
    try {
      await copyText(code);
      announce('Playwright example copied.');
      copyButton.setAttribute('aria-label', 'Playwright example copied');
    } catch (error) {
      announce(error instanceof Error ? error.message : 'Copy failed.');
    }
  });
}
