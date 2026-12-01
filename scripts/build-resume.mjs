import { mkdir, rename, rm, writeFile } from 'node:fs/promises';
import { dirname, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { randomUUID } from 'node:crypto';
import { chromium } from 'playwright-core';
import { renderResumePage } from './render-resume-page.mjs';
import { renderResumeText } from './render-resume-text.mjs';

const dist = fileURLToPath(new URL('../dist/', import.meta.url));
const origin = 'http://127.0.0.1';
const output = resolve(dist, 'assets/erick-zhang-resume.pdf');
const temporary = resolve(dirname(output), '.resume-' + randomUUID() + '.pdf');
const readerOutput = resolve(dist, 'resume/index.html');
const readerTemporary = readerOutput + '.' + randomUUID() + '.tmp';
const textOutput = resolve(dist, 'assets/erick-zhang-resume.txt');
const textTemporary = textOutput + '.' + randomUUID() + '.tmp';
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
  const html = await renderResumePage(page);
  const plainText = await renderResumeText(page, html);
  await mkdir(dirname(readerOutput), { recursive: true });
  await writeFile(readerTemporary, html, 'utf8');
  await writeFile(textTemporary, plainText, 'utf8');
  await page.pdf({ path: temporary, preferCSSPageSize: true, printBackground: true, tagged: true });
  await rename(temporary, output);
  await rename(readerTemporary, readerOutput);
  await rename(textTemporary, textOutput);
  console.log('Generated ' + [readerOutput, output, textOutput].join(', '));
} finally {
  await browser.close();
  await Promise.all([temporary, readerTemporary, textTemporary].map(path => rm(path, { force: true })));
}
