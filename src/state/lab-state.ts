import type { ApkAnalysis, CheckResult } from '../types.js';

export let currentApk: ApkAnalysis | null = null;
export let currentPreflight: CheckResult[] = [];

export function setCurrentApk(value: ApkAnalysis | null): void {
  currentApk = value;
}

export function setCurrentPreflight(value: CheckResult[]): void {
  currentPreflight = value;
}

export function resetLabState(): void {
  currentApk = null;
  currentPreflight = [];
}
