import { icon } from '../ui/icons.js';

export function renderNotFound(): string {
  return `
    <section class="not-found-section"><div class="container not-found-card"><span class="not-found-code">404</span><h1>Page not found</h1><p>The address does not match a page in this release.</p><a class="button button-primary" href="/" data-nav>Return to overview ${icon('arrow-right', 16)}</a></div></section>
  `;
}
