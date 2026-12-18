export const MAX_STATIC_FILE_BYTES = 25 * 1024 * 1024;
export const DEFAULT_CHUNK_BYTES = 24 * 1024 * 1024;

export function parseSingleByteRange(header, totalBytes) {
  if (!header) return { kind: 'full', start: 0, end: totalBytes - 1 };
  if (!Number.isSafeInteger(totalBytes) || totalBytes < 0) return { kind: 'invalid' };
  const match = /^bytes=(\d*)-(\d*)$/.exec(header.trim());
  if (!match || (!match[1] && !match[2]) || header.includes(',')) return { kind: 'invalid' };
  const first = match[1] ? Number(match[1]) : null;
  const last = match[2] ? Number(match[2]) : null;
  if (first === null) {
    if (!last || last < 1 || totalBytes === 0) return { kind: 'unsatisfiable' };
    const length = Math.min(last, totalBytes);
    return { kind: 'partial', start: totalBytes - length, end: totalBytes - 1 };
  }
  if (!Number.isSafeInteger(first) || first < 0 || first >= totalBytes) return { kind: 'unsatisfiable' };
  const end = last === null ? totalBytes - 1 : Math.min(last, totalBytes - 1);
  if (!Number.isSafeInteger(end) || end < first) return { kind: 'unsatisfiable' };
  return { kind: 'partial', start: first, end };
}

export function validateChunkedAsset(asset, maxChunkBytes = MAX_STATIC_FILE_BYTES) {
  if (!asset || !Number.isSafeInteger(asset.sizeBytes) || asset.sizeBytes < 0) return false;
  if (!/^[a-f0-9]{64}$/.test(asset.sha256 ?? '')) return false;
  if (!Array.isArray(asset.chunks) || asset.chunks.length === 0) return false;
  let offset = 0;
  for (const chunk of asset.chunks) {
    if (!chunk || chunk.offset !== offset || !Number.isSafeInteger(chunk.sizeBytes) || chunk.sizeBytes < 1)
      return false;
    if (chunk.sizeBytes > maxChunkBytes || !/^[a-f0-9]{64}$/.test(chunk.sha256 ?? '')) return false;
    if (typeof chunk.path !== 'string' || !chunk.path.startsWith('/chunks/') || chunk.path.includes('..'))
      return false;
    offset += chunk.sizeBytes;
  }
  return offset === asset.sizeBytes;
}

export function intersectingChunks(asset, start, end) {
  if (!validateChunkedAsset(asset) || start < 0 || end < start || end >= asset.sizeBytes) return [];
  return asset.chunks.flatMap((chunk) => {
    const chunkStart = chunk.offset;
    const chunkEnd = chunk.offset + chunk.sizeBytes - 1;
    const overlapStart = Math.max(start, chunkStart);
    const overlapEnd = Math.min(end, chunkEnd);
    if (overlapStart > overlapEnd) return [];
    return [
      {
        path: chunk.path,
        sha256: chunk.sha256,
        offset: overlapStart - chunkStart,
        length: overlapEnd - overlapStart + 1
      }
    ];
  });
}

export function contentRange(start, end, total) {
  return `bytes ${start}-${end}/${total}`;
}

export function classifyRuntimeAssetRequest(pathname, manifest) {
  if (manifest?.assets && Object.hasOwn(manifest.assets, pathname)) return 'chunked';
  const staticPaths = Array.isArray(manifest?.staticPaths) ? manifest.staticPaths : [];
  if (staticPaths.includes(pathname)) return 'static';
  if (pathname.startsWith('/files/') || pathname.startsWith('/lineage/')) return 'missing';
  return 'passthrough';
}
