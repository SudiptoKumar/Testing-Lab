import { readFile } from 'node:fs/promises';
import { defineConfig, loadEnv, type Plugin } from 'vite';

const ROUTES = new Set(['/lab', '/agent', '/privacy', '/terms']);

function resolveSiteUrl(command: string, mode: string): string {
  const env = loadEnv(mode, process.cwd(), '');
  const configured = process.env.SITE_URL?.trim() || env.SITE_URL?.trim();
  const value = configured || (command === 'serve' ? 'http://localhost:5173' : '');
  if (!value) {
    throw new Error('SITE_URL is required for production builds. Set it to the canonical HTTPS site origin.');
  }
  const parsed = new URL(value);
  if (command === 'build' && parsed.protocol !== 'https:') {
    throw new Error('SITE_URL must use HTTPS for production builds.');
  }
  if (parsed.username || parsed.password || parsed.pathname !== '/' || parsed.search || parsed.hash) {
    throw new Error('SITE_URL must be an origin only, without credentials, path, query or fragment.');
  }
  return parsed.origin;
}

async function serveKnownRoute(
  server: import('vite').ViteDevServer,
  requestUrl: string | undefined,
  response: import('node:http').ServerResponse
): Promise<void> {
  const html = await server.transformIndexHtml(requestUrl || '/', await readFile('index.html', 'utf8'));
  response.statusCode = 200;
  response.setHeader('Content-Type', 'text/html; charset=utf-8');
  response.end(html);
}

function normalizedPathname(requestUrl: string | undefined): string {
  const pathname = new URL(requestUrl || '/', 'http://localhost').pathname;
  return pathname.length > 1 ? pathname.replace(/\/$/, '') : '/';
}

function knownRouteMiddleware(): Plugin {
  return {
    name: 'android-lab-known-route-fallback',
    configureServer(server) {
      server.middlewares.use((request, response, next) => {
        const pathname = normalizedPathname(request.url);
        if (pathname === '/' || ROUTES.has(pathname)) {
          void serveKnownRoute(server, request.url, response).catch(next);
          return;
        }
        if (!pathname.startsWith('/src/') && !pathname.startsWith('/@') && !pathname.includes('.')) {
          void readFile('public/404.html', 'utf8')
            .then((html) => {
              response.statusCode = 404;
              response.setHeader('Content-Type', 'text/html; charset=utf-8');
              response.end(html);
            })
            .catch(next);
          return;
        }
        next();
      });
    },
    configurePreviewServer(server) {
      server.middlewares.use((request, response, next) => {
        const pathname = normalizedPathname(request.url);
        if (pathname === '/' || ROUTES.has(pathname)) {
          void readFile('dist/index.html', 'utf8')
            .then((html) => {
              response.statusCode = 200;
              response.setHeader('Content-Type', 'text/html; charset=utf-8');
              response.end(html);
            })
            .catch(next);
          return;
        }
        if (!pathname.startsWith('/assets/') && !pathname.includes('.')) {
          void readFile('dist/404.html', 'utf8')
            .then((html) => {
              response.statusCode = 404;
              response.setHeader('Content-Type', 'text/html; charset=utf-8');
              response.end(html);
            })
            .catch(next);
          return;
        }
        next();
      });
    }
  };
}

function siteUrlPlugin(siteUrl: string): Plugin {
  return {
    name: 'android-lab-site-url',
    transformIndexHtml(html) {
      return html.replaceAll('__SITE_URL__', siteUrl);
    }
  };
}

export default defineConfig(({ command, mode }) => {
  const siteUrl = resolveSiteUrl(command, mode);
  return {
    appType: 'mpa',
    base: '/',
    publicDir: 'public',
    plugins: [siteUrlPlugin(siteUrl), knownRouteMiddleware()],
    build: {
      outDir: 'dist',
      emptyOutDir: true,
      assetsInlineLimit: 0,
      cssCodeSplit: false,
      rollupOptions: {
        output: {
          entryFileNames: 'assets/[name]-[hash].js',
          chunkFileNames: 'assets/[name]-[hash].js',
          assetFileNames: 'assets/[name]-[hash][extname]'
        }
      }
    },
    server: {
      headers: {
        'X-Content-Type-Options': 'nosniff',
        'Content-Security-Policy':
          "default-src 'self'; base-uri 'self'; object-src 'none'; script-src 'self'; style-src 'self'; img-src 'self' data: blob:; font-src 'self'; connect-src 'self'; form-action 'self'; frame-ancestors 'none'"
      }
    }
  };
});
