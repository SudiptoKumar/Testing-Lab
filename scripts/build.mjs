import { spawnSync } from 'node:child_process';
import { generateSeoFiles } from './generate-seo.mjs';

function run(command, args, label) {
  const result = spawnSync(command, args, { encoding: 'utf8' });
  if (result.error) {
    process.stderr.write(`${label} could not start: ${result.error.message}\n`);
    process.exit(1);
  }
  if (result.stdout) process.stdout.write(result.stdout);
  if (result.stderr) process.stderr.write(result.stderr);
  if (result.status !== 0) {
    process.stderr.write(`${label} failed with exit code ${result.status ?? 'unknown'}.\n`);
    process.exit(result.status ?? 1);
  }
  process.stdout.write(`${label}: PASS\n`);
}

run('tsc', ['--noEmit', '--project', 'tsconfig.json'], 'TypeScript strict check');
run('stylelint', ['public/tokens.css', 'public/styles.css'], 'CSS validity and stylelint');
run(process.execPath, ['scripts/source-audit.mjs'], 'Source policy audit');
run('vite', ['build'], 'Vite production build');

const { loadEnv } = await import('vite');
const loaded = loadEnv('production', process.cwd(), '');
const siteUrl = process.env.SITE_URL?.trim() || loaded.SITE_URL?.trim();
const seo = await generateSeoFiles('dist', siteUrl);
process.stdout.write(`SEO output: ${seo.siteUrl}; sitemap routes ${seo.sitemapPaths.join(', ')}\n`);
