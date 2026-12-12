import { createHash } from 'node:crypto';

// Raku imports its same-origin moar.js fetch through a temporary object URL.
// Chromium reports this importScripts request as "other", not "script".
export async function isRakuGlue(request, base, expectedHash) {
  const prefix = `blob:${base.origin}/`;
  const url = request.url();
  if (!url.startsWith(prefix) || !/^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/.test(url.slice(prefix.length)) ||
      request.method() !== 'GET' || request.resourceType() !== 'other') return false;
  const response = await request.response();
  if (response?.status() !== 200 || response.headers()['content-type'] !== 'text/javascript') return false;
  return createHash('sha256').update(await response.body()).digest('hex') === expectedHash;
}

export function isPreviewRequest(url, base) {
  return ['http:', 'https:'].includes(url.protocol) && url.origin === base.origin &&
    url.pathname.startsWith(base.pathname) && !url.pathname.includes('/api/');
}
