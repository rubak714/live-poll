// Everyone votes at the same moment, then we check that every screen agrees.
// Usage: npm run loadtest -- [voters=500]
import { createPoll, openScreens, sleep, startServer, until } from './lib/room.js';

const voters = Number(process.argv[2] ?? 500);
const server = await startServer();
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

console.log(`Voters, all at once:         ${voters.toLocaleString()}`);
console.log(`Vote confirmed, median/p95:  ${at(0.5)} / ${at(0.95)}`);
console.log(`Every screen up to date in:  ${settled} ms`);
console.log(`Screens with exact totals:   ${agree} of ${voters}`);
console.log(`Updates sent:                ${updates.toLocaleString()} (one per vote would be ${(voters * voters).toLocaleString()})`);

screens.forEach((s) => s.socket.disconnect());
await server.stop();
process.exit(agree === voters ? 0 : 1);
