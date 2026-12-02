import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const publicOrigin = 'https://erick-huazi.github.io';
const projects = ['hyaloria', 'jmsai'];

async function follow(link, page, destination) {
  assert.ok(await link.isVisible(), 'Entry is visible: ' + destination);
  assert.equal(await link.evaluate(a => a.href), destination);
  await link.press('Enter');
  await page.waitForURL(destination);
}

async function readCard(card) {
  return card.evaluate(el => {
    const required = selector => el.querySelector(selector);
    const img = required('.case-product-preview img');
    const date = required('.case-image-label time');
    return {
      title: required('h3').textContent.trim(),
      role: required('.live-badge').textContent.trim(),
      contribution: required('.resume-project-role dd').textContent.trim(),
      product: required('.case-footer a.btn').href,
      imagePath: new URL(required('[data-open-project-viewer]').href).pathname,
      width: Number(img.getAttribute('width')),
      height: Number(img.getAttribute('height')),
      date: date.dateTime,
      dateLabel: date.textContent.trim()
    };
  });
}

async function checkScreenshot(page, card) {
  const figure = page.locator('main #evidence figure');
  const date = figure.locator('figcaption time');
  assert.equal(await date.getAttribute('datetime'), card.date);
  assert.equal((await date.innerText()).trim(), card.dateLabel);
  const preview = figure.locator('img');
  assert.ok((await preview.getAttribute('alt'))?.trim(), 'Provide a description of the real interface');
  await preview.scrollIntoViewIfNeeded();
  await preview.evaluate(image => image.decode());
  assert.ok(await preview.evaluate(image => image.naturalWidth > 0 && image.naturalHeight > 0));
  const original = figure.locator('a').filter({ has: page.locator('img') });
  const url = new URL(await original.getAttribute('href'), page.url());
  assert.equal(url.origin, new URL(page.url()).origin);
  assert.equal(url.pathname, card.imagePath);

  // Some local static servers send WebP as a download. Validate the actual bytes
  // and decode the full-size URL without relying on a top-level image document.
  const response = await page.request.get(url.href);
  assert.equal(response.status(), 200);
  const bytes = await response.body();
  assert.equal(bytes.toString('ascii', 0, 4), 'RIFF');
  assert.equal(bytes.toString('ascii', 8, 12), 'WEBP');
  const size = await page.evaluate(async href => {
    const img = new Image();
    img.src = href;
    await img.decode();
    return [img.naturalWidth, img.naturalHeight];
  }, url.href);
  assert.deepEqual(size, [card.width, card.height]);
}

async function checkCaseContent(page, slug, card) {
  const h1 = page.getByRole('heading', { level: 1 });
  assert.equal(await h1.count(), 1);
  assert.equal((await h1.innerText()).trim(), card.title);
  assert.equal(await page.locator('link[rel="canonical"]').getAttribute('href'), publicOrigin + '/cases/' + slug + '/');
  assert.ok((await page.locator('main').innerText()).includes(card.role));
  assert.ok((await page.locator('main #responsibility').innerText()).includes(card.contribution));
  const steps = page.locator('main #implementation ol > li');
  assert.equal(await steps.count(), 3);
  for (const step of await steps.all()) {
    assert.ok(await step.isVisible());
    assert.ok((await step.innerText()).trim().length > 0);
  }
  assert.ok(await page.locator('a[href="' + card.product + '"]').first().isVisible());
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth),
    'The case should fit the viewport without horizontal scrolling');
  await checkScreenshot(page, card);
}

async function checkCoordination(page, slug, caseUrl) {
  const section = page.locator('#coordination');
  if (slug !== 'jmsai') {
    assert.equal(await section.count(), 0);
    return;
  }
  const records = JSON.parse(await readFile(new URL('../src/engineering-cases.json', import.meta.url), 'utf8'));
  const proposal = records.find(record => record.slug === slug).coordination;
  const destination = caseUrl + '#coordination';
  await follow(page.locator('nav a[href="#coordination"]'), page, destination);
  await page.reload();
  const heading = section.getByRole('heading', { level: 2 });
  assert.equal((await heading.innerText()).trim(), proposal.heading);
  assert.ok(await heading.evaluate(el => {
    const box = el.getBoundingClientRect();
    return box.top >= 0 && box.top < innerHeight;
  }), 'The shared fragment should reveal the coordination section after reload');
  const intro = await section.locator('.coordination-intro').innerText();
  assert.equal(intro.trim(), proposal.intro);
  assert.match(intro, /拟定|建议|设想/, 'Distinguish the proposed solution from confirmed delivery');
  const issues = section.locator('ol.issues > li');
  assert.equal(proposal.issues.length, 3);
  assert.equal(await issues.count(), proposal.issues.length);
  for (const [index, expected] of proposal.issues.entries()) {
    const issue = issues.nth(index);
    assert.equal((await issue.getByRole('heading', { level: 3 }).innerText()).trim(), expected.problem);
    assert.deepEqual(await issue.locator('dd').allTextContents(), [expected.solution, expected.check]);
  }
  const example = section.locator('.coordination-example');
  assert.equal((await example.getByRole('heading', { level: 3 }).innerText()).trim(), proposal.example.title);
  const text = await example.locator('p').innerText();
  assert.equal(text.trim(), proposal.example.text);
  assert.match(text, /4\/6.*过期\s*1.*超时\s*1.*6\/6/);
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth));
}

export async function checkEngineeringCases(page, origin, auditRegion) {
  const context = await page.context().browser().newContext({
    viewport: page.viewportSize(), javaScriptEnabled: false, reducedMotion: 'reduce', serviceWorkers: 'block'
  });
  try {
    await context.route('**/*', route => new URL(route.request().url()).origin === origin.origin
      ? route.continue() : route.abort());
    const visitor = await context.newPage();
    visitor.setDefaultTimeout(7000);
    for (const slug of projects) {
      const id = 'project-' + slug;
      const detailPath = '/cases/' + slug + '/';
      const caseUrl = new URL(detailPath, origin).href;
      const readerUrl = new URL('/resume/#' + id, origin).href;
      const entrySelector = 'a[href*="cases/' + slug + '/"]';
      await visitor.goto(new URL('/#' + id, origin).href);
      const card = visitor.locator('#' + id);
      const facts = await readCard(card);
      await follow(card.locator(entrySelector), visitor, caseUrl);
      await checkCaseContent(visitor, slug, facts);
      await checkCoordination(visitor, slug, caseUrl);

      const resume = visitor.locator('a[href*="resume/#' + id + '"]').first();
      await follow(resume, visitor, readerUrl);
      assert.equal((await visitor.locator('li:target h3').innerText()).trim(), facts.title);
      await follow(visitor.locator('li:target').locator(entrySelector), visitor, caseUrl);
      await visitor.goBack();
      await visitor.waitForURL(readerUrl);
    }
  } finally {
    await context.close();
  }

  for (const slug of projects) {
    await page.goto(new URL('/cases/' + slug + '/', origin).href);
    await auditRegion(page, 'html');
  }
}
