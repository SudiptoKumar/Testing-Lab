import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile, mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { generateSeoFiles } from '../scripts/generate-seo.mjs';

test('Vercel rewrites only known SPA routes and leaves unknown paths for a real 404', async () => {
  const config = JSON.parse(await readFile('vercel.json', 'utf8'));
  const sources = config.rewrites.map((item) => item.source);
  assert.deepEqual(sources, [
    '/lab',
    '/lab/',
    '/agent',
    '/agent/',
    '/privacy',
    '/privacy/',
    '/terms',
    '/terms/'
  ]);
  assert.equal(
    sources.some((source) => source.includes('(.*)') || source.includes(':path*')),
    false
  );
  assert.match(await readFile('public/404.html', 'utf8'), /404 · NOT FOUND/);
  assert.match(await readFile('public/500.html', 'utf8'), /::vercel:REQUEST_ID::/);
});

test('generated sitemap contains public routes and excludes legal drafts', async () => {
  const directory = await mkdtemp(join(tmpdir(), 'android-lab-seo-'));
  const original = process.env.SITE_URL;
  process.env.SITE_URL = 'https://lab.example.test';
  try {
    const result = await generateSeoFiles(directory);
    const sitemap = await readFile(join(directory, 'sitemap.xml'), 'utf8');
    const robots = await readFile(join(directory, 'robots.txt'), 'utf8');
    assert.deepEqual(result.sitemapPaths, ['/', '/lab', '/agent']);
    assert.match(sitemap, /https:\/\/lab\.example\.test\/lab/);
    assert.doesNotMatch(sitemap, /privacy|terms/);
    assert.match(robots, /Sitemap: https:\/\/lab\.example\.test\/sitemap\.xml/);
    assert.match(robots, /Disallow: \/privacy/);
  } finally {
    if (original === undefined) delete process.env.SITE_URL;
    else process.env.SITE_URL = original;
    await rm(directory, { recursive: true, force: true });
  }
});

test('production build runs strict TypeScript before CSS checks and Vite', async () => {
  const build = await readFile('scripts/build.mjs', 'utf8');
  const typecheckIndex = build.indexOf("run('tsc'");
  const stylelintIndex = build.indexOf("run('stylelint'");
  const viteIndex = build.indexOf("run('vite'");
  assert.ok(typecheckIndex >= 0 && typecheckIndex < stylelintIndex && stylelintIndex < viteIndex);
  assert.match(build, /could not start/);
  const tests = await readFile('scripts/test.mjs', 'utf8');
  assert.match(tests, /could not start/);
});
