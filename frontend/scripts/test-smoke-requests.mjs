import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { isPreviewRequest, isRakuGlue } from './smoke-requests.mjs';

const base = new URL('http://127.0.0.1:42741/ato/');
const uuid = '2d00b44e-830e-49c0-b726-ab63d434a332';
const blob = `blob:${base.origin}/${uuid}`;
assert.ok(isPreviewRequest(new URL('wasm/raku.js', base), base));
assert.ok(isPreviewRequest(new URL('https://example.org/ato/'), new URL('https://example.org/')));
for (const path of ['/ato/api/run', '/outside', '/ato2/test', 'https://example.org/ato/', 'file:///ato/',
  'data:text/plain,test', blob, `blob:https://example.org/${uuid}`]) {
  assert.equal(isPreviewRequest(new URL(path, base), base), false, path);
}

const body = Buffer.from('local test glue');
const pin = createHash('sha256').update(body).digest('hex');
const check = ({ url = blob, method = 'GET', type = 'other', status = 200,
  mime = 'text/javascript', bytes = body, missing = false } = {}) => isRakuGlue({
  url: () => url, method: () => method, resourceType: () => type,
  response: async () => missing ? null : {
    status: () => status, headers: () => ({ 'content-type': mime }), body: async () => bytes,
  },
}, base, pin);
assert.ok(await check());
for (const url of [`blob:https://example.org/${uuid}`, `blob:null/${uuid}`, `blob:${base.origin}/ato/${uuid}`,
  `${blob}?query`, `${blob}/other`, `data:text/javascript,test`, `${base.origin}/${uuid}`]) {
  assert.equal(await check({ url }), false, url);
}
for (const change of [{ method: 'POST' }, { type: 'script' }, { status: 404 }, { mime: 'text/plain' },
  { bytes: Buffer.from('wrong') }, { missing: true }]) assert.equal(await check(change), false);
console.log('ok preview request scope and pinned local Raku bootstrap');
