export type CheckStatus = 'pass' | 'warn' | 'fail' | 'info';

export interface CheckResult {
  id: string;
  label: string;
  status: CheckStatus;
  detail: string;
}

export interface BrowserCapabilities {
  browser: string;
  browserSupported: boolean | null;
  secureContext: boolean;
  jspi: boolean;
  webgl2: boolean;
  deviceMemoryGb: number | null;
  hardwareConcurrency: number;
  cryptoSubtle: boolean;
  opfs: boolean;
}

export interface ApkAnalysis {
  fileName: string;
  sizeBytes: number;
  sha256: string;
  abis: string[];
  nativeLibraryCount: number;
  compatibility: 'compatible' | 'warning' | 'unsupported';
  notes: string[];
  analyzedAt: string;
}

export interface RuntimeConfig {
  url: string;
  name: string;
  origin: string;
  isUpstream: boolean;
}

export interface LabReport {
  schemaVersion: '1.0';
  product: 'Android Lab';
  generatedAt: string;
  apk: ApkAnalysis | null;
  preflight: CheckResult[];
  runtime: {
    configuredUrl: string;
    integrationMode: 'external-handoff';
    deviceSessionConnected: false;
    apkTransfer: 'manual-selection-required';
    note: string;
  };
  verification: {
    androidBootedInThisSession: false;
    apkInstalledByThisWebsite: false;
    appNavigationVerified: false;
  };
}
