import { renderHome } from './pages/home.js';
import { renderLab } from './pages/lab.js';
import { renderAgent } from './pages/agent.js';
import { renderPrivacy, renderTerms } from './pages/legal.js';
import { renderNotFound } from './pages/not-found.js';
import { renderShell, announce } from './ui/shell.js';
import { bindLab } from './controllers/lab-controller.js';
import { bindAgent } from './controllers/agent-controller.js';
import { resetLabState } from './state/lab-state.js';

interface PageMetadata {
  title: string;
  description: string;
  robots: string;
}

const pages: Record<string, PageMetadata> = {
  '/': {
    title: 'Android Lab — Android app testing workspace',
    description:
      'Inspect Android APK metadata, check browser capabilities, and open a separate browser-based Android runtime for app testing.',
    robots: 'index,follow'
  },
  '/lab': {
    title: 'Testing lab — Android Lab',
    description:
      'Select an APK for local SHA-256 and ABI inspection, run browser preflight checks, and open the separate Android runtime.',
    robots: 'index,follow'
  },
  '/agent': {
    title: 'AI agent setup — Android Lab',
    description:
      'Review the Playwright workflow and planned MCP tools for Android Lab; device control is not connected in this release.',
    robots: 'index,follow'
  },
  '/privacy': {
    title: 'Privacy draft — Android Lab',
    description:
      'Read the Android Lab privacy notice draft, including local APK inspection, browser storage, and separate runtime processing.',
    robots: 'noindex,follow'
  },
  '/terms': {
    title: 'Terms draft — Android Lab',
    description:
      'Review the Android Lab terms draft covering APK permissions, runtime limitations, third-party services, and testing risks.',
    robots: 'noindex,follow'
  }
};

const rootElement = document.getElementById('app');
if (!rootElement) throw new Error('Application root element #app was not found.');
const root: HTMLElement = rootElement;

function routePath(): string {
  const path = window.location.pathname.replace(/\/+$/, '');
  return path || '/';
}

function updateMetadata(path: string): PageMetadata {
  const metadata = pages[path] ?? {
    title: 'Page not found — Android Lab',
    description:
      'The requested address does not exist in Android Lab. Return to the overview or open the testing workspace.',
    robots: 'noindex,follow'
  };
  document.title = metadata.title;
  const siteUrl =
    document.querySelector<HTMLMetaElement>('meta[name="site-url"]')?.content || window.location.origin;
  const canonical = document.querySelector<HTMLLinkElement>('link[rel="canonical"]');
  if (canonical) canonical.href = `${siteUrl}${path === '/' ? '/' : path}`;
  const description = document.querySelector<HTMLMetaElement>('meta[name="description"]');
  if (description) description.content = metadata.description;
  const robots = document.querySelector<HTMLMetaElement>('meta[name="robots"]');
  if (robots) robots.content = metadata.robots;
  const ogUrl = document.querySelector<HTMLMetaElement>('meta[property="og:url"]');
  if (ogUrl) ogUrl.content = `${siteUrl}${path === '/' ? '/' : path}`;
  const ogTitle = document.querySelector<HTMLMetaElement>('meta[property="og:title"]');
  if (ogTitle) ogTitle.content = metadata.title;
  const ogDescription = document.querySelector<HTMLMetaElement>('meta[property="og:description"]');
  if (ogDescription) ogDescription.content = metadata.description;
  return metadata;
}

function render(path: string, moveFocus = false): void {
  const content =
    path === '/'
      ? renderHome()
      : path === '/lab'
        ? renderLab()
        : path === '/agent'
          ? renderAgent()
          : path === '/privacy'
            ? renderPrivacy()
            : path === '/terms'
              ? renderTerms()
              : renderNotFound();
  root.innerHTML = renderShell(content, path);
  const metadata = updateMetadata(path);
  if (path === '/lab') bindLab();
  if (path === '/agent') bindAgent();
  if (moveFocus) {
    document.getElementById('main')?.focus();
    announce(`${metadata.title} loaded.`);
  }
}

function navigate(path: string): void {
  if (path === window.location.pathname) return;
  window.history.pushState({}, '', path);
  resetLabState();
  render(routePath(), true);
  window.scrollTo({ top: 0, behavior: 'auto' });
}

export function startAndroidLab(): void {
  document.addEventListener('click', (event) => {
    const target = event.target;
    if (!(target instanceof Element)) return;
    const link = target.closest<HTMLAnchorElement>('a[data-nav]');
    if (
      !link ||
      event.defaultPrevented ||
      event.button !== 0 ||
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey
    )
      return;
    const destination = new URL(link.href, window.location.href);
    if (destination.origin !== window.location.origin) return;
    event.preventDefault();
    navigate(destination.pathname);
  });

  window.addEventListener('popstate', () => {
    resetLabState();
    render(routePath(), true);
  });

  render(routePath());
}
