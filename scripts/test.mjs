import { rm } from 'node:fs/promises';
import { spawnSync } from 'node:child_process';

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
}

await rm('.test-build', { recursive: true, force: true });
run(
  'tsc',
  [
    '--project',
    'tsconfig.json',
    '--outDir',
    '.test-build',
    '--rootDir',
    'src',
    '--sourceMap',
    'false',
    '--declaration',
    'false'
  ],
  'Test TypeScript compilation'
);

run(
  process.execPath,
  [
    '--test',
    'tests/apk.test.mjs',
    'tests/preflight.test.mjs',
    'tests/runtime-adapter.test.mjs',
    'tests/report.test.mjs',
    'tests/lab-render.test.mjs',
    'tests/routing-seo.test.mjs',
    'tests/seo-meta.test.mjs'
  ],
  'Node test suite'
);
