import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile, stat } from 'node:fs/promises';

test('every application route has a 70-155 character description', async () => {
  const app = await readFile('src/app.ts', 'utf8');
  const descriptions = [...app.matchAll(/description:\s*'([^']+)'/g)].map((match) => match[1]);
  assert.equal(descriptions.length, 6);
  for (const description of descriptions) {
    assert.ok(description.length >= 70 && description.length <= 155, `${description.length}: ${description}`);
  }
});

function extractMetaDescription(html) {
  const metaTags = html.match(/<meta\b[\s\S]*?>/gi) ?? [];
  const descriptionTag = metaTags.find((tag) => /\bname\s*=\s*(["'])description\1/i.test(tag));
  return descriptionTag?.match(/\bcontent\s*=\s*(["'])(.*?)\1/is)?.[2] ?? '';
}

test('static error pages also have useful description metadata', async () => {
  for (const page of ['public/404.html', 'public/500.html']) {
    const html = await readFile(page, 'utf8');
    const description = extractMetaDescription(html);
    assert.ok(description.length >= 70 && description.length <= 155, `${page}: ${description.length}`);
  }
});

test('SEO and install assets are present with required dimensions', async () => {
  const html = await readFile('index.html', 'utf8');
  const manifest = JSON.parse(await readFile('public/site.webmanifest', 'utf8'));
  const ogImage = await readFile('public/og-image.png');
  assert.match(html, /rel="canonical" href="__SITE_URL__\//);
  assert.match(html, /application\/ld\+json/);
  assert.match(html, /<noscript>/);
  assert.match(html, /og:image:width" content="1200"/);
  assert.match(html, /og:image:height" content="630"/);
  assert.equal(ogImage.readUInt32BE(16), 1200);
  assert.equal(ogImage.readUInt32BE(20), 630);
  assert.deepEqual(
    manifest.icons.map((icon) => icon.sizes),
    ['192x192', '512x512']
  );
  for (const asset of [
    'favicon.ico',
    'favicon.svg',
    'apple-touch-icon.png',
    'icon-192.png',
    'icon-512.png'
  ]) {
    assert.ok((await stat(`public/${asset}`)).size > 0, `${asset} missing`);
  }
});

test('legal draft routes are noindex and the old canonical placeholder is absent', async () => {
  const app = await readFile('src/app.ts', 'utf8');
  const html = await readFile('index.html', 'utf8');
  assert.match(app, /robots: 'noindex,follow'/);
  assert.doesNotMatch(html, /android-testing-lab\.vercel\.app/);
  assert.match(html, /__SITE_URL__/);
});
