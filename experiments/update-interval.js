// Question: how often should the server send new totals?
// 300 people vote within three seconds. For each interval we measure how long a
// vote takes to appear on a screen, and how many messages the server sends.
// Usage: npm run experiment:interval
import { writeFileSync } from 'node:fs';
import { createApp } from '../src/app.js';
import { openStore } from '../src/store.js';
import { createPoll, openScreens, sleep, until } from '../scripts/lib/room.js';
import { table, writeBlock } from '../scripts/lib/report.js';

const VOTERS = 300;
const RUSH_MS = 3000;
const CHOSEN = 100;

async function measure(broadcastMs) {
  const store = openStore(':memory:');
  const storedAt = []; // when the first, second, third... vote was stored
  const save = store.vote;
  store.vote = (...args) => {
    const refusal = save(...args);
    storedAt.push(performance.now());
    return refusal;
  };
  const app = createApp({ store, broadcastMs });
  await new Promise((resolve) => app.server.listen(0, '127.0.0.1', resolve));
  const url = `http://127.0.0.1:${app.server.address().port}`;
  const { code } = await createPoll(url);
  const screens = await openScreens(url, code, VOTERS);
  await sleep(broadcastMs + 300);

  const waits = [];
  let seen = 0;
  for (const screen of screens) screen.updates = 0;
  screens[0].socket.on('state', ({ total }) => {
    const now = performance.now();
    while (seen < total) waits.push(now - storedAt[seen++]);
  });
  await Promise.all(screens.map(async (s) => (await sleep(Math.random() * RUSH_MS), s.vote(1))));
  await until(() => screens.every((s) => s.state.total === VOTERS));

  const messages = screens.reduce((sum, s) => sum + s.updates, 0);
  screens.forEach((s) => s.socket.disconnect());
  await app.stop();
  waits.sort((a, b) => a - b);
  return { broadcastMs, typical: waits[VOTERS / 2], slowest: waits.at(-1), messages };
}

const results = [];
for (const ms of [0, 20, 50, 100, 250, 1000]) results.push(await measure(ms));

const name = ({ broadcastMs: ms }) => (ms ? `${ms} ms` : 'no pause');
const bold = (r, text) => (r.broadcastMs === CHOSEN ? `**${text}**` : text);
const text = table(
  ['Pause between updates', 'A vote appears after (typical)', 'Slowest', 'Messages for 300 votes'],
  results.map((r) =>
    [name(r), `${Math.round(r.typical)} ms`, `${Math.round(r.slowest)} ms`, r.messages.toLocaleString('en')].map((cell) => bold(r, cell)),
  ),
);
console.log(text);
writeBlock('docs/EXPERIMENTS.md', 'interval', text);

// ---- The picture -----------------------------------------------------------

const esc = (s) => s.replace('&', '&amp;');
function panel(x, title, unit, colour, value) {
  const max = Math.max(...results.map(value));
  const rows = results.map((r, i) => {
    const y = 118 + i * 44;
    const width = Math.max(3, (value(r) / max) * 330);
    const mine = r.broadcastMs === CHOSEN;
    return `<text x="${x + 78}" y="${y + 17}" font-size="15" fill="#334155" text-anchor="end" font-weight="${mine ? 700 : 400}">${name(r)}</text>
<rect x="${x + 90}" y="${y}" width="${width.toFixed(1)}" height="24" rx="4" fill="${colour}" opacity="${mine ? 1 : 0.45}"/>
<text x="${x + 98 + width}" y="${y + 17}" font-size="15" fill="#0F172A" font-weight="${mine ? 700 : 400}">${Math.round(value(r)).toLocaleString('en')}${unit}</text>`;
  });
  return `<text x="${x}" y="88" font-size="17" font-weight="700" fill="${colour}">${esc(title)}</text>\n${rows.join('\n')}`;
}
writeFileSync(
  new URL('../docs/diagrams/update-interval.svg', import.meta.url),
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1100 420" font-family="Segoe UI, Helvetica, Arial, sans-serif" role="img" aria-labelledby="t">
<title id="t">Shorter pauses show a vote sooner but need more messages. 100 milliseconds is the chosen pause.</title>
<rect width="1100" height="420" rx="20" fill="#F8FAFC" stroke="#CBD5E1"/>
<text x="40" y="46" font-size="20" font-weight="700" fill="#0F172A">How long should the server wait between two updates?</text>
${panel(40, 'A vote appears after (typical)', ' ms', '#6D28D9', (r) => r.typical)}
${panel(575, 'Messages for 300 votes', '', '#C2410C', (r) => r.messages)}
<text x="40" y="402" font-size="14" fill="#475569">Bold: the pause this app uses. 300 simulated voters within three seconds, server and voters on one computer.</text>
</svg>
`,
);
process.exit(0);
