// Everyone votes at the same moment, then we check that every screen agrees.
// Usage: npm run loadtest -- [voters=500] [server URL]
// Without a URL it starts its own server on a temporary database.
import { spawn } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { io } from 'socket.io-client';

const voters = Number(process.argv[2] ?? 500);
let url = process.argv[3];
let cleanup = () => {};

if (!url) {
  const dir = mkdtempSync(join(tmpdir(), 'live-poll-load-'));
  const port = 3999;
  const child = spawn(process.execPath, ['--disable-warning=ExperimentalWarning', fileURLToPath(new URL('../src/index.js', import.meta.url))], {
    env: { ...process.env, PORT: port, DB_PATH: join(dir, 'polls.db') },
    stdio: ['ignore', 'pipe', 'inherit'],
  });
  await new Promise((resolve, reject) => {
    child.stdout.once('data', resolve);
    child.once('exit', () => reject(new Error('The server did not start')));
  });
  url = `http://127.0.0.1:${port}`;
  cleanup = async () => {
    child.kill();
    await new Promise((resolve) => child.once('exit', resolve));
    rmSync(dir, { recursive: true });
  };
}

const { code } = await fetch(`${url}/api/polls`, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ question: 'Load test', options: ['A', 'B', 'C', 'D'] }),
}).then((res) => res.json());

let updates = 0;
const screens = [];
for (let i = 0; i < voters; i += 50) {
  const batch = Array.from({ length: Math.min(50, voters - i) }, () => {
    const socket = io(url, {
      auth: { code },
      forceNew: true,
      transports: ['websocket'],
      extraHeaders: { cookie: `voter=${randomUUID()}` },
    });
    const screen = { socket, state: null, doneAt: 0 };
    socket.on('state', (state) => {
      updates++;
      screen.state = state;
      if (state.total === voters) screen.doneAt ||= performance.now();
    });
    screens.push(screen);
    return new Promise((resolve, reject) => {
      socket.once('welcome', resolve);
      socket.once('connect_error', reject);
    });
  });
  await Promise.all(batch);
}
await new Promise((resolve) => setTimeout(resolve, 500)); // let "screens connected" settle

const expected = [0, 0, 0, 0];
updates = 0;
const start = performance.now();
const waits = await Promise.all(
  screens.map(async ({ socket }) => {
    const choice = Math.floor(Math.random() * 4);
    expected[choice]++;
    const reply = await socket.timeout(30_000).emitWithAck('vote', choice);
    if (!reply.ok) throw new Error(reply.message);
    return performance.now() - start;
  }),
);
while (screens.some((s) => !s.doneAt) && performance.now() - start < 30_000) {
  await new Promise((resolve) => setTimeout(resolve, 10));
}

waits.sort((a, b) => a - b);
const at = (q) => `${Math.round(waits[Math.min(waits.length - 1, Math.floor(waits.length * q))])} ms`;
const agree = screens.filter((s) => String(s.state?.counts) === String(expected)).length;
const settled = Math.round(Math.max(...screens.map((s) => s.doneAt)) - start);

console.log(`Voters, all at once:         ${voters.toLocaleString()}`);
console.log(`Vote confirmed, median/p95:  ${at(0.5)} / ${at(0.95)}`);
console.log(`Every screen up to date in:  ${settled} ms`);
console.log(`Screens with exact totals:   ${agree} of ${voters}`);
console.log(`Updates sent:                ${updates.toLocaleString()} (one per vote would be ${(voters * voters).toLocaleString()})`);

screens.forEach((s) => s.socket.disconnect());
await cleanup();
process.exit(agree === voters ? 0 : 1);
