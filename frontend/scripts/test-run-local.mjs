// Exercise the real transport without waiting a minute or running a compiler.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { runInNewContext } from 'node:vm';
import ts from 'typescript';

const source = await readFile(new URL('../lib/api.ts', import.meta.url), 'utf8');
const { outputText } = ts.transpileModule(source, {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 },
});
let now = 0;
const workers = [];
class Worker {
  constructor() { workers.push(this); }
  postMessage() {}
  terminate() { this.closed = true; }
  send(data) { this.onmessage({ data }); }
}
const api = {};
runInNewContext(outputText, {
  exports: api, process: { env: {} }, Worker, TextEncoder,
  performance: { now: () => now }, setTimeout, clearTimeout,
  require(name) {
    assert.equal(name, './wasm-runtimes.generated.json');
    return { default: { example: { worker: 'example', options: false } } };
  },
});
const request = { language: 'example', options: [], programArguments: [], timeout: 60 };
const [stop, result] = api.runLocal(request);
now = 60000;
workers[0].send({ type: 'done', code: 0 });
stop();
const [{ Done: late }, next] = await result;
assert.equal(late.timed_out, true);
assert.equal(late.status_type, 'stopped');
assert.equal(next, null);
assert.ok(workers[0].closed);
const [cancel, stopped] = api.runLocal(request);
cancel();
workers[1].send({ type: 'done', code: 0 });
assert.equal((await stopped)[0].Done.status_type, 'stopped');
assert.ok(workers[1].closed);
const [, fresh] = api.runLocal(request);
workers[2].send({ type: 'done', code: 7 });
const [{ Done: recovered }] = await fresh;
assert.equal(recovered.timed_out, false);
assert.equal(recovered.status_value, 7);
assert.ok(workers[2].closed);
console.log('ok runLocal delayed deadline, Stop, late message, fresh worker');
