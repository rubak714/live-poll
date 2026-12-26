// Fills a poll with simulated voters, to see the app without a full room.
// Usage: npm run demo -- [voters=60]   Then open the address it prints.
import { createPoll, openScreens, sleep, startServer } from './lib/room.js';

const voters = Number(process.argv[2] ?? 60);
const server = await startServer({ port: Number(process.env.PORT ?? 3000) });
const { code } = await createPoll(server.url, {
  question: 'What should our next team event be?',
  options: ['Escape room', 'Cooking class', 'Hiking day with a picnic at the lake', 'Board game night'],
});
console.log(`Open http://localhost:${process.env.PORT ?? 3000}/p/${code}/live`);
console.log('All voters are simulated. Stop with Ctrl+C.');

const screens = await openScreens(server.url, code, voters);
const favourites = [0, 0, 0, 1, 1, 2, 2, 2, 2, 3]; // a clear winner looks better than a tie
for (const screen of screens) {
  await sleep(100 + Math.random() * 500);
  screen.vote(favourites[Math.floor(Math.random() * favourites.length)]);
}
console.log(`${voters} simulated votes sent. The poll stays open until you stop this.`);
process.once('SIGINT', async () => {
  await server.stop();
  process.exit(0);
});
