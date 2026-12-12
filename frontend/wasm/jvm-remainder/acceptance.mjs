// Run from the checkout with ATO_KOTLIN_URL and ATO_KOTLIN_CDP set (no host runner).
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { chromium } from '../../node_modules/playwright-core/index.mjs';

const catalog = JSON.parse(await readFile(new URL('../../../languages.json', import.meta.url)));
const base = new URL(process.env.ATO_KOTLIN_URL);
if (!base.pathname.endsWith('/')) base.pathname += '/';
const browser = await chromium.connectOverCDP(process.env.ATO_KOTLIN_CDP);
const page = await browser.contexts()[0].newPage();
const decoder = new TextDecoder();

function checkStatus(result, code) {
  assert.equal(result.type, 'done', JSON.stringify(result));
  assert.equal(result.code, code, decoder.decode(Uint8Array.from(result.stderr)));
}

async function run(language, code, { input = [], options = [], args = [] } = {}) {
  return page.evaluate(({ language, code, input, options, args, base }) => new Promise(resolve => {
    const deadline = performance.now() + 60_000;
    const worker = new Worker(new URL('wasm/kotlin.js', base));
    const streams = { stdout: [], stderr: [] };
    function finish(result) {
      clearTimeout(timer);
      worker.terminate();
      resolve({ ...result, ...streams });
    }
    const timer = setTimeout(() => finish({ type: 'timeout' }), Math.max(0, deadline - performance.now()));
    worker.onmessage = ({ data }) => {
      if (performance.now() >= deadline) return finish({ type: 'timeout' });
      if (data.bytes) { for (const byte of data.bytes) streams[data.type].push(byte); }
      else finish(data);
    };
    worker.onerror = error => finish({ type: 'error', message: error.message });
    worker.postMessage({ language, code: new TextEncoder().encode(code), input: Uint8Array.from(input),
      options, programArguments: args, timeout: 60 });
  }), { language, code, input, options, args, base: base.href });
}

try {
  await page.goto(base.href);
  assert.equal(await page.evaluate(() => crossOriginIsolated), true);
  const {code, output} = catalog.kotlin.hello_world;
  for (let i = 1; i <= 2; i++) {
    const result = await run('kotlin', code);
    checkStatus(result, 0);
    assert.equal(decoder.decode(Uint8Array.from(result.stdout)), output);
    console.log(`Kotlin fresh catalog worker ${i}: exact stdout, exit 0`);
  }
  const args = ['hello world', '', 'λ'];
  const input = [0, 10, 128, 255];
  const io = await run('kotlin', `print(args.joinToString("|")); System.out.write(System.\`in\`.readAllBytes()); System.out.flush(); System.err.print("binary-marker")`, { input, args });
  checkStatus(io, 0);
  assert.deepEqual(io.stdout, [...new TextEncoder().encode(args.join('|')), ...input]);
  assert.match(decoder.decode(Uint8Array.from(io.stderr)), /binary-marker/);
  console.log('Kotlin preserved program argv and binary stdin/stdout');
  const invalid = await run('kotlin', 'val a = )');
  checkStatus(invalid, 1);
  assert.match(decoder.decode(Uint8Array.from(invalid.stderr)), /error:/);
  const rejected = await run('kotlin', '', {options: ['-version']});
  assert.equal(rejected.type, 'error');
  console.log('Kotlin compiler diagnostic + CLI option rejection');
} finally {
  await page.close();
  await browser.close();
}
