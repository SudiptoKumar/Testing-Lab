import type { RuntimeConfig } from '../types.js';
import { resolveRuntimeConfig, runtimeHandoffNotice } from '../lib/runtime-adapter.js';
import { announce } from '../ui/shell.js';
import { setMessage } from '../ui/messages.js';

function setSessionHandoffStatus(node: HTMLElement, message: string): void {
  const dot = document.createElement('span');
  dot.className = 'status-dot status-dot-warn';
  dot.setAttribute('aria-hidden', 'true');
  const text = document.createElement('span');
  text.textContent = message;
  node.replaceChildren(dot, text);
}

export function bindRuntimeHandoff(): RuntimeConfig | null {
  const runtimeLink = document.getElementById('open-runtime') as HTMLAnchorElement | null;
  const sessionStatus = document.getElementById('session-status');
  const apkError = document.getElementById('apk-error');
  let runtime: RuntimeConfig | null;

  try {
    runtime = resolveRuntimeConfig();
    if (runtimeLink) {
      runtimeLink.href = runtime.url;
      runtimeLink.setAttribute('aria-label', `Open ${runtime.name} in a separate tab`);
      const label = document.getElementById('runtime-label');
      if (label) label.textContent = `Open ${runtime.name}`;
    }
  } catch (error) {
    if (runtimeLink) {
      runtimeLink.removeAttribute('href');
      runtimeLink.setAttribute('aria-disabled', 'true');
      runtimeLink.classList.add('button-disabled');
    }
    setMessage(
      apkError,
      error instanceof Error ? error.message : 'Runtime URL configuration is invalid.',
      'error'
    );
    runtime = null;
  }

  runtimeLink?.addEventListener('click', () => {
    if (!runtime || !sessionStatus) return;
    setSessionHandoffStatus(sessionStatus, 'External handoff requested · session not connected');
    announce(runtimeHandoffNotice(runtime));
  });

  return runtime;
}
