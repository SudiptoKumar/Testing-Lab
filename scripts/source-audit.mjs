import { readFile, readdir } from 'node:fs/promises';
import { join } from 'node:path';

const root = process.cwd();
const sourceRoots = ['src', 'public'];
const textExtensions = new Set(['.ts', '.mjs', '.js', '.css', '.html', '.svg', '.json', '.md']);
const files = [];

async function collect(directory) {
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    const path = join(directory, entry.name);
    if (entry.isDirectory()) await collect(path);
    else if (textExtensions.has(path.slice(path.lastIndexOf('.')))) files.push(path);
  }
}

for (const directory of sourceRoots) await collect(join(root, directory));
files.push(join(root, 'index.html'), join(root, 'vercel.json'), join(root, 'vite.config.ts'));

const contents = new Map();
for (const path of files) contents.set(path, await readFile(path, 'utf8'));

const failures = [];
const allText = [...contents.values()].join('\n');
const styles = await readFile(join(root, 'public/styles.css'), 'utf8');
const tokens = await readFile(join(root, 'public/tokens.css'), 'utf8');
const iconSource = await readFile(join(root, 'src/ui/icons.ts'), 'utf8');
const iconNames = [...iconSource.matchAll(/^\s*(?:'([^']+)'|([A-Za-z0-9_-]+)):\s*\[/gm)].map(
  (match) => match[1] || match[2]
);
const usedIcons = [...new Set([...allText.matchAll(/icon\('([^']+)'/g)].map((match) => match[1]))];
const unusedIcons = iconNames.filter((name) => !usedIcons.includes(name));
const spacingValues = [...tokens.matchAll(/--space-\d+:\s*(\d+)px/g)].map((match) => Number(match[1]));
const typeValues = [...tokens.matchAll(/--font-(?:12|14|16|18|20|24|30|36|48|60):\s*(\d+)px/g)].map((match) =>
  Number(match[1])
);
const allowedSpacing = [4, 8, 12, 16, 24, 32, 48, 64, 96, 128];
const allowedType = [12, 14, 16, 18, 20, 24, 30, 36, 48, 60];

if (unusedIcons.length) failures.push(`Unused icon paths: ${unusedIcons.join(', ')}`);
if (iconNames.length !== usedIcons.length)
  failures.push(`Icon registry count ${iconNames.length} does not match used icon count ${usedIcons.length}`);
if (spacingValues.some((value) => !allowedSpacing.includes(value)))
  failures.push('Spacing tokens contain values outside the approved scale.');
if (typeValues.some((value) => !allowedType.includes(value)))
  failures.push('Typography tokens contain values outside the approved scale.');
if ((tokens.match(/--radius-[a-z-]+:/g) || []).length !== 3)
  failures.push('Expected exactly three radius tokens.');
if ((tokens.match(/--shadow-[1-3]:/g) || []).length !== 3)
  failures.push('Expected exactly three shadow tokens.');
if (/\b-?\d+(?:\.\d+)?px\b/.test(styles)) failures.push('Raw px values found outside public/tokens.css.');
if (/#(?:[0-9a-f]{3,8})\b/i.test(allText.replace(tokens, '')))
  failures.push('Raw hex color found outside public/tokens.css.');
if (/\b(unlock|elevate|seamless|cutting-edge|revolutionary|game-changer)\b/i.test(allText))
  failures.push('A prohibited marketing term was found.');
if (/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/u.test(allText))
  failures.push('Emoji or pictographic symbol found in source.');
if (new RegExp('VITE' + '_SITE_URL').test(allText))
  failures.push('Unused site URL variable reference remains.');
if (/@media\s*\(max-width/i.test(styles)) failures.push('Non-mobile-first max-width media query found.');
if (/:hover/.test(styles.replace(/@media\s*\(hover:\s*hover\)[\s\S]*?\n\}/g, '')))
  failures.push('Hover selector found outside hover-capable media query.');
if (
  /\bany\b/.test(
    [...contents.entries()]
      .filter(([path]) => path.endsWith('.ts'))
      .map(([, value]) => value)
      .join('\n')
  )
)
  failures.push('The TypeScript source contains the word any.');

const iconCalls = [...allText.matchAll(/icon\('[^']+',\s*(\d+)\)/g)].map((match) => Number(match[1]));
if (iconCalls.some((size) => ![16, 20, 24].includes(size)))
  failures.push('Icon call uses a size outside 16, 20 or 24.');

if (failures.length) {
  process.stderr.write(`${failures.map((failure) => `FAIL ${failure}`).join('\n')}\n`);
  process.exit(1);
}

process.stdout.write(
  [
    `PASS icons: ${iconNames.length} registered / ${usedIcons.length} used / 0 unused`,
    `PASS spacing scale: ${[...new Set(spacingValues)].sort((a, b) => a - b).join('/')}`,
    `PASS type scale: ${[...new Set(typeValues)].sort((a, b) => a - b).join('/')}`,
    'PASS radius tokens: 3',
    'PASS shadow tokens: 3',
    'PASS raw px outside tokens: 0',
    'PASS raw hex outside tokens: 0',
    'PASS prohibited terms: 0',
    'PASS emoji/pictographs: 0',
    'PASS unused site URL variable references: 0',
    'PASS mobile-first media queries: no max-width queries',
    'PASS hover selectors: hover-capable media only',
    'PASS icon dimensions: 16/20/24 only'
  ].join('\n') + '\n'
);
