import assert from 'node:assert/strict';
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
  assert.equal(at('localhost:3000', { publicUrl: 'https://polls.example.com/' }), 'https://polls.example.com');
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
