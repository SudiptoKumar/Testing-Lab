import { icon } from './icons.js';

const navigation = [
  { href: '/', label: 'Overview' },
  { href: '/lab', label: 'Testing lab' },
  { href: '/agent', label: 'AI agent' }
];

export function renderShell(content: string, activePath: string): string {
  const links = navigation
    .map((item) => {
      const active =
        item.href === activePath ? ' aria-current="page" class="nav-link is-active"' : ' class="nav-link"';
      return `<a href="${item.href}" data-nav${active}>${item.label}</a>`;
    })
    .join('');

  return `
    <header class="site-header">
      <div class="container header-inner">
        <a class="brand" href="/" data-nav aria-label="Android Testing Lab home">
          <img class="brand-logo" src="/logo.svg" alt="" width="32" height="32" />
          <span class="brand-name">Android Testing Lab</span>
        </a>
        <nav class="primary-nav" aria-label="Main navigation">${links}</nav>
        <a class="header-action" href="/lab" data-nav>Open lab ${icon('arrow-right', 16)}</a>
      </div>
    </header>
    <main id="main" tabindex="-1">${content}</main>
    <footer class="site-footer">
      <div class="container footer-inner">
        <div class="footer-brand">
          <a class="brand brand-small" href="/" data-nav>
            <img class="brand-logo" src="/logo.svg" alt="" width="32" height="32" />
            <span class="brand-name">Android Testing Lab</span>
          </a>
          <p>Built on open source. Credit kept.</p>
        </div>
        <div class="footer-links">
          <a href="/agent" data-nav>Agent setup</a>
          <a href="/privacy" data-nav>Privacy draft</a>
          <a href="/terms" data-nav>Terms draft</a>
          <a href="https://github.com/Aditya1404Sal/wasmdroid" target="_blank" rel="noopener noreferrer">WasmDroid source ${icon('external-link', 16)}</a>
        </div>
        <p class="footer-note">Independent project. Not affiliated with Google or LineageOS.</p>
      </div>
    </footer>
    <div id="announcer" class="sr-only" aria-live="polite" aria-atomic="true"></div>
  `;
}

export function announce(message: string): void {
  const node = document.getElementById('announcer');
  if (node) node.textContent = message;
}
