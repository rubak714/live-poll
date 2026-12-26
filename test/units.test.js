import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { createCoalescer } from '../src/limits.js';
import { lanAddress, shareOrigin } from '../src/network.js';
import { openStore } from '../src/store.js';

const ipv4 = (address, internal = false) => [{ family: 'IPv4', address, internal }];

test('QR codes point phones at the network address, not at localhost', () => {
  const at = (host, rest) => shareOrigin({ protocol: 'http', host, lan: '192.168.1.5', ...rest });
  assert.equal(at('localhost:3000'), 'http://192.168.1.5:3000');
  assert.equal(at('localhost:3000', { lan: null }), 'http://localhost:3000');
  assert.equal(at('polls.example.com'), 'http://polls.example.com');
});

test('skips loopback and virtual network cards', () => {
  const found = lanAddress({ lo: ipv4('127.0.0.1', true), docker0: ipv4('172.17.0.1'), wlan0: ipv4('10.0.0.7') });
  assert.equal(found, '10.0.0.7');
  assert.equal(lanAddress({ lo: ipv4('127.0.0.1', true) }), null);
});

test('coalescer runs at once, then groups a burst and keeps its last call', (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const runs = [];
  const c = createCoalescer((key) => runs.push(key), 100);
  for (let i = 0; i < 50; i++) c.request('a');
  c.request('b');
  assert.deepEqual(runs, ['a', 'b']);
  t.mock.timers.tick(100);
  assert.deepEqual(runs, ['a', 'b', 'a']);
  t.mock.timers.tick(1000);
  assert.equal(runs.length, 3);
});

test('old polls are purged together with their votes', () => {
  const store = openStore(':memory:');
  const { code } = store.createPoll({ question: 'q', options: ['a', 'b'] });
  store.vote(code, 'someone', 0);
  assert.equal(store.purgeOlderThan(1), 0);
  assert.equal(store.purgeOlderThan(-1), 1);
  assert.equal(store.getState(code), null);
  assert.equal(store.vote(code, 'someone', 0), 'not_found');
  store.close();
});

test('a vote waits for a short lock instead of failing', () => {
  const dir = mkdtempSync(join(tmpdir(), 'live-poll-'));
  const path = join(dir, 'polls.db');
  const store = openStore(path);
  const { code } = store.createPoll({ question: 'q', options: ['a', 'b'] });
  const lock = spawn(process.execPath, ['--input-type=module', '-e', `
    import { DatabaseSync } from 'node:sqlite';
    const db = new DatabaseSync(${JSON.stringify(path)});
    db.exec('BEGIN IMMEDIATE');
    console.log('locked');
    setTimeout(() => db.exec('ROLLBACK'), 200);
  `]);
  return new Promise((resolve) => lock.stdout.once('data', resolve)).then(async () => {
    const started = performance.now();
    assert.equal(store.vote(code, 'someone', 0), null);
    assert.ok(performance.now() - started > 50, 'the vote had to wait');
    await new Promise((resolve) => lock.once('exit', resolve));
    store.close();
    rmSync(dir, { recursive: true });
  });
});
