import type { ApkAnalysis } from '../types.js';

export const MAX_APK_BYTES = 250 * 1024 * 1024;

const ABI_PATHS: ReadonlyArray<readonly [string, string]> = [
  ['arm64-v8a', 'ARM64'],
  ['armeabi-v7a', 'ARM 32-bit'],
  ['x86_64', 'x86-64'],
  ['x86', 'x86'],
  ['riscv64', 'RISC-V 64-bit']
];

export interface ZipDirectoryResult {
  entries: string[];
  nativeLibraries: string[];
  abis: string[];
}

function readU16(view: DataView, offset: number): number {
  if (offset < 0 || offset + 2 > view.byteLength) throw new Error('ZIP directory is truncated.');
  return view.getUint16(offset, true);
}

function readU32(view: DataView, offset: number): number {
  if (offset < 0 || offset + 4 > view.byteLength) throw new Error('ZIP directory is truncated.');
  return view.getUint32(offset, true);
}

function findEndOfCentralDirectory(bytes: Uint8Array): number {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const minimum = Math.max(0, bytes.byteLength - 65_557);
  for (let offset = bytes.byteLength - 22; offset >= minimum; offset -= 1) {
    if (readU32(view, offset) === 0x06054b50) return offset;
  }
  throw new Error('This file does not contain a valid ZIP end record. It may not be an APK.');
}

export function parseApkZip(bytes: Uint8Array): ZipDirectoryResult {
  if (bytes.byteLength < 22) throw new Error('File is too small to be a valid APK archive.');
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const eocd = findEndOfCentralDirectory(bytes);
  const diskNumber = readU16(view, eocd + 4);
  const centralDirectoryDisk = readU16(view, eocd + 6);
  const entriesOnDisk = readU16(view, eocd + 8);
  const totalEntries = readU16(view, eocd + 10);
  const directorySize = readU32(view, eocd + 12);
  const directoryOffset = readU32(view, eocd + 16);
  const commentLength = readU16(view, eocd + 20);

  if (
    totalEntries === 0xffff ||
    entriesOnDisk === 0xffff ||
    directorySize === 0xffffffff ||
    directoryOffset === 0xffffffff
  ) {
    throw new Error('ZIP64 APK archives are not supported by this inspector.');
  }
  if (diskNumber !== 0 || centralDirectoryDisk !== 0 || entriesOnDisk !== totalEntries) {
    throw new Error('Multi-disk ZIP archives are not supported.');
  }
  if (eocd + 22 + commentLength > bytes.byteLength) throw new Error('ZIP comment length is invalid.');
  if (directoryOffset + directorySize > eocd || directoryOffset + directorySize > bytes.byteLength) {
    throw new Error('ZIP central directory points outside the file.');
  }

  const decoder = new TextDecoder('utf-8', { fatal: false });
  const entries: string[] = [];
  const nativeLibraries: string[] = [];
  const abiSet = new Set<string>();
  let cursor = directoryOffset;

  for (let index = 0; index < totalEntries; index += 1) {
    if (readU32(view, cursor) !== 0x02014b50) throw new Error('APK central directory entry is invalid.');
    const nameLength = readU16(view, cursor + 28);
    const extraLength = readU16(view, cursor + 30);
    const fileCommentLength = readU16(view, cursor + 32);
    const nameStart = cursor + 46;
    const nameEnd = nameStart + nameLength;
    if (nameEnd > bytes.byteLength) throw new Error('APK filename entry is truncated.');
    const name = decoder.decode(bytes.subarray(nameStart, nameEnd)).replaceAll('\\', '/');
    entries.push(name);

    const match = /^lib\/([^/]+)\/([^/]+\.so)$/i.exec(name);
    if (match) {
      const abi = match[1];
      if (abi) abiSet.add(abi);
      nativeLibraries.push(name);
    }
    cursor = nameEnd + extraLength + fileCommentLength;
    if (cursor > directoryOffset + directorySize)
      throw new Error('APK central directory entry exceeds its declared size.');
  }

  const knownAbis = ABI_PATHS.map(([folder]) => folder).filter((abi) => abiSet.has(abi));
  const unknownAbis = [...abiSet].filter((abi) => !ABI_PATHS.some(([folder]) => folder === abi));
  return { entries, nativeLibraries, abis: [...knownAbis, ...unknownAbis] };
}

export async function sha256Hex(bytes: BufferSource): Promise<string> {
  if (!globalThis.crypto?.subtle)
    throw new Error('SHA-256 requires a secure browser context with Web Crypto support.');
  const digest = await globalThis.crypto.subtle.digest('SHA-256', bytes);
  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, '0')).join('');
}

export async function analyzeApkFile(file: File): Promise<ApkAnalysis> {
  if (!file.name.toLowerCase().endsWith('.apk')) {
    throw new Error(
      'Only single-file .apk packages are accepted in this release. Split packages (.apks, .xapk and .apkm) are not supported yet.'
    );
  }
  if (file.size === 0) throw new Error('The selected file is empty.');
  if (file.size > MAX_APK_BYTES) {
    throw new Error(
      `APK exceeds the ${Math.round(MAX_APK_BYTES / 1024 / 1024)} MB browser inspection limit. No file was uploaded.`
    );
  }

  const bytes = new Uint8Array(await file.arrayBuffer());
  const zip = parseApkZip(bytes);
  const sha256 = await sha256Hex(bytes);
  const hasArm64 = zip.abis.includes('arm64-v8a');
  const hasOtherNativeAbi = zip.abis.some((abi) => abi !== 'arm64-v8a');
  const notes: string[] = [
    'Inspection covers ZIP entries, SHA-256 and native ABI folders only; APK signature, manifest semantics, minSdk, targetSdk and package identity are not verified.'
  ];
  let compatibility: ApkAnalysis['compatibility'] = 'warning';

  if (hasArm64) {
    compatibility = 'compatible';
    notes.push(
      'ARM64 native libraries were found. This matches the tested WasmDroid Android runtime architecture.'
    );
    if (hasOtherNativeAbi) notes.push('The package also contains additional native ABI variants.');
  } else if (zip.nativeLibraries.length > 0) {
    compatibility = 'unsupported';
    notes.push(
      'Native libraries were found, but none target arm64-v8a. The current WasmDroid runtime is ARM64.'
    );
  } else {
    compatibility = 'warning';
    notes.push(
      'No native .so libraries were found. This may be a Java-only APK, but installability cannot be inferred from this inspection.'
    );
  }

  if (zip.abis.some((abi) => !ABI_PATHS.some(([folder]) => folder === abi))) {
    notes.push('One or more unrecognized native ABI folder names were found.');
  }
  if (!zip.entries.includes('AndroidManifest.xml')) {
    notes.push(
      'AndroidManifest.xml was not found at the APK root. The file may be malformed or not a standard APK.'
    );
    compatibility = 'unsupported';
  }

  return {
    fileName: file.name,
    sizeBytes: file.size,
    sha256,
    abis: zip.abis,
    nativeLibraryCount: zip.nativeLibraries.length,
    compatibility,
    notes,
    analyzedAt: new Date().toISOString()
  };
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  const units = ['KB', 'MB', 'GB'];
  let value = bytes / 1024;
  let unit = units[0] ?? 'KB';
  for (let index = 0; value >= 1024 && index < units.length - 1; index += 1) {
    value /= 1024;
    unit = units[index + 1] ?? unit;
  }
  return `${value.toFixed(value >= 100 ? 0 : 1)} ${unit}`;
}
