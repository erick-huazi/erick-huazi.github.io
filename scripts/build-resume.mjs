import { mkdir, readFile, rename, rm, writeFile } from 'node:fs/promises';
import { dirname, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { randomUUID } from 'node:crypto';
import { chromium } from 'playwright-core';
import { renderResumePage } from './render-resume-page.mjs';
import { renderEngineeringCases } from './render-engineering-case.mjs';
import { renderResumeText } from './render-resume-text.mjs';
import { evaluateReviews } from './worldcup-evaluation.mjs';
import { evaluateProbabilities } from './worldcup-probability.mjs';
import { validateSnapshot } from './check-amiweave-answer.mjs';

const dist = fileURLToPath(new URL('../dist/', import.meta.url));
const origin = 'http://127.0.0.1';
const output = resolve(dist, 'assets/erick-zhang-resume.pdf');
const caseData = JSON.parse(await readFile(new URL('../src/engineering-cases.json', import.meta.url), 'utf8'));
const answerFile = await readFile(new URL('../src/amiweave-answer-check.json', import.meta.url), 'utf8');
const answerSnapshot = JSON.parse(answerFile);
validateSnapshot(answerSnapshot);
const { searchEvidence } = caseData.find(item => item.slug === 'amiweave');
if (answerSnapshot.html.answerDate !== searchEvidence.geo.date || answerSnapshot.html.question !== searchEvidence.geo.question) {
  throw new Error('Amiweave case text and the verified source answer differ');
}
searchEvidence.snapshot = answerSnapshot;
const reviewSource = JSON.parse(await readFile(new URL('../src/worldcup-reviews.json', import.meta.url), 'utf8'));
const reviewReport = evaluateReviews(reviewSource);
const forecast = caseData.find(item => item.slug === 'worldcup');
const probabilityCsv = await readFile(new URL('../src/worldcup-probability.csv', import.meta.url), 'utf8');
forecast.evaluation.probability = evaluateProbabilities(probabilityCsv);
if (forecast.evaluation.rawSource.url !== forecast.evaluation.probability.source) throw new Error('World Cup probability source mismatch');
forecast.evaluation.totals = reviewReport.totals;
forecast.evaluation.checked = reviewSource.checked;
if (forecast.evaluation.source.url !== reviewSource.source) throw new Error('World Cup review index mismatch');
const slugs = caseData.map(item => item.slug);
if (new Set(slugs).size !== slugs.length || !slugs.every(slug => /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug))) {
  throw new Error('Engineering case slugs must be unique URL segments');
}
const pending = [];
async function stage(destination, write) {
  await mkdir(dirname(destination), { recursive: true });
  const temporary = destination + '.' + randomUUID() + '.tmp';
  pending.push({ temporary, destination });
  await write(temporary);
}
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
  const casePages = await renderEngineeringCases(page, caseData);
  for (const { slug, html: caseHtml } of casePages) {
    await stage(resolve(dist, 'cases', slug, 'index.html'), file => writeFile(file, caseHtml, 'utf8'));
  }
  await stage(resolve(dist, 'assets/worldcup-reviews.csv'), file => writeFile(file, reviewReport.csv, 'utf8'));
  await stage(resolve(dist, '.' + forecast.evaluation.probability.download), file => writeFile(file, probabilityCsv, 'utf8'));
  await stage(resolve(dist, 'assets/amiweave-answer-check.json'), file => writeFile(file, answerFile, 'utf8'));
  await stage(resolve(dist, 'resume/index.html'), file => writeFile(file, html, 'utf8'));
  await stage(resolve(dist, 'assets/erick-zhang-resume.txt'), file => writeFile(file, plainText, 'utf8'));
  await stage(output, file => page.pdf({ path: file, preferCSSPageSize: true, printBackground: true, tagged: true }));
  for (const { temporary, destination } of pending) await rename(temporary, destination);
  console.log('Generated ' + pending.map(item => item.destination).join(', '));
} finally {
  await browser.close();
  await Promise.all(pending.map(item => rm(item.temporary, { force: true })));
}
