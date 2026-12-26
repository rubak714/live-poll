// Shared by the load test, the drill and the demo: a real server in its own
// process, and voters who behave like the page in public/js/connection.js.
import { spawn } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { io } from 'socket.io-client';

const SERVER = fileURLToPath(new URL('../../src/index.js', import.meta.url));

/** Starts a server on a temporary database. It can be killed and started again. */
export async function startServer({ port = 3999, env = {} } = {}) {
  const dir = mkdtempSync(join(tmpdir(), 'live-poll-'));
  const dbPath = join(dir, 'polls.db');
  let child;

  async function start() {
    child = spawn(process.execPath, ['--disable-warning=ExperimentalWarning', SERVER], {
      env: { ...process.env, PORT: port, DB_PATH: dbPath, ...env },
      stdio: ['ignore', 'pipe', 'inherit'],
    });
    await new Promise((resolve, reject) => {
      child.stdout.once('data', resolve);
      child.once('exit', () => reject(new Error('The server did not start')));
    });
  }
  async function kill(signal = 'SIGKILL') {
    if (child.exitCode !== null || child.signalCode) return; // Ctrl+C also reaches the server
    const gone = new Promise((resolve) => child.once('exit', resolve));
    child.kill(signal);
    await gone;
  }

  await start();
  return {
    dbPath,
    url: `http://127.0.0.1:${port}`,
    start,
    kill,
    async stop() {
      await kill('SIGTERM');
      rmSync(dir, { recursive: true });
    },
  };
}

export async function createPoll(url, poll = { question: 'Test poll', options: ['A', 'B', 'C', 'D'] }) {
  const res = await fetch(`${url}/api/polls`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(poll),
  });
  const reply = await res.json();
  if (!res.ok) throw new Error(reply.error);
  return reply;
}

/** One phone. `state` is always the last totals it was sent. */
export function openScreen(url, code) {
  const socket = io(url, {
    auth: { code },
    forceNew: true,
    transports: ['websocket'],
    extraHeaders: { cookie: `voter=${randomUUID()}` },
    retries: 5,
    ackTimeout: 4000,
  });
  const screen = {
    socket,
    state: null,
    choice: null,
    updates: 0,
    vote: (choice) =>
      new Promise((resolve) => {
        socket.emit('vote', choice, (err, reply) => resolve(err ? { ok: false, message: err.message } : reply));
      }),
  };
  socket.on('welcome', ({ state, choice }) => Object.assign(screen, { state, choice }));
  socket.on('state', (state) => {
    screen.state = state;
    screen.updates++;
  });
  return screen;
}

/** Opens many screens, 50 at a time, and waits until all are connected. */
export async function openScreens(url, code, count) {
  const screens = [];
  while (screens.length < count) {
    const batch = Array.from({ length: Math.min(50, count - screens.length) }, () => openScreen(url, code));
    await Promise.all(batch.map(({ socket }) => new Promise((resolve) => socket.once('welcome', resolve))));
    screens.push(...batch);
  }
  return screens;
}

export const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

export async function until(check, timeoutMs = 30_000) {
  const start = performance.now();
  while (!check()) {
    if (performance.now() - start > timeoutMs) return false;
    await sleep(10);
  }
  return true;
}
