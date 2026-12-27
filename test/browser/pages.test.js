// The real pages in a real browser. Run with: npm run test:browser
// BROWSER=firefox or BROWSER=webkit (Safari's engine) chooses another one.
import assert from 'node:assert/strict';
import { after, afterEach, before, test } from 'node:test';
import axe from 'axe-core';
import { BIG_SCREEN, openBrowser, PHONE } from '../../scripts/lib/browser.js';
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
  browser = await openBrowser(process.env.BROWSER);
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

/** Makes the poll in this browser, so it has the host controls. */
async function openAsHost(prepare = () => {}) {
  const { code, hostToken } = await createPoll(url);
  const page = await (await browser.newContext(BIG_SCREEN)).newPage();
  page.setDefaultTimeout(5000);
  await page.addInitScript(([key, token]) => localStorage.setItem(key, token), [`live-poll:host:${code}`, hostToken]);
  await prepare(page);
  await page.goto(`${url}/p/${code}/live`);
  return { page, code };
}

test('only the host sees the controls, and they work', async () => {
  const { page: host, code } = await openAsHost();
  const guest = await open(`/p/${code}/live`, BIG_SCREEN);
  const phone = await open(`/p/${code}`);
  await answer(phone, 'A').click();
  await host.getByText('1 vote, A is ahead').waitFor();
  assert.equal(await guest.isVisible('#host'), false);

  await host.click('text=Close voting');
  await phone.getByText('Voting is closed.').waitFor();
  await host.click('text=Reopen voting');
  await host.click('#reset');
  await host.click('dialog >> text=Keep votes');
  await host.getByText('1 vote, A is ahead').waitFor();
  await host.click('#reset');
  await host.click('dialog >> .danger');
  await phone.getByText('Tap an answer to vote').waitFor();
});

test('the host controls appear even when the share link fails to load', async () => {
  const { page } = await openAsHost((p) => p.route('**/share', (route) => route.abort()));
  await page.getByRole('button', { name: 'Close voting' }).waitFor();
});

/** Checks a page with axe, the accessibility checker, in light and dark mode. */
async function accessible(page, name) {
  await page.evaluate(axe.source);
  for (const colorScheme of ['light', 'dark']) {
    await page.emulateMedia({ colorScheme, reducedMotion: 'reduce' });
    const { violations } = await page.evaluate(() => window.axe.run());
    const found = violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(', ')}`);
    assert.deepEqual(found, [], `${name}, ${colorScheme}`);
  }
}

test('every page passes the accessibility check, light and dark', async () => {
  const { page: host, code } = await openAsHost();
  const phone = await open(`/p/${code}`);
  await answer(phone, 'A').waitFor();
  await accessible(phone, 'before voting');
  await answer(phone, 'A').click();
  await host.getByText('1 vote, A is ahead').waitFor();
  await accessible(phone, 'after voting');
  await accessible(host, 'big screen');
  await accessible(await open('/'), 'home');
  await accessible(await open('/p/AAAAA'), 'missing poll');
});
