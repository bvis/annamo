import { test } from 'node:test';
import assert from 'node:assert/strict';
import { makeReporter } from '../src/shared/crash.js';
import { command } from '../tools/deploy.mjs';
import worker, { read } from '../worker/report.js';

/** As much of a window as the reporter touches. */
function fakePage(kept = new Map()) {
  const sent = [], heard = {};
  const listen = (type, f) => { heard[type] = f; };
  return {
    sent, heard, kept,
    navigator: { sendBeacon: (url, body) => sent.push(JSON.parse(body)) },
    localStorage: { getItem: k => kept.get(k) ?? null, setItem: (k, v) => kept.set(k, v), removeItem: k => kept.delete(k) },
    document: { visibilityState: 'visible', addEventListener: listen },
    addEventListener: listen,
    setInterval() {}
  };
}

test('says each fault once, at most five a visit, with the place only roughly', () => {
  const page = fakePage(), crash = makeReporter('/report', page, 'v1');
  crash.ride(() => ({ quality: 'Mobile', mode: 'ride', x: 1234, z: -567 }));
  const error = new Error('broke');
  page.heard.error({ error });
  page.heard.error({ error });
  page.heard.error({ error, filename: 'chrome-extension://x/y.js' });
  page.heard.unhandledrejection({ reason: { name: 'NotAllowedError' } });
  assert.equal(page.sent.length, 1);
  assert.deepEqual([page.sent[0].kind, page.sent[0].x, page.sent[0].z, page.sent[0].version], ['error', 1200, -600, 'v1']);
  for (let i = 0; i < 10; i++) crash.report('error', new Error('other ' + i));
  assert.equal(page.sent.length, 5);
});

test('a ride that was cut off is told of at the next visit, one that was left or hidden is not', () => {
  const kept = new Map(), first = fakePage(kept);
  makeReporter('/report', first, 'v1').ride(() => ({ mode: 'ride' }));
  const next = fakePage(kept);
  makeReporter('/report', next, 'v2');
  assert.deepEqual([next.sent[0].kind, next.sent[0].version], ['ride cut off', 'v1']);

  for (const leave of [p => p.heard.pagehide(), p => { p.document.visibilityState = 'hidden'; p.heard.visibilitychange(); }]) {
    const page = fakePage(kept);
    makeReporter('/report', page, 'v1').ride(() => ({}));
    leave(page);
    const after = fakePage(kept);
    makeReporter('/report', after, 'v1');
    assert.equal(after.sent.length, 0);
  }
});

test('without an address nothing is heard or kept', () => {
  const page = fakePage(), crash = makeReporter('', page, 'v1');
  crash.ride(() => ({}));
  crash.report('error', new Error('x'));
  assert.deepEqual([page.sent.length, page.kept.size, Object.keys(page.heard).length], [0, 0, 0]);
});

test('the server writes what the game and the browser send as errors', async t => {
  const written = t.mock.method(console, 'error', () => {});
  const post = (body, headers) => worker.fetch(new Request('https://game.example/report', { method: 'POST', body, headers }));
  assert.equal((await post(JSON.stringify({ kind: 'error', message: 'broke', stack: 'Error: broke\n    at f (game.js:1:2)' }))).status, 204);
  assert.equal(written.mock.calls[0].arguments[0].stack, 'Game error: broke\n    at f (game.js:1:2)');
  assert.equal(read([{ type: 'deprecation' }, { type: 'crash', body: { reason: 'oom' } }])[0][0].message, 'the browser says the tab died (oom)');
  assert.equal((await post('{', {})).status, 400);
  assert.equal((await post('x'.repeat(20000))).status, 413);
  assert.equal((await post('{}', { Origin: 'https://elsewhere.example' })).status, 403);
  assert.equal((await worker.fetch(new Request('https://game.example/nothing'))).status, 404);
  assert.equal(written.mock.callCount(), 1);
});

test('a city with reports is left to cf to build, one without is published from its folder', () => {
  assert.deepEqual(command({ id: 'barcelona', site: { reports: '/report' } }), ['cf', 'deploy']);
  assert.deepEqual(command({ id: 'barcelona', site: { reports: '' } }, ['previews']), ['cf', 'previews', 'deploy', './dist']);
  assert.deepEqual(command({ id: 'roma', site: { reports: '' } }, ['--dry-run']), ['cf', 'deploy', './dist-roma', '--dry-run']);
});
