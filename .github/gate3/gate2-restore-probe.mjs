// Import into Muse's existing Playwright CI harness; no runtime or hosting changes.
import { validateChunkedAsset } from './chunk-core.mjs';

const channel = 'android-lab/runtime-progress';
const workerVersion = 'android-lab-runtime-sw-v12-static-public';
const home = '/lineage/v10/17/1080/light/home.kwsnap.gz';
const data = '/lineage/v10/17/1080/light/data.kwsparse.gz';
const image = '/files/distros/android-25b3694716302df8.erofs';
// Pinned page remap: see docs/muse-spike-evidence-2026-12-17.md, section 4.
const frontBytes = 128_974_848;
const pause = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

export function requiredPreloadChunks(manifest) {
  const expected = [
    [home, 289_305_143, 12],
    [data, 6_567_882, 1],
    [image, 983_195_648, 40]
  ];
  if (
    manifest?.schemaVersion !== 1 ||
    manifest.releaseTag !== 'v0.0.1' ||
    manifest.chunkSizeBytes !== 24 * 1024 * 1024 ||
    manifest.totalChunks !== 53
  ) {
    throw new Error('Restore probe requires the verified pinned 53-chunk manifest.');
  }
  for (const [path, sizeBytes, count] of expected) {
    const asset = manifest.assets?.[path];
    if (
      !asset ||
      !validateChunkedAsset(asset) ||
      asset.sizeBytes !== sizeBytes ||
      asset.chunks.length !== count
    ) {
      throw new Error(`Unexpected pinned preload asset: ${path}`);
    }
  }
  return {
    home: manifest.assets[home].chunks.map((chunk) => chunk.path),
    data: manifest.assets[data].chunks.map((chunk) => chunk.path),
    front: manifest.assets[image].chunks
      .filter((chunk) => chunk.offset < frontBytes)
      .map((chunk) => chunk.path)
  };
}

export function summarizePreload(required, verifiedPaths) {
  const verified = new Set(verifiedPaths);
  return Object.fromEntries(
    Object.entries(required).map(([name, paths]) => {
      const missing = paths.filter((path) => !verified.has(path));
      return [name, { expected: paths.length, verified: paths.length - missing.length, missing }];
    })
  );
}

// Pinned upstream deviceMismatch runs before snapshot downloads. Never rewrite the manifest.
export function assessOfflineSnapshot(manifest) {
  if (!Array.isArray(manifest?.devices))
    return { compatible: null, reason: 'Device list absent; snapshot header must be verified.' };
  const hasNetwork = manifest.devices.includes('network');
  return {
    compatible: hasNetwork,
    reason: hasNetwork
      ? 'Pinned snapshot needs the retained offline NIC. Verify the actual header too.'
      : 'This build requires the snapshot network device.'
  };
}

export function visitWithoutRestore(sample) {
  return (
    Number.isFinite(sample.upstream?.marks?.ready) &&
    Array.isArray(sample.upstream?.visit?.items) &&
    sample.upstream.visit.items.length === 1 &&
    sample.upstream.visit.items[0] === 'kernel'
  );
}

export function restoreReady(sample) {
  let url;
  try {
    url = new URL(sample.url);
  } catch {
    return false;
  }
  return (
    (url.pathname === '/vendor/v0.0.1-static-1/index.html' || url.pathname === '/vendor/v0.0.1-static-1/') &&
    url.searchParams.get('android') === '17' &&
    url.searchParams.get('cpus') === '4' &&
    url.searchParams.get('wisp') === '0' &&
    !url.searchParams.has('start') &&
    sample.controllerPath === '/runtime-sw.js' &&
    sample.diagnostics?.version === workerVersion &&
    sample.diagnostics.assetRequestCount > 0 &&
    sample.diagnostics.chunkedAssetRequestCount > 0 &&
    sample.diagnostics.assetErrorCount === 0 &&
    sample.assetErrors.length === 0 &&
    sample.keptInBrowser &&
    sample.startEnabled &&
    !sample.freshFallback &&
    !visitWithoutRestore(sample) &&
    Number.isFinite(sample.upstream?.marks?.ready) &&
    sample.upstream?.visit?.persistent === true &&
    sample.upstream?.visit?.front === true &&
    ['home', 'data', 'front'].every(
      (name) => sample.preload[name]?.expected > 0 && sample.preload[name].missing.length === 0
    )
  );
}

// Exactly one Start is allowed, and only after the pinned preload completes.
// Use a fresh browser context and install this before page.goto(root).
export async function attachRestoreProbe(page, manifest, { log = console.log } = {}) {
  const required = requiredPreloadChunks(manifest);
  const startedAt = Date.now();
  const startButton = page.locator('.android-circle[data-kind="ready"] button#start');
  await page.addInitScript(
    ({ channel }) => {
      const evidence = { chunks: [], requests: [], errors: [] };
      Object.defineProperty(window, '__gate2RestoreProbe', { value: evidence });
      navigator.serviceWorker?.addEventListener('message', ({ data }) => {
        if (data?.channel !== channel) return;
        if (data.type === 'chunk-progress' && typeof data.path === 'string') evidence.chunks.push(data.path);
        if (data.type === 'asset-request') evidence.requests.push({ path: data.path, method: data.method });
        if (data.type === 'asset-error') evidence.errors.push({ path: data.path, message: data.message });
      });
    },
    { channel }
  );

  let busy = false;
  let clicked = false;
  let timer;
  async function sample(label, emit = true) {
    const state = await page.evaluate(async () => {
      const evidence = window.__gate2RestoreProbe ?? { chunks: [], requests: [], errors: [] };
      const controller = navigator.serviceWorker?.controller;
      const diagnostics = controller
        ? await new Promise((resolve) => {
            const message = new MessageChannel();
            const finish = (value) => {
              clearTimeout(timeout);
              message.port1.close();
              resolve(value);
            };
            const timeout = setTimeout(() => finish(null), 3_000);
            message.port1.onmessage = (event) => finish(event.data);
            try {
              controller.postMessage({ type: 'android-lab-sw-diagnostics' }, [message.port2]);
            } catch {
              finish(null);
            }
          })
        : null;
      const pageText = document.body?.innerText ?? '';
      // The exact pinned android.ts exposes these diagnostics at globalThis.android.
      const android = window.android;
      const upstream = {
        marks: android?.marks ?? null,
        state: android?.state ?? null,
        offlinePlanError: android?.facts?.offlinePlanError ?? null,
        visit: android?.facts?.visit ?? null,
        served: android?.facts?.served ?? null,
        relay: android?.facts?.relay ?? null,
        restore: android?.facts?.restore ?? null
      };
      return {
        url: location.href,
        controllerPath: controller ? new URL(controller.scriptURL).pathname : null,
        diagnostics,
        upstream,
        verifiedPaths: [...new Set(evidence.chunks)],
        assetRequests: evidence.requests,
        assetErrors: evidence.errors,
        keptInBrowser: /kept in your browser/i.test(pageText),
        freshFallback: /saved phone did not restore|android starts fresh/i.test(pageText),
        pageText: pageText.slice(0, 4000)
      };
    });
    const startEnabled =
      (await startButton.count()) === 1 && (await startButton.isVisible()) && (await startButton.isEnabled());
    const result = {
      label,
      elapsedMs: Date.now() - startedAt,
      ...state,
      startEnabled,
      preload: summarizePreload(required, state.verifiedPaths)
    };
    if (emit) log(JSON.stringify(result));
    return result;
  }

  // Keep observing after Start as well. No synthetic payload fetches or route overrides.
  timer = setInterval(async () => {
    if (busy) return;
    busy = true;
    try {
      await sample('minute');
    } catch (error) {
      log(JSON.stringify({ label: 'minute-error', message: String(error) }));
    } finally {
      busy = false;
    }
  }, 60_000);
  timer.unref?.();

  return {
    sample,
    async startAfterPreload({ timeoutMs = 10 * 60_000 } = {}) {
      if (clicked) throw new Error('Start already clicked by restore probe.');
      const deadline = Date.now() + timeoutMs;
      await sample('visit');
      while (Date.now() < deadline) {
        const observed = await sample('preload-poll', false);
        if (visitWithoutRestore(observed)) {
          log(JSON.stringify({ ...observed, label: 'restore-plan-refused' }));
          throw new Error(
            'Pinned upstream completed a kernel-only visit: saved-phone plan absent. Start was not clicked.'
          );
        }
        if (observed.freshFallback) {
          log(JSON.stringify(observed));
          throw new Error('Fresh-boot fallback appeared before Start. Do not continue.');
        }
        if (restoreReady(observed)) {
          log(JSON.stringify({ ...observed, label: 'pre-start-ready' }));
          clicked = true;
          const startClickedAt = Date.now();
          await startButton.click();
          const clickCompletedAt = Date.now();
          log(JSON.stringify({ label: 'start-clicked', startClickedAt, clickCompletedAt }));
          await sample('post-start');
          return { startClickedAt, clickCompletedAt };
        }
        await pause(1_000);
      }
      await sample('preload-timeout');
      throw new Error('Saved-phone preload not proven; Start was not clicked. Inspect SW and server logs.');
    },
    stop() {
      clearInterval(timer);
    }
  };
}
