import { detectBrowserCapabilities, evaluatePreflight } from '../lib/preflight.js';
import { setCurrentPreflight } from '../state/lab-state.js';
import { announce } from '../ui/shell.js';
import { renderPreflight } from './lab-render.js';

export function bindPreflight(): void {
  document.getElementById('run-preflight')?.addEventListener('click', () => {
    const results = evaluatePreflight(detectBrowserCapabilities(window));
    setCurrentPreflight(results);
    renderPreflight(results);
    announce('Browser preflight completed. Review warnings and failures.');
  });
}
