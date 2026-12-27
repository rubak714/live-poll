import * as playwright from 'playwright-core';

/** Opens the Chrome that is already installed. CHROME_PATH can name another one. */
export const openChrome = () =>
  playwright.chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : { channel: 'chrome' });

/** The engines of Firefox and Safari come from: npx playwright-core install firefox webkit */
export const openBrowser = (name = 'chrome') => (name === 'chrome' ? openChrome() : playwright[name].launch());

export const PHONE = { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true };
export const BIG_SCREEN = { viewport: { width: 1440, height: 860 } };
