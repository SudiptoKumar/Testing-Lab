export type MessageKind = 'error' | 'success' | 'info';

export function setMessage(node: HTMLElement | null, message: string, kind: MessageKind = 'info'): void {
  if (!node) return;
  node.textContent = message;
  node.className = `inline-message message-${kind}`;
  node.setAttribute('role', kind === 'error' ? 'alert' : 'status');
  node.setAttribute('aria-live', kind === 'error' ? 'assertive' : 'polite');
  node.hidden = false;
}
