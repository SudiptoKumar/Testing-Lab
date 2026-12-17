import { bindApkManager } from './apk-controller.js';
import { bindPreflight } from './preflight-controller.js';
import { bindReport } from './report-controller.js';
import { bindRuntimeHandoff } from './runtime-controller.js';

export function bindLab(): void {
  bindApkManager();
  bindPreflight();
  const runtime = bindRuntimeHandoff();
  bindReport(runtime);
}
