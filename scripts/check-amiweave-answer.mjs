// Default: validate the checked-in observations. --refresh: fetch public sources and replace them on success.
import assert from 'node:assert/strict';
import { createHash, randomUUID } from 'node:crypto';
import { readFile, rename, rm, writeFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';

const snapshot = new URL('../src/amiweave-answer-check.json', import.meta.url);
const guide = 'https://amiweave.com/guides/mid-autumn-festival-activities';
const fragment = 'mid-autumn-2027-date';
const question = 'When is the Mid-Autumn Festival in 2027?';
const expectedDate = '2027-09-15';
const expectedSources = [
  'https://www.edb.gov.hk/attachment/en/curriculum-development/kla/eng-edu/Chi_Fest/Mid-AutumnFestival/TimeToThinkA.html',
  'https://www.hko.gov.hk/en/gts/time/calendar/pdf/files/2027e.pdf'
];

const normalize = text => text.replace(/\s+/gu, ' ').trim();
const digest = text => createHash('sha256').update(normalize(text), 'utf8').digest('hex');

function evidence(url, observed) {
  const text = normalize(observed.answer);
  // Match the actual year and date in the answer, independently of dates printed in the heading or source list.
  const date = /\b(?:January|February|March|April|May|June|July|August|September|October|November|December) \d{1,2}, \d{4}\b/u.exec(text);
  assert.ok(date, 'Could not read a calendar date from the answer');
  return {
    url, answerUrl: observed.answerUrl, question: normalize(observed.question),
    answerDate: new Date(date[0] + ' 00:00:00 GMT').toISOString().slice(0, 10),
    answerSha256: digest(text), citations: observed.citations
  };
}

export function validateSnapshot(record) {
  assert.match(record.checkedOn, /^\d{4}-\d{2}-\d{2}$/);
  assert.equal(new Date(record.checkedOn + 'T00:00:00Z').toISOString().slice(0, 10), record.checkedOn);
  assert.equal(record.html.url, guide);
  assert.equal(record.markdown.url, guide + '.md');
  for (const format of [record.html, record.markdown]) {
    assert.equal(format.question, question);
    assert.equal(format.answerUrl, guide + '#' + fragment);
    assert.equal(format.answerDate, expectedDate);
    assert.equal(format.answerSha256, digest(record.answerText));
  }
  assert.ok(record.answerText.includes('September 15, 2027'));
  assert.equal(record.jsonLd.type, 'WebPageElement');
  assert.equal(record.jsonLd.name, question);
  assert.equal(record.jsonLd.id, record.html.answerUrl);
  for (const format of [record.html, record.markdown, record.jsonLd]) {
    assert.deepEqual([...format.citations].sort(), [...expectedSources].sort(),
      'The two sources must belong to this answer in every representation');
  }
}

function readMarkdown(markdown) {
  const lines = markdown.replace(/\r\n/g, '\n').split('\n');
  const headings = lines.flatMap((line, index) => line.trim() === '### ' + question ? [index] : []);
  assert.equal(headings.length, 1, 'Expected exactly one matching Markdown question');
  const section = lines.slice(headings[0] + 1);
  const nextHeading = section.findIndex(line => /^#{1,3}\s/u.test(line));
  const body = nextHeading < 0 ? section : section.slice(0, nextHeading);
  const sourceLinks = body.flatMap(line => {
    const matched = /^- \[[^\]]+\]\((https?:\/\/[^)]+)\)\s*$/u.exec(line);
    return matched ? [matched[1]] : [];
  });
  const startOfSources = body.findIndex(line => line.startsWith('- ['));
  assert.ok(startOfSources > 0, 'Markdown answer must lead into a list of sources');
  const linksBack = body.flatMap(line => {
    const matched = /^\[Link to this answer\]\((https?:\/\/[^)]+)\)\s*$/u.exec(line);
    return matched ? [matched[1]] : [];
  });
  assert.equal(linksBack.length, 1, 'Expected one link back to the HTML answer');
  return { question: lines[headings[0]].slice(4).trim(), answerUrl: linksBack[0],
    answer: body.slice(0, startOfSources).join('\n'), citations: sourceLinks };
}

async function refresh() {
  const { chromium } = await import('playwright-core');
  const browser = await chromium.launch({ channel: process.env.PORTFOLIO_BROWSER_CHANNEL || 'chrome' });
  try {
    const page = await browser.newPage({ javaScriptEnabled: false, serviceWorkers: 'block' });
    await page.route('**/*', route => route.request().isNavigationRequest() && route.request().url() === guide
      ? route.continue() : route.abort());
    const response = await page.goto(guide, { waitUntil: 'domcontentloaded' });
    assert.equal(response?.status(), 200, 'Guide must return HTTP 200');
    assert.match(response.headers()['content-type'] || '', /^text\/html\b/i);
    const observed = await page.evaluate(({ fragment, guide }) => {
      const section = document.getElementById(fragment);
      const heading = section?.querySelector('h3 a');
      const paragraph = section?.querySelector('.guide-answer-text');
      if (!heading || !paragraph) throw new Error('Missing source question or answer');
      const allNodes = [...document.querySelectorAll('script[type="application/ld+json"]')].flatMap(script => {
        const data = JSON.parse(script.textContent);
        return data['@graph'] ?? data;
      });
      const answerNodes = allNodes.filter(node => node['@type'] === 'Article')
        .flatMap(node => node.hasPart ?? [])
        .filter(part => part['@id'] === guide + '#' + fragment);
      if (answerNodes.length !== 1) throw new Error('Expected one matching Article.hasPart entry');
      const part = answerNodes[0];
      return {
        canonical: document.querySelector('link[rel="canonical"]')?.href,
        alternate: document.querySelector('link[rel~="alternate"][type="text/markdown"]')?.href,
        html: { question: heading.textContent, answer: paragraph.textContent, answerUrl: heading.href,
          citations: [...section.querySelectorAll('.guide-answer-sources a')].map(a => a.href) },
        jsonLd: { type: part['@type'], id: part['@id'], name: part.name, citations: part.citation }
      };
    }, { fragment, guide });
    assert.equal(observed.canonical, guide);
    assert.equal(observed.alternate, guide + '.md', 'Verify the Markdown alternate advertised in HTML');
    const md = await page.request.get(observed.alternate, { timeout: 25000, maxRedirects: 0 });
    assert.equal(md.status(), 200, 'Markdown alternate must return HTTP 200');
    assert.match(md.headers()['content-type'] || '', /^text\/markdown\b/i);
    const record = {
      checkedOn: new Intl.DateTimeFormat('en-CA', {
        timeZone: 'Asia/Shanghai', year: 'numeric', month: '2-digit', day: '2-digit'
      }).format(new Date()),
      answerText: normalize(observed.html.answer),
      html: evidence(guide, observed.html),
      markdown: evidence(md.url(), readMarkdown(await md.text())),
      jsonLd: observed.jsonLd
    };
    validateSnapshot(record);
    const temporary = new URL(snapshot.href + '.' + randomUUID() + '.tmp');
    try {
      await writeFile(temporary, JSON.stringify(record, null, 2) + '\n', 'utf8');
      await rename(temporary, snapshot);
    } finally {
      await rm(temporary, { force: true });
    }
  } finally {
    await browser.close();
  }
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  const args = process.argv.slice(2);
  if (args.length === 1 && args[0] === '--refresh') {
    await refresh();
    console.log('Updated the answer evidence from both public representations.');
  } else if (args.length === 0) {
    validateSnapshot(JSON.parse(await readFile(snapshot, 'utf8')));
    console.log('Verified the saved Amiweave answer, deep link and citations across three representations.');
  } else {
    throw new Error('Usage: node scripts/check-amiweave-answer.mjs [--refresh]');
  }
}
