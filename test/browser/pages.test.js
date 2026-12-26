// The real pages in a real Chrome. Run with: npm run test:browser
import assert from 'node:assert/strict';
import { after, afterEach, before, test } from 'node:test';
import { BIG_SCREEN, openChrome, PHONE } from '../../scripts/lib/browser.js';
import { createPoll } from '../../scripts/lib/room.js';
import { createApp } from '../../src/app.js';
import { openStore } from '../../src/store.js';

let app;
let browser;
let url;
const store = openStore(':memory:');

before(async () => {
  app = createApp({ store, createLimit: { max: 1000, windowMs: 60_000 } });
  await new Promise((resolve) => app.server.listen(0, '127.0.0.1', resolve));
  url = `http://127.0.0.1:${app.server.address().port}`;
  browser = await openChrome();
});
afterEach(() => Promise.all(browser.contexts().map((context) => context.close())));
after(async () => {
  await browser.close();
  await app.stop();
  store.close();
});

/** A separate person: own cookies, own storage. */
async function open(path, device = PHONE) {
  const page = await (await browser.newContext(device)).newPage();
  page.setDefaultTimeout(5000);
  await page.goto(url + path);
  return page;
}
const answer = (page, text) => page.locator('.choice', { hasText: text });

test('make a poll, vote on a phone, see it on the big screen', async () => {
  const host = await open('/', BIG_SCREEN);
  await host.fill('#question', 'Tea or coffee?');
  await host.getByLabel('Answer 1', { exact: true }).fill('Tea');
  await host.getByLabel('Answer 2', { exact: true }).fill('Coffee');
  await host.click('#create .button');
  await host.waitForURL(/\/live$/);

  const phone = await open(new URL(host.url()).pathname.replace('/live', ''));
  await answer(phone, 'Coffee').click();
  await phone.getByText('Your vote is in').waitFor();
  await host.getByText('1 vote, Coffee is ahead').waitFor();
});

test('the phone hides the results until it has voted', async () => {
  const { code } = await createPoll(url);
  const phone = await open(`/p/${code}`);
  await answer(phone, 'A').waitFor();
  assert.equal(await phone.isVisible('#results'), false);
  await answer(phone, 'A').click();
  await phone.locator('#results').waitFor();
});

test('a reload keeps the vote', async () => {
  const { code } = await createPoll(url);
  const phone = await open(`/p/${code}`);
  await answer(phone, 'B').click();
  await phone.getByText('Your vote is in').waitFor();
  await phone.reload();
  await phone.locator('.choice[aria-pressed="true"]', { hasText: 'B' }).waitFor();
});

test('text from a poll is shown as text, never run as code', async () => {
  const attack = '<img src=x onerror="window.hacked=1">';
  const { code } = await createPoll(url, { question: attack, options: [attack, 'Harmless'] });
  for (const path of [`/p/${code}`, `/p/${code}/live`]) {
    const page = await open(path);
    await page.getByRole('heading', { name: attack }).waitFor();
    assert.equal(await page.evaluate(() => window.hacked), undefined);
  }
});
