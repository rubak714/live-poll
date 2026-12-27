// Everyone votes at the same moment, then we check that every screen agrees.
// Usage: npm run loadtest -- [voters...]   without numbers: 500, 1000 and 2000, written to the README
import { table, wideTable, writeBlock } from './lib/report.js';
import { createPoll, openScreens, sleep, startServer, until } from './lib/room.js';

const sizes = process.argv.slice(2).map(Number);
const server = await startServer();

async function measure(voters) {
  const { code } = await createPoll(server.url);
  const screens = await openScreens(server.url, code, voters);
  await sleep(500); // let "screens connected" settle

  for (const screen of screens) {
    screen.updates = 0;
    screen.socket.on('state', (state) => {
      if (state.total === voters) screen.doneAt ||= performance.now();
    });
  }
  const expected = [0, 0, 0, 0];
  const start = performance.now();
  const waits = await Promise.all(
    screens.map(async (screen) => {
      const choice = Math.floor(Math.random() * 4);
      expected[choice]++;
      const reply = await screen.vote(choice);
      if (!reply.ok) throw new Error(reply.message);
      return performance.now() - start;
    }),
  );
  await until(() => screens.every((s) => s.doneAt));

  waits.sort((a, b) => a - b);
  const at = (q) => `${Math.round(waits[Math.min(waits.length - 1, Math.floor(waits.length * q))])} ms`;
  const agree = screens.filter((s) => String(s.state?.counts) === String(expected)).length;
  const settled = Math.round(Math.max(...screens.map((s) => s.doneAt)) - start);
  const updates = screens.reduce((sum, s) => sum + s.updates, 0);

  screens.forEach((s) => s.socket.disconnect());
  return { voters, median: at(0.5), p95: at(0.95), settled, agree, updates };
}

const results = [];
for (const voters of sizes.length ? sizes : [500, 1000, 2000]) results.push(await measure(voters));
await server.stop();

const n = (value) => value.toLocaleString('en');
const text = table(
  ['Voters at once', 'Vote confirmed (typical)', 'Slowest 5 %', 'All screens up to date', 'Screens with exact totals', 'Messages sent'],
  results.map((r) => [
    n(r.voters), r.median, `over ${r.p95}`, `${r.settled} ms`, `**${n(r.agree)} of ${n(r.voters)}**`,
    `${n(r.updates)} instead of ${n(r.voters ** 2)}`,
  ]),
);
console.log(text);
if (!sizes.length) {
  writeBlock('docs/TEST_RESULTS.md', 'loadtest', text);
  writeBlock(
    'README.md',
    'loadtest',
    wideTable(
      [['People who vote at the same moment', 400], ['Screens with the right total', 220], ['All screens ready after', 220]],
      results.map((r) => [n(r.voters), `<b>${n(r.agree)} of ${n(r.voters)}</b>`, `${r.settled} ms`]),
    ),
  );
}
process.exit(results.every((r) => r.agree === r.voters) ? 0 : 1);
