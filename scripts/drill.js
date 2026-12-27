// Breaks the poll on purpose and checks that no vote is lost or counted twice.
// Usage: npm run drill
import { DatabaseSync } from 'node:sqlite';
import { table, wideTable, writeBlock } from './lib/report.js';
import { createPoll, openScreens, sleep, startServer, until } from './lib/room.js';

const VOTERS = 200;
const pick = () => Math.floor(Math.random() * 4);
const tally = (choices) => choices.reduce((counts, c) => (counts[c]++, counts), [0, 0, 0, 0]);
/** Only votes the server confirmed may be in the totals, and all of them must be. */
const confirmed = (choices, replies) => ({
  expected: tally(choices.filter((_, i) => replies[i].ok)),
  refused: replies.filter((r) => !r.ok).length,
});
const total = (counts) => counts.reduce((a, b) => a + b, 0);
const same = (a, b) => String(a) === String(b);

const host = (url, { code, hostToken }, action) =>
  fetch(`${url}/api/polls/${code}/${action}`, { method: 'POST', headers: { Authorization: `Bearer ${hostToken}` } });

const totals = async (url, code) => (await (await fetch(`${url}/api/polls/${code}`)).json()).counts;

/** Every screen, and the server, must show exactly these counts. */
async function judge(server, code, screens, expected) {
  await until(() => screens.every((s) => same(s.state.counts, expected)), 10_000);
  return {
    expected: total(expected),
    counted: total(await totals(server.url, code)),
    agree: screens.filter((s) => same(s.state.counts, expected)).length,
    screens: screens.length,
  };
}

const drills = {
  'The server crashes while everyone is voting': async (server, poll, screens) => {
    const choices = screens.map(pick);
    const votes = screens.map(async (s, i) => {
      await sleep(Math.random() * 400);
      return s.vote(choices[i]);
    });
    await sleep(200);
    await server.kill();
    await sleep(1500);
    await server.start();
    const replies = await Promise.all(votes);
    return confirmed(choices, replies);
  },

  'The server is restarted for an update': async (server, poll, screens) => {
    const choices = screens.map(pick);
    const votes = screens.map(async (s, i) => {
      await sleep(Math.random() * 400);
      return s.vote(choices[i]);
    });
    await sleep(200);
    await server.kill('SIGTERM');
    await server.start();
    return confirmed(choices, await Promise.all(votes));
  },

  'Every phone loses its signal right after tapping': async (server, poll, screens) => {
    const choices = screens.map(pick);
    const votes = screens.map((s, i) => {
      const reply = s.vote(choices[i]);
      setTimeout(() => s.socket.io.engine.close(), Math.random() * 20);
      return reply;
    });
    const replies = await Promise.all(votes);
    return confirmed(choices, replies);
  },

  'The database is locked for one second': async (server, poll, screens) => {
    const other = new DatabaseSync(server.dbPath);
    other.exec('BEGIN IMMEDIATE');
    const choices = screens.map(pick);
    const votes = screens.map((s, i) => s.vote(choices[i]));
    await sleep(1000);
    other.exec('ROLLBACK');
    other.close();
    return confirmed(choices, await Promise.all(votes));
  },

  'Everyone changes their mind five times': async (server, poll, screens) => {
    const choices = await Promise.all(
      screens.map(async (s) => {
        let last;
        for (let i = 0; i < 6; i++) await s.vote((last = pick()));
        return last;
      }),
    );
    return { expected: tally(choices), refused: 0 };
  },

  'The host closes voting in the middle of the rush': async (server, poll, screens) => {
    const choices = screens.map(pick);
    const votes = screens.map(async (s, i) => {
      await sleep(Math.random() * 200);
      return s.vote(choices[i]);
    });
    await sleep(100);
    await host(server.url, poll, 'close');
    const replies = await Promise.all(votes);
    return confirmed(choices, replies);
  },
};

let failed = 0;
const rows = [];
const results = [];
const server = await startServer();
for (const [name, run] of Object.entries(drills)) {
  const poll = await createPoll(server.url);
  const screens = await openScreens(server.url, poll.code, VOTERS);
  const started = performance.now();
  const { expected, refused } = await run(server, poll, screens);
  const result = await judge(server, poll.code, screens, expected);
  const seconds = ((performance.now() - started) / 1000).toFixed(1);
  const ok = result.counted === result.expected && result.agree === result.screens;
  if (!ok) failed++;
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}`);
  console.log(`     confirmed ${result.expected}, counted ${result.counted}, refused ${refused}, screens that agree ${result.agree} of ${result.screens}, ${seconds} s`);
  results.push({ name, seconds, ...result });
  rows.push([name, result.expected, `**${result.counted}**`, refused, `${result.agree} of ${result.screens}`, `${seconds} s`]);
  screens.forEach((s) => s.socket.disconnect());
}
await server.stop();
writeBlock(
  'docs/TEST_RESULTS.md',
  'drill',
  table(['What happens', 'Votes confirmed', 'Votes counted', 'Refused', 'Screens that agree', 'Until all is calm'], rows),
);
writeBlock(
  'README.md',
  'drill',
  wideTable(
    [['What I break', 400], ['Votes counted', 220], ['All screens agree after', 220]],
    results.map((r) => [r.name, `<b>${r.counted} of ${r.expected}</b>`, `${r.seconds} s`]),
  ),
);
process.exit(failed ? 1 : 0);
