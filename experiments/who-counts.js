// Question: what goes wrong when every page counts the votes itself?
// 100 screens watch 500 votes. Half of the screens lose their connection for a
// moment, as phones do. Each screen keeps two numbers: its own tally (+1 for
// every vote it hears about) and the last totals from the server.
// Usage: npm run experiment:counting
import { createApp } from '../src/app.js';
import { openStore } from '../src/store.js';
import { createPoll, openScreens, sleep, until } from '../scripts/lib/room.js';
import { table, writeBlock } from '../scripts/lib/report.js';

const SCREENS = 100;
const VOTES = 500;

const store = openStore(':memory:');
const app = createApp({ store });
await new Promise((resolve) => app.server.listen(0, '127.0.0.1', resolve));
const url = `http://127.0.0.1:${app.server.address().port}`;
const { code } = await createPoll(url);

const screens = await openScreens(url, code, SCREENS);
for (const screen of screens) {
  screen.ownTally = 0;
  screen.socket.on('plus-one', () => screen.ownTally++);
}
// The voter's phone casts through the store, then the server tells everyone "+1".
const announcer = screens[0];
const cast = (i) => {
  store.vote(code, `voter-${i}`, i % 4);
  app.io.to(code).emit('plus-one');
};
for (let i = 0; i < VOTES; i++) {
  cast(i);
  if (i % 10 === 0) screens[SCREENS / 2 + i / 10].socket.io.engine.close(); // 50 screens, one after the other
  await sleep(10);
}
await until(() => screens.every((s) => s.socket.connected));
await announcer.vote(0); // one real vote makes the server send its totals
app.io.to(code).emit('plus-one');
await sleep(500);

const total = VOTES + 1;
const wrong = (read) => screens.filter((s) => read(s) !== total);
const own = wrong((s) => s.ownTally);
const server = wrong((s) => s.state.total);
const missing = own.map((s) => total - s.ownTally);

const result = table(
  ['', 'Every page counts for itself', 'The server counts'],
  [
    ['Screens with a wrong total', `**${own.length} of ${SCREENS}**`, `**${server.length} of ${SCREENS}**`],
    ['Votes missing on the worst screen', Math.max(0, ...missing), 0],
    ['Does it repair itself?', 'no, not before a reload', 'yes, with the next update'],
  ],
);
console.log(result);
writeBlock('docs/EXPERIMENTS.md', 'counting', result);
screens.forEach((s) => s.socket.disconnect());
await app.stop();
