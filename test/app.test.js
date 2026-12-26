import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { afterEach, test } from 'node:test';
import { io as connectSocket } from 'socket.io-client';
import { createApp } from '../src/app.js';
import { openStore } from '../src/store.js';

const cleanups = [];
afterEach(async () => {
  while (cleanups.length) await cleanups.pop()();
});

async function start({ dbPath = ':memory:', ...options } = {}) {
  const store = openStore(dbPath);
  const app = createApp({ store, broadcastMs: 20, ...options });
  await new Promise((resolve) => app.server.listen(0, '127.0.0.1', resolve));
  const url = `http://127.0.0.1:${app.server.address().port}`;
  const stop = async () => {
    await app.stop();
    store.close();
  };
  cleanups.push(stop);
  return { url, stop: () => (cleanups.splice(cleanups.indexOf(stop), 1), stop()) };
}

const LUNCH = { question: 'Lunch?', options: ['Pizza', 'Sushi', 'Tacos', 'Salad'] };

async function createPoll(url, body = LUNCH) {
  const res = await fetch(`${url}/api/polls`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  return { status: res.status, ...(await res.json()) };
}

/** A browser on the poll. `latest` is always the last totals it was sent. */
async function joinPoll(url, code, { voter = randomUUID() } = {}) {
  const socket = connectSocket(url, {
    auth: { code },
    forceNew: true,
    transports: ['websocket'],
    extraHeaders: voter ? { cookie: `voter=${voter}` } : {},
  });
  cleanups.push(() => socket.disconnect());
  const client = { socket, voter, latest: null, choice: undefined, updates: 0 };
  socket.on('state', (state) => {
    client.latest = state;
    client.updates++;
  });
  socket.on('mine', (choice) => (client.choice = choice));
  await new Promise((resolve, reject) => {
    socket.on('connect_error', reject);
    socket.on('welcome', ({ state, choice }) => {
      client.latest = state;
      client.choice = choice;
      resolve();
    });
  });
  client.vote = (choice) => socket.timeout(2000).emitWithAck('vote', choice);
  return client;
}

async function until(check, message) {
  const deadline = Date.now() + 3000;
  while (!check()) {
    if (Date.now() > deadline) assert.fail(`Timed out: ${message}`);
    await new Promise((resolve) => setTimeout(resolve, 5));
  }
}

const host = (url, code, action, token) =>
  fetch(`${url}/api/polls/${code}/${action}`, { method: 'POST', headers: { Authorization: `Bearer ${token}` } });

test('a vote reaches every open screen', async () => {
  const { url } = await start();
  const { code } = await createPoll(url);
  const screens = await Promise.all(Array.from({ length: 5 }, () => joinPoll(url, code)));
  assert.deepEqual(await screens[0].vote(2), { ok: true, choice: 2 });
  await until(() => screens.every((s) => s.latest.total === 1), 'all screens see one vote');
  for (const s of screens) assert.deepEqual(s.latest.counts, [0, 0, 1, 0]);
});

test('someone who joins late gets the current totals at once', async () => {
  const { url } = await start();
  const { code } = await createPoll(url);
  await (await joinPoll(url, code)).vote(1);
  const late = await joinPoll(url, code);
  assert.deepEqual(late.latest.counts, [0, 1, 0, 0]);
  assert.equal(late.choice, null);
});

test('voting again changes the vote instead of adding one', async () => {
  const { url } = await start();
  const { code } = await createPoll(url);
  const a = await joinPoll(url, code);
  await a.vote(0);
  await a.vote(0);
  await a.vote(3);
  await until(() => a.latest.counts[3] === 1, 'the vote moved');
  assert.deepEqual(a.latest.counts, [0, 0, 0, 1]);
});

test('two tabs of one browser share one vote', async () => {
  const { url } = await start();
  const { code } = await createPoll(url);
  const a = await joinPoll(url, code);
  const b = await joinPoll(url, code, { voter: a.voter });
  await a.vote(1);
  await until(() => b.choice === 1, 'the second tab learns the choice');
  await b.vote(2);
  await until(() => a.choice === 2 && a.latest.counts[2] === 1, 'the first tab learns the change');
  assert.equal(a.latest.total, 1);
});

test('polls do not leak into each other', async () => {
  const { url } = await start();
  const [one, two] = [await createPoll(url), await createPoll(url)];
  const a = await joinPoll(url, one.code);
  const b = await joinPoll(url, two.code);
  await a.vote(0);
  await until(() => a.latest.total === 1, 'own poll updated');
  await new Promise((resolve) => setTimeout(resolve, 60));
  assert.equal(b.latest.total, 0);
});

test('200 people voting at once are all counted, in few broadcasts', async () => {
  const { url } = await start({ broadcastMs: 100 });
  const { code } = await createPoll(url);
  const people = await Promise.all(Array.from({ length: 200 }, () => joinPoll(url, code)));
  const before = people[0].updates;
  await Promise.all(people.map((p, i) => p.vote(i % 4)));
  await until(() => people.every((p) => p.latest.total === 200), 'every screen reaches 200');
  for (const p of people) assert.deepEqual(p.latest.counts, [50, 50, 50, 50]);
  assert.ok(people[0].updates - before < 50, `sent ${people[0].updates - before} updates for 200 votes`);
});

test('refuses choices that are not in the poll', async () => {
  const { url } = await start();
  const { code } = await createPoll(url);
  const a = await joinPoll(url, code);
  for (const bad of [-1, 4, 1.5, '1', null, { a: 1 }]) assert.equal((await a.vote(bad)).ok, false);
  a.socket.emit('vote', 1); // no reply expected, must not crash the server
  assert.equal((await a.vote(1)).ok, true);
});

test('a visitor without a cookie can watch but not vote', async () => {
  const { url } = await start();
  const { code } = await createPoll(url);
  const a = await joinPoll(url, code, { voter: null });
  assert.equal(a.latest.total, 0);
  assert.equal((await a.vote(1)).ok, false);
});

test('limits how fast one person can change their vote', async () => {
  const { url } = await start({ voteLimit: { max: 3, windowMs: 60_000 } });
  const { code } = await createPoll(url);
  const a = await joinPoll(url, code);
  for (const c of [0, 1, 2]) assert.equal((await a.vote(c)).ok, true);
  assert.equal((await a.vote(3)).ok, false);
});

test('only the host can close, reopen and clear', async () => {
  const { url } = await start();
  const { code, hostToken } = await createPoll(url);
  const other = await createPoll(url);
  const a = await joinPoll(url, code);
  await a.vote(0);

  for (const token of ['', 'wrong', other.hostToken]) assert.equal((await host(url, code, 'close', token)).status, 403);
  assert.equal((await host(url, code, 'close', hostToken)).status, 200);
  await until(() => a.latest.open === false, 'screens learn it closed');
  assert.equal((await a.vote(1)).ok, false);

  await host(url, code, 'open', hostToken);
  assert.equal((await a.vote(1)).ok, true);
  await host(url, code, 'reset', hostToken);
  await until(() => a.latest.total === 0 && a.choice === null, 'votes cleared everywhere');
  assert.equal((await host(url, code, 'constructor', hostToken)).status, 404);
});

test('a locked database delays a vote but does not stop the server', async (t) => {
  t.mock.method(console, 'error', () => {});
  const dir = mkdtempSync(join(tmpdir(), 'live-poll-'));
  cleanups.push(() => rmSync(dir, { recursive: true }));
  const dbPath = join(dir, 'polls.db');
  const { url } = await start({ dbPath });
  const { code } = await createPoll(url);
  const a = await joinPoll(url, code);

  const other = new DatabaseSync(dbPath);
  other.exec('BEGIN IMMEDIATE');
  await assert.rejects(a.vote(1), /timed out/); // no answer, so the page tries again
  other.exec('ROLLBACK');
  other.close();

  assert.equal((await a.vote(1)).ok, true);
  await until(() => a.latest.total === 1, 'the vote is counted once');
});

test('polls and votes survive a restart', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'live-poll-'));
  cleanups.push(() => rmSync(dir, { recursive: true }));
  const dbPath = join(dir, 'polls.db');
  const first = await start({ dbPath });
  const { code } = await createPoll(first.url);
  const a = await joinPoll(first.url, code);
  await a.vote(2);
  await first.stop();

  const second = await start({ dbPath });
  const back = await joinPoll(second.url, code, { voter: a.voter });
  assert.deepEqual(back.latest.counts, [0, 0, 1, 0]);
  assert.equal(back.choice, 2);
});

test('rejects unusable polls with a clear message', async () => {
  const { url } = await start();
  const bad = [
    {},
    { question: '  ', options: ['a', 'b'] },
    { question: 'q', options: ['a'] },
    { question: 'q', options: ['Same', ' same '] },
    { question: 'q', options: Array.from({ length: 9 }, (_, i) => `o${i}`) },
    { question: 'q'.repeat(141), options: ['a', 'b'] },
    { question: 'q', options: ['a', 'b'.repeat(61)] },
    { question: { x: 1 }, options: 'ab' },
  ];
  for (const body of bad) {
    const reply = await createPoll(url, body);
    assert.equal(reply.status, 400);
    assert.ok(reply.error);
  }
});

test('limits how many polls one address can create', async () => {
  const { url } = await start({ createLimit: { max: 2, windowMs: 60_000 } });
  assert.equal((await createPoll(url)).status, 201);
  assert.equal((await createPoll(url)).status, 201);
  assert.equal((await createPoll(url)).status, 429);
});

test('pages set a private voter cookie, accept lower-case codes and 404 unknown polls', async () => {
  const { url } = await start();
  const { code } = await createPoll(url);
  const res = await fetch(`${url}/p/${code.toLowerCase()}`);
  assert.equal(res.status, 200);
  assert.match(res.headers.get('set-cookie'), /^voter=.*HttpOnly; SameSite=Lax/);
  assert.equal((await fetch(`${url}/p/AAAAA`)).status, 404);
  assert.equal((await fetch(`${url}/api/polls/AAAAA`)).status, 404);
  await assert.rejects(joinPoll(url, 'AAAAA'), /not_found/);
});

test('behind a proxy, the shared link uses the public address', async () => {
  const headers = { 'X-Forwarded-Proto': 'https', 'X-Forwarded-Host': 'polls.example.com' };
  for (const [trustProxy, expected] of [[1, /^https:\/\/polls\.example\.com\/p\//], [0, /^http:\/\/(?!polls)/]]) {
    const { url } = await start({ trustProxy });
    const { code } = await createPoll(url);
    const share = await fetch(`${url}/api/polls/${code}/share`, { headers }).then((r) => r.json());
    assert.match(share.url, expected);
  }
});

test('the health check notices a broken database', async (t) => {
  t.mock.method(console, 'error', () => {});
  const store = openStore(':memory:');
  const app = createApp({ store });
  await new Promise((resolve) => app.server.listen(0, '127.0.0.1', resolve));
  cleanups.push(() => app.stop());
  const check = async () => (await fetch(`http://127.0.0.1:${app.server.address().port}/healthz`)).status;
  assert.equal(await check(), 200);
  store.close();
  assert.equal(await check(), 500);
});

test('the public API never reveals the host token', async () => {
  const { url } = await start();
  const { code } = await createPoll(url);
  const state = await fetch(`${url}/api/polls/${code}`).then((r) => r.json());
  assert.deepEqual(Object.keys(state).sort(), ['code', 'counts', 'open', 'options', 'question', 'screens', 'total']);
});

test('CSV export has shares and disarms spreadsheet formulas', async () => {
  const { url } = await start();
  const { code } = await createPoll(url, { question: 'q', options: ['=1+1', 'Say "hi", ok'] });
  await (await joinPoll(url, code)).vote(1);
  const csv = await fetch(`${url}/api/polls/${code}/results.csv`).then(async (r) => Buffer.from(await r.arrayBuffer()).toString());
  assert.equal(csv, '\uFEFFanswer,votes,percent\n"\'=1+1",0,0.0\n"Say ""hi"", ok",1,100.0\n');
});
