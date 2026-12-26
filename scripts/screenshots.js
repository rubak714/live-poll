// Takes the pictures for the README from a poll with simulated voters.
// Usage: npm run screenshots
import { mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { BIG_SCREEN, openChrome, PHONE } from './lib/browser.js';
import { createPoll, openScreens, sleep, startServer } from './lib/room.js';

const folder = fileURLToPath(new URL('../docs/screenshots/', import.meta.url));
mkdirSync(folder, { recursive: true });

const server = await startServer({ port: 3998 });
const { code, hostToken } = await createPoll(server.url, {
  question: 'What should our next team event be?',
  options: ['Escape room', 'Cooking class', 'Hiking day with a picnic at the lake', 'Board game night'],
});
const browser = await openChrome();

async function open(path, device) {
  const page = await (await browser.newContext(device)).newPage();
  await page.addInitScript(([key, token]) => localStorage.setItem(key, token), [`live-poll:host:${code}`, hostToken]);
  await page.goto(server.url + path);
  return page;
}
const shoot = async (page, name) => {
  await sleep(700); // let the bars finish moving
  await page.screenshot({ path: `${folder}${name}.png` });
  console.log(`docs/screenshots/${name}.png`);
};

const home = await open('/', BIG_SCREEN);
await home.fill('#question', 'What should our next team event be?');
await shoot(home, 'home');

const live = await open(`/p/${code}/live`, BIG_SCREEN);
const phone = await open(`/p/${code}`, PHONE);
await phone.locator('.choice').first().waitFor();
await shoot(phone, 'phone-before');

const people = await openScreens(server.url, code, 39);
await Promise.all(people.map((p, i) => p.vote([0, 0, 0, 1, 1, 2, 2, 2, 2, 3][i % 10])));
await phone.locator('.choice').nth(2).click();
await shoot(live, 'big-screen');
await phone.setViewportSize({ width: 390, height: 1000 });
await shoot(phone, 'phone-after');

await live.emulateMedia({ colorScheme: 'dark' });
await shoot(live, 'big-screen-dark');
await live.click('text=Close voting');
await live.emulateMedia({ colorScheme: 'light' });
await shoot(live, 'closed');

await browser.close();
people.forEach((p) => p.socket.disconnect());
await server.stop();
process.exit(0);
