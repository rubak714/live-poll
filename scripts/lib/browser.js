import { chromium } from 'playwright-core';

/** Opens the Chrome that is already installed. CHROME_PATH can name another one. */
export const openChrome = () =>
  chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : { channel: 'chrome' });

export const PHONE = { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true };
export const BIG_SCREEN = { viewport: { width: 1440, height: 860 } };
