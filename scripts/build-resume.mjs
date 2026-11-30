import { rename, rm } from 'node:fs/promises';
import { dirname, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { randomUUID } from 'node:crypto';
import { chromium } from 'playwright-core';

const dist = fileURLToPath(new URL('../dist/', import.meta.url));
const origin = 'http://127.0.0.1';
const output = resolve(dist, 'assets/erick-zhang-resume.pdf');
const temporary = resolve(dirname(output), '.resume-' + randomUUID() + '.pdf');
const browser = await chromium.launch({ channel: process.env.PORTFOLIO_BROWSER_CHANNEL || 'chrome' });
try {
  const page = await browser.newPage({ javaScriptEnabled: false, reducedMotion: 'reduce', serviceWorkers: 'block' });
  // A distinct document origin keeps absolute portfolio URLs external in the PDF.
  // Fulfill every request locally, including fonts and print styles.
  await page.route('**/*', async route => {
    const url = new URL(route.request().url());
    if (url.origin !== origin) return route.abort();
    const path = resolve(dist, '.' + decodeURIComponent(url.pathname === '/' ? '/index.html' : url.pathname));
    if (!path.startsWith(resolve(dist) + sep)) return route.abort();
    await route.fulfill({ path });
  });
  await page.emulateMedia({ media: 'print' });
  await page.goto(origin + '/');
  await page.evaluate(() => document.fonts.ready);
  await page.pdf({ path: temporary, preferCSSPageSize: true, printBackground: true, tagged: true });
  await rename(temporary, output);
  console.log('Generated ' + output);
} finally {
  await browser.close();
  await rm(temporary, { force: true });
}
