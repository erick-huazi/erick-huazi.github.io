import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { evaluateProbabilities } from './worldcup-probability.mjs';

const publicOrigin = 'https://erick-huazi.github.io';
const projects = ['hyaloria', 'hyaloria-playground', 'amiweave', 'jmsai', 'worldcup', 'astrrot'];

async function follow(link, page, destination) {
  assert.ok(await link.isVisible(), 'Entry is visible: ' + destination);
  assert.equal(await link.evaluate(a => a.href), destination);
  await link.press('Enter');
  await page.waitForURL(destination);
}

async function readCard(card, slug) {
  return card.evaluate((el, slug) => {
    const required = selector => el.querySelector(selector);
    const img = required('.case-product-preview img');
    const facts = {
      title: required('h3').textContent.trim(),
      role: required('.live-badge').textContent.trim(),
      contribution: required('.resume-project-role dd').textContent.trim(),
      width: Number(img.getAttribute('width')),
      height: Number(img.getAttribute('height'))
    };
    if (slug === 'astrrot') return { ...facts, imagePath: new URL(img.src).pathname };
    const date = required('.case-image-label time');
    return {
      ...facts,
      product: required('.case-footer a.btn').href,
      imagePath: new URL(required('[data-open-project-viewer]').href).pathname,
      date: date.dateTime,
      dateLabel: date.textContent.trim()
    };
  }, slug);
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
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth),
    'The case should fit the viewport without horizontal scrolling');
  if (slug !== 'astrrot') {
    assert.ok(await page.locator('a[href="' + card.product + '"]').first().isVisible());
    await checkScreenshot(page, card);
  }
}

async function checkAstrrotWalkthrough(page, caseUrl, card) {
  await follow(page.locator('nav a[href="#walkthrough"]'), page, caseUrl + '#walkthrough');
  await page.reload();
  const walkthrough = page.locator('section#walkthrough:target');
  const panels = walkthrough.locator('details');
  assert.equal(await panels.count(), 3);
  assert.deepEqual(await panels.locator('summary strong').allTextContents(), ['事实', '想法', '行动']);
  assert.match(await walkthrough.innerText(), /虚构示例/);
  assert.deepEqual(await panels.evaluateAll(items => items.map(item => item.open)), [true, false, false]);
  for (const panel of await panels.all()) {
    const summary = panel.locator(':scope > summary');
    const content = panel.locator(':scope > :not(summary)').first();
    assert.ok((await summary.innerText()).trim());
    const open = await panel.evaluate(item => item.open);
    await summary.press('Enter');
    assert.equal(await panel.evaluate(item => item.open), !open);
    assert.equal(await content.isVisible(), !open);
    await summary.press('Enter');
    assert.equal(await panel.evaluate(item => item.open), open);
    assert.equal(await content.isVisible(), open);
    assert.ok((await content.textContent()).trim(), 'Each disclosure contains a worked answer');
  }
  await follow(page.locator('nav a[href="#evidence"]'), page, caseUrl + '#evidence');
  const evidence = page.locator('#evidence:target');
  assert.match(await evidence.locator('figcaption').innerText(), /插画/);
  const picture = evidence.locator('figure img');
  assert.match(await picture.getAttribute('alt'), /插画/);
  const image = await picture.evaluate(async img => {
    await img.decode();
    return { src: img.currentSrc, width: img.naturalWidth, height: img.naturalHeight };
  });
  assert.equal(image.src, new URL(card.imagePath, caseUrl).href);
  assert.deepEqual([image.width, image.height], [card.width, card.height]);
  assert.match(await evidence.innerText(), /525/);
  assert.deepEqual(await evidence.locator('a[href]').evaluateAll(links => links.map(a => a.href)), [
    'https://astrrot.com/resources/social-rumination-after-chat/', 'https://astrrot.com/privacy/'
  ]);
  const checked = evidence.locator('time[datetime]');
  assert.match(await checked.getAttribute('datetime'), /^\d{4}-\d{2}-\d{2}$/);
  assert.ok((await checked.innerText()).trim());
  assert.deepEqual(await page.locator('main nav a[href]').evaluateAll(links =>
    links.filter(a => /(^|\.)astrrot\.com$/.test(new URL(a.href).hostname)).map(a => a.href)), [],
    'An unavailable product should not be the primary navigation action');
  const homeUrl = new URL('/#project-astrrot', caseUrl).href;
  const home = page.locator('a[href="/#project-astrrot"], a[href="../../#project-astrrot"]').first();
  await follow(home, page, homeUrl);
  assert.equal((await page.locator('#project-astrrot:target h3').innerText()).trim(), card.title);
  await page.goBack();
  await page.waitForURL(caseUrl + '#evidence');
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

async function checkReadingPrivacy(page, origin) {
  const requests = [];
  const record = request => requests.push({ url: request.url(), method: request.method() });
  page.on('request', record);
  try {
    await page.goto(new URL('/cases/astrrot/#walkthrough', origin).href);
    const example = page.locator('#walkthrough');
    assert.equal(await example.locator('form, input, textarea, [contenteditable=true]').count(), 0);
    const browserData = () => page.evaluate(() => [JSON.stringify(localStorage), JSON.stringify(sessionStorage), document.cookie]);
    const initial = await browserData();
    for (const summary of await example.locator('summary').all()) {
      await summary.press('Space');
    }
    assert.deepEqual(await browserData(), initial, 'Reading the example must not write visitor data');
    assert.ok(requests.some(({ url }) => new URL(url).pathname === '/cases/astrrot/'));
    assert.ok(requests.every(({ url, method }) => {
      const resource = new URL(url);
      return resource.origin === origin.origin && !resource.search && method === 'GET';
    }),
      'Reading should request only same-origin static assets');
  } finally {
    page.off('request', record);
  }
}

async function checkForecastEvaluation(page, caseUrl) {
  await follow(page.locator('nav a[href="#evaluation"]'), page, caseUrl + '#evaluation');
  await page.reload();
  const section = page.locator('#evaluation:target');
  assert.equal(await section.locator('.evaluation-rate').innerText(), '61.2%');
  const table = section.getByRole('table', { name: /交叉结果/ });
  const cells = await table.locator('tbody tr, tfoot tr').evaluateAll(rows =>
    rows.map(row => [...row.cells].map(cell => cell.textContent)));
  assert.deepEqual(cells, [['方向命中', '7', '56', '63'], ['方向未中', '3', '37', '40'], ['合计', '10', '93', '103']]);
  const examples = section.locator('.evaluation-examples a');
  assert.deepEqual(await examples.evaluateAll(links => links.map(a => new URL(a.href).pathname)), [
    '/blog/matches/2026-06-26-egypt-vs-iran.html', '/blog/matches/2026-07-12-argentina-vs-switzerland.html'
  ]);
  const csv = section.locator('a[download]');
  const [download] = await Promise.all([page.waitForEvent('download'), csv.press('Enter')]);
  assert.equal(download.suggestedFilename(), 'worldcup-reviews.csv');
  assert.equal(await download.failure(), null);
  assert.match(await section.locator('.evaluation-scope').innerText(), /85.*18.*NA/);
  assert.equal(await section.locator('.evaluation-scope a').getAttribute('href'), '#probability-check');
  assert.ok(await section.evaluate(el => el.scrollWidth <= el.clientWidth + 1));
}

async function checkForecastProbabilities(page) {
  const section = page.locator('#probability-check:target');
  const raw = await readFile(new URL('../src/worldcup-probability.csv', import.meta.url));
  const report = evaluateProbabilities(raw.toString('utf8'));
  const percent = value => value === null ? '—' : (value * 100).toFixed(1) + '%';
  const table = section.locator('.probability-bins');
  assert.deepEqual(await table.locator('tbody tr').evaluateAll(rows => rows.map(row =>
    Array.from(row.cells, cell => cell.textContent))), report.bins.map(bin => [
    Math.round(bin.lower * 100) + (bin.upper === 1 ? '–' : '–<') + Math.round(bin.upper * 100) + '%',
    bin.wins + ' / ' + bin.count, percent(bin.meanProbability), percent(bin.observedRate)
  ]));
  assert.equal(report.bins.length, 5);
  assert.deepEqual([report.total, report.scored, report.included], [104, 103, 85]);
  assert.match(await section.locator('.probability-scope').filter({ has: page.locator('time') }).innerText(),
    /104.*1 行缺少比分.*18 行.*85 场/);

  const middle = report.bins.find(bin => bin.lower === 0.4);
  assert.deepEqual([middle.count, middle.wins], [21, 15]);
  const details = section.locator('.probability-games');
  const summary = details.locator('summary');
  const games = details.locator('table');
  const checkWidth = async () => assert.ok(await page.evaluate(() =>
    document.documentElement.scrollWidth <= document.documentElement.clientWidth),
  'The probability comparison and its match list must fit the viewport');
  assert.ok(await games.isHidden());
  await checkWidth();
  await summary.press('Enter');
  assert.ok(await games.isVisible());
  await checkWidth();
  const rows = await games.locator('tbody tr').evaluateAll(items => items.map(row => {
    const [teams, result, probability] = row.cells;
    return [teams.querySelector('time').dateTime, teams.querySelector('span').textContent,
      result.textContent, probability.textContent];
  }));
  assert.deepEqual(rows, middle.matches.map(game => {
    const outcome = game.score1 === game.score2 ? '平' : game.score1 > game.score2 ? '胜' : '负';
    return [game.date, game.team1 + ' · ' + game.team2, game.score1 + '–' + game.score2 + ' ' + outcome,
      percent(game.probability)];
  }));
  await summary.press('Space');
  assert.ok(await games.isHidden());
  assert.ok(await summary.evaluate(el => el === document.activeElement));
  const [download] = await Promise.all([page.waitForEvent('download'), section.locator('a[download]').press('Enter')]);
  assert.equal(download.suggestedFilename(), 'worldcup-probability.csv');
  const chunks = [];
  for await (const chunk of await download.createReadStream()) chunks.push(chunk);
  assert.deepEqual(Buffer.concat(chunks), raw);
}

async function checkChatContract(page, caseUrl) {
  await page.reload();
  const section = page.locator('#chat-contract:target');
  assert.ok(await section.evaluate(el => el.getBoundingClientRect().top < innerHeight));
  assert.match(await section.innerText(), /POST \/v1\/chat\/completions/);
  assert.ok(await section.locator('a[href="https://api.hyaloria.cn/docs#chat"]').count() > 0);
  assert.ok(await section.locator('a[href^="https://github.com/openai/"]').count() > 0);
  const radios = section.getByRole('radio');
  assert.equal(await radios.count(), 2);
  const readExamples = async mode => {
    const panel = section.locator('#chat-' + mode);
    assert.ok(await panel.isVisible());
    for (const disclosure of await panel.locator('details:not([open]) > summary').all()) {
      await disclosure.press('Enter');
    }
    const request = panel.locator('[data-chat-request]');
    const response = panel.locator('[data-chat-response]');
    assert.ok(await request.isVisible() && await response.isVisible());
    return {
      request: JSON.parse(await request.innerText()),
      response: await response.innerText()
    };
  };
  const selected = section.locator('input[value="complete"]');
  assert.ok(await selected.isChecked());
  assert.ok(await section.locator('#chat-stream').isHidden());
  const complete = await readExamples('complete');
  assert.equal(complete.request.stream, false);
  assert.equal(complete.request.messages.at(-1)?.role, 'user');
  assert.ok(complete.request.model && complete.request.messages.at(-1).content);
  const choice = JSON.parse(complete.response).choices[0];
  assert.ok(choice.message.content && choice.finish_reason === 'stop');
  assert.equal(await section.locator('#chat-complete .chat-answer').textContent(), choice.message.content);

  await selected.focus();
  await page.keyboard.press('ArrowRight');
  assert.ok(await section.locator('input[value="stream"]').isChecked());
  assert.ok(await section.locator('#chat-complete').isHidden());
  const streaming = await readExamples('stream');
  assert.deepEqual(streaming.request, { ...complete.request, stream: true });
  // This teaching fixture uses one data field per event. Blank lines delimit
  // events, and the bare DONE marker is a terminal value rather than JSON.
  const events = streaming.response.trim().split(/\r?\n\s*\r?\n/).map(frame => {
    assert.match(frame, /^data: [^\r\n]+$/);
    return frame.slice(6);
  });
  assert.equal(events.pop(), '[DONE]');
  const choices = events.map(data => JSON.parse(data).choices[0]);
  assert.equal(choices[0].delta.role, 'assistant');
  assert.equal(choices.at(-1).finish_reason, 'stop');
  assert.ok(choices.slice(0, -1).every(item => item.finish_reason == null));
  const parts = choices.map(item => item.delta.content).filter(Boolean);
  assert.ok(parts.length >= 2, 'The example must demonstrate accumulation');
  assert.equal(parts.join(''), choice.message.content);
  assert.deepEqual(await section.locator('#chat-stream .chat-answer span').allTextContents(), parts);
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth));
  await page.locator('input[value="stream"]').focus();
  await page.keyboard.press('ArrowLeft');
  assert.ok(await selected.isChecked());
  assert.equal(page.url(), caseUrl + '#chat-contract');
  await page.emulateMedia({ media: 'print', reducedMotion: 'no-preference' });
  try {
    for (const answer of await section.locator('.chat-answer').all()) {
      assert.ok(await answer.isVisible());
      assert.ok(await answer.locator('span').evaluateAll(spans => spans.every(span =>
        getComputedStyle(span).opacity === '1' && getComputedStyle(span).animationName === 'none')));
    }
  } finally {
    await page.emulateMedia({ media: 'screen', reducedMotion: 'reduce' });
  }
}

async function checkPlaygroundInputs(page, caseUrl, card) {
  assert.match(await page.getByRole('link', { name: /登录/ }).getAttribute('href'), /^https:\/\/api\.hyaloria\.cn\/playground$/);
  const gateway = page.locator('a[href="/cases/hyaloria/"]').first();
  await follow(gateway, page, new URL('/cases/hyaloria/', caseUrl).href);
  await page.goBack();
  const home = page.locator('a[href="/#project-hyaloria-playground"]').first();
  await follow(home, page, new URL('/#project-hyaloria-playground', caseUrl).href);
  assert.equal((await page.locator('article:target h3').innerText()).trim(), card.title);
  await page.goBack();
  await follow(page.locator('nav a[href="#inputs"]'), page, caseUrl + '#inputs');
  await page.reload();
  const section = page.locator('#inputs:target');
  const image = section.getByRole('radio', { name: /图片/ });
  const video = section.getByRole('radio', { name: /视频/ });
  const panels = section.locator('article');
  assert.equal(await section.getByRole('radio').count(), 2);
  assert.equal(await panels.count(), 2);
  assert.match(await section.innerText(), /公开.*文档|文档.*示例/);
  const imagePanel = panels.filter({ has: page.locator('a[href="https://api.hyaloria.cn/docs#image"]') });
  const videoPanel = panels.filter({ has: page.locator('a[href="https://api.hyaloria.cn/docs#video"]') });
  assert.ok(await image.isChecked());
  assert.ok(await imagePanel.isVisible() && await videoPanel.isHidden());
  const imageRequest = JSON.parse(await imagePanel.locator('pre code').innerText());
  assert.deepEqual(imageRequest.generationConfig.imageConfig, { aspectRatio: '1:1', imageSize: '1K' });
  assert.equal(imageRequest.response_format, 'url');
  assert.match(await imagePanel.innerText(), /data\[0\]\.url/);
  await section.focus();
  await page.keyboard.press('Tab');
  assert.ok(await image.evaluate(el => el === document.activeElement), 'The selected mode is in the Tab order');
  await page.keyboard.press('ArrowRight');
  assert.ok(await video.isChecked());
  assert.ok(await video.evaluate(el => el === document.activeElement));
  assert.ok(await videoPanel.isVisible() && await imagePanel.isHidden());
  const videoRequest = JSON.parse(await videoPanel.locator('pre code').innerText());
  assert.deepEqual([videoRequest.duration, videoRequest.resolution, videoRequest.ratio], [5, '720p', '16:9']);
  const task = await videoPanel.innerText();
  assert.match(task, /\bid\b/);
  assert.match(task, /completed/);
  assert.match(task, /\/v1\/videos\/\{id\}\/content/);
  await follow(videoPanel.locator('a[href="#task-recovery"]'), page, caseUrl + '#task-recovery');
  await page.goBack();
  await page.waitForURL(caseUrl + '#inputs');
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth),
    'Long endpoint names and sample requests must fit the page');
  await page.emulateMedia({ media: 'print' });
  try {
    assert.ok(await imagePanel.isVisible() && await videoPanel.isVisible(), 'Print both request examples');
  } finally {
    await page.emulateMedia({ media: 'screen' });
  }
  await video.press('ArrowLeft');
  assert.ok(await image.isChecked() && await imagePanel.isVisible() && await videoPanel.isHidden());
}

async function checkVideoRecovery(page) {
  const section = page.locator('#task-recovery:target');
  assert.ok(await section.getByRole('heading', { level: 2 }).isVisible());
  assert.ok(await section.evaluate(el => {
    const { top, bottom } = el.getBoundingClientRect();
    return top < innerHeight && bottom > 0;
  }), 'The shared fragment must bring the receipt and decisions into view');
  const id = (await section.locator('code[data-task-id]').innerText()).trim();
  const poll = 'GET /v1/videos/' + id;
  assert.equal((await section.locator('[data-poll-path]').innerText()).trim(), poll);
  assert.match(await section.locator('.recovery-boundary').innerText(), /编号.*核对.*受理/);
  for (const fragment of ['video', 'errors']) {
    assert.ok(await section.locator('a[href="https://api.hyaloria.cn/docs#' + fragment + '"]').isVisible());
  }
  const decisions = section.locator('details[data-recovery-state]');
  const cases = [
    ['active', ['queued', 'in_progress'], [poll]],
    ['completed', ['completed'], [poll + '/content']],
    ['failed', ['failed'], []],
    ['backoff', ['429', '5xx'], [poll]]
  ];
  assert.equal(await decisions.count(), cases.length);
  for (const [state, statuses, nextRequests] of cases) {
    const decision = section.locator('details[data-recovery-state="' + state + '"]');
    const summary = decision.locator('summary');
    for (const status of statuses) {
      assert.ok((await summary.innerText()).toLowerCase().includes(status), state + ' shows ' + status);
    }
    assert.equal(await decision.evaluate(el => el.open), state === 'active');
    if (state === 'active') await summary.press('Space');
    await summary.press('Enter');
    assert.ok(await decision.evaluate(el => el.open));
    assert.ok(await summary.evaluate(el => el === document.activeElement));
    const explanation = decision.locator('.recovery-action p');
    assert.ok(await explanation.isVisible() && (await explanation.innerText()).trim());
    const requests = decision.locator('code[data-next-request]');
    assert.deepEqual((await requests.allInnerTexts()).map(text => text.trim()), nextRequests);
    for (const request of await requests.all()) assert.ok(await request.isVisible());
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth));
    await summary.press('Enter');
    assert.ok(await decision.evaluate(el => !el.open));
  }
  await page.emulateMedia({ media: 'print' });
  try {
    for (const decision of await decisions.all()) {
      const body = decision.locator(':scope > :not(summary)').first();
      assert.ok(await body.isVisible() && await body.evaluate(el => {
        const range = document.createRange();
        range.selectNodeContents(el);
        return [...range.getClientRects()].some(rect => rect.width > 0 && rect.height > 0);
      }), 'Every closed decision should expose its explanation in print');
    }
  } finally {
    await page.emulateMedia({ media: 'screen' });
  }
}

async function checkAmiweaveDelivery(page, caseUrl, responsibilities) {
  const duties = page.locator('#responsibility dl');
  assert.deepEqual(await duties.locator('dt').allTextContents(), responsibilities.map(row => row[0]));
  assert.deepEqual(await duties.locator('dd').allTextContents(), responsibilities.map(row => row[1]));
  await follow(page.locator('nav a[href="#delivery"]'), page, caseUrl + '#delivery');
  await page.reload();
  const section = page.locator('section#delivery:target');
  const links = section.locator('ol a');
  assert.deepEqual(await links.evaluateAll(items => items.map(a => a.href)), [
    'https://amiweave.com/guides/mid-autumn-festival-activities',
    'https://amiweave.com/shop/mid-autumn-moon-festival',
    'https://amiweave.com/mid-autumn-mooncake-sample-a4.pdf',
    'https://amiweave.com/help#find-downloads-title'
  ]);
  const sample = links.nth(2);
  assert.match(await sample.innerText(), /PDF/i);
  assert.deepEqual(await sample.locator('img').evaluate(async image => {
    await image.decode();
    return [image.naturalWidth, image.naturalHeight];
  }), [640, 906]);
  assert.ok(await section.evaluate(el => {
    const box = el.getBoundingClientRect();
    return box.top < innerHeight && box.bottom > 0 && el.scrollWidth <= el.clientWidth + 1;
  }), 'A shared link should open the delivery materials without side scrolling');
  // Tabbing through the evidence must follow the same order as the published materials.
  await links.first().focus();
  for (const link of (await links.all()).slice(1)) {
    await page.keyboard.press('Tab');
    assert.ok(await link.evaluate(a => a === document.activeElement));
  }
}

async function checkAmiweaveSearchEvidence(page) {
  const section = page.locator('section#seo-geo:target');
  const heading = section.getByRole('heading', { level: 2 });
  assert.ok(await heading.isVisible());
  assert.ok(await heading.evaluate(el => {
    const { top, bottom } = el.getBoundingClientRect();
    return bottom > 0 && top < innerHeight;
  }), 'A shared link should bring the SEO and GEO evidence into view');
  const copy = await section.innerText();
  assert.ok(await section.getByRole('heading', { level: 3, name: /SEO/ }).isVisible());
  assert.ok(await section.getByRole('heading', { level: 3, name: /GEO/ }).isVisible());
  assert.match(copy, /Article/);
  assert.match(copy, /Product/);
  assert.match(copy, /音乐/);
  assert.match(copy, /快乐/);
  assert.match(copy, /105/);
  assert.match(copy, /43/);
  assert.ok(await section.locator('.guide-answer time[datetime="2027-09-15"]').isVisible());
  const sources = await section.getByRole('link').evaluateAll(links => links.map(link => link.href));
  for (const url of [
    'https://amiweave.com/store-sitemap.xml',
    'https://amiweave.com/shop/mid-autumn-moon-festival',
    'https://amiweave.com/guides/mid-autumn-festival-activities#mid-autumn-2027-date',
    'https://amiweave.com/blog/characters/hanzi-4e50',
    'https://amiweave.com/blog/editorial#pronunciation-correction',
    'https://www.hko.gov.hk/en/gts/time/calendar/pdf/files/2027e.pdf',
    'https://www.edb.gov.hk/attachment/en/curriculum-development/kla/eng-edu/Chi_Fest/Mid-AutumnFestival/TimeToThinkA.html'
  ]) assert.ok(sources.includes(url), 'The reader should be able to inspect the source: ' + url);
  assert.ok(await section.evaluate(el => el.scrollWidth <= el.clientWidth + 1),
    'The research and supporting links should fit the viewport');
}

async function checkAmiweaveSourceCheck(page, caseUrl) {
  await page.goto(caseUrl + '#source-check');
  await page.reload();
  const section = page.locator('#seo-geo #source-check:target');
  assert.ok(await section.evaluate(el => {
    const rect = el.getBoundingClientRect();
    return rect.top >= 0 && rect.top < innerHeight;
  }), 'The shared verification link should reopen at the format comparison');
  const radios = section.locator('input[type="radio"][name="evidence-format"]');
  const formats = ['html', 'markdown', 'jsonld'];
  assert.deepEqual(await radios.evaluateAll(items => items.map(item => item.value)), formats);
  const snapshot = JSON.parse(await readFile(new URL('../src/amiweave-answer-check.json', import.meta.url), 'utf8'));
  assert.equal(await section.locator('.checked-on time').getAttribute('datetime'), snapshot.checkedOn);
  await radios.first().focus();
  for (const [index, format] of formats.entries()) {
    if (index) await page.keyboard.press('ArrowDown');
    const radio = radios.nth(index);
    assert.ok(await radio.isChecked());
    assert.ok(await radio.evaluate(el => el === document.activeElement));
    const panel = section.locator('#format-' + format);
    assert.ok(await panel.isVisible(), format + ' must open with JavaScript disabled');
    for (const other of formats.filter(item => item !== format)) {
      assert.ok(await section.locator('#format-' + other).isHidden());
    }
    const links = await panel.locator('.format-citations a').evaluateAll(items => items.map(a => a.href));
    assert.deepEqual(links, snapshot.html.citations, 'Both original sources survive in ' + format);
    if (format === 'jsonld') {
      assert.match(await panel.innerText(), /hasPart/);
      assert.match(await panel.innerText(), /citation/);
      assert.ok(await panel.getByText(snapshot.jsonLd.type, { exact: true }).isVisible());
      assert.equal(await panel.locator('.format-values a').getAttribute('href'), snapshot.jsonLd.id);
    } else {
      assert.ok(await panel.getByText(snapshot[format].answerDate, { exact: true }).isVisible());
      const fingerprint = panel.locator('code[title]');
      assert.equal(await fingerprint.getAttribute('title'), snapshot[format].answerSha256);
      assert.ok((await fingerprint.innerText()).startsWith(snapshot[format].answerSha256.slice(0, 12)));
      const origin = format === 'html' ? snapshot.html.answerUrl : snapshot.markdown.url;
      assert.ok(await panel.locator('a[href="' + origin + '"]').isVisible());
    }
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth),
      format + ' must fit the viewport');
  }
  await page.keyboard.press('ArrowUp');
  assert.ok(await radios.nth(1).isChecked());
  await page.keyboard.press('ArrowUp');
  assert.ok(await radios.first().isChecked());
  const downloadLink = section.locator('a[download][href="/assets/amiweave-answer-check.json"]');
  const waiter = page.waitForEvent('download');
  await downloadLink.press('Enter');
  const download = await waiter;
  assert.equal(download.suggestedFilename(), 'amiweave-answer-check.json');
  const data = [];
  for await (const chunk of await download.createReadStream()) data.push(chunk);
  assert.deepEqual(JSON.parse(Buffer.concat(data).toString('utf8')), snapshot);
}

async function checkReplayFallback(page) {
  const replay = page.locator('#replay:target');
  assert.ok(await replay.locator('.coordination-example').isVisible(), 'The worked example survives without JavaScript');
  assert.ok(await replay.locator('[data-replay-player]').isHidden(), 'Show controls only when they work');
  assert.match(await replay.innerText(), /4\/6[\s\S]*过期[\s\S]*超时[\s\S]*6\/6/);
  assert.ok(await replay.locator('h3').first().evaluate(el => {
    const rect = el.getBoundingClientRect();
    return rect.bottom > 0 && rect.top < innerHeight;
  }), 'Opening a shared fragment must bring the example into view');
}

async function readAgents(replay) {
  return replay.locator('[data-agent]').evaluateAll(rows => rows.map(row => ({
    agent: row.dataset.agent,
    state: row.dataset.state,
    attempt: Number(row.dataset.attempt),
    text: row.innerText.trim()
  })));
}

async function checkReplay(page, origin, auditRegion) {
  await page.goto(new URL('/cases/jmsai/#replay', origin).href);
  const replay = page.locator('#replay:target');
  const player = replay.locator('[data-replay-player]');
  await player.waitFor();
  const next = player.locator('[data-action="next"]');
  const previous = player.locator('[data-action="previous"]');
  const reset = player.locator('[data-action="reset"]');
  const summary = player.locator('[data-replay-summary]');
  const liveNotice = player.getByRole('status').locator('[data-replay-notice]');
  const notices = [];
  async function checkpoint(count, states, attempts) {
    const rows = await readAgents(player);
    assert.deepEqual(rows.map(row => row.agent), ['A', 'B', 'C', 'D', 'E', 'F']);
    assert.deepEqual(rows.map(row => row.state), states);
    assert.deepEqual(rows.map(row => row.attempt), attempts);
    assert.match(await summary.innerText(), new RegExp(count + '\\s*/\\s*6'));
    const notice = (await liveNotice.innerText()).trim();
    assert.ok(notice, 'Announce the result when the reader advances a step');
    notices.push(notice);
    return rows;
  }
  const retained = ['valid', 'valid', 'valid', 'valid'];
  const first = [1, 1, 1, 1, 1, 1];
  const retried = [1, 1, 1, 1, 2, 2];
  const initial = await checkpoint(4, [...retained, 'stale', 'timeout'], first);
  assert.match(await summary.innerText(), /过期\s*1.*超时\s*1/);
  assert.match(initial[0].text, /延续[\s\S]*依据/);
  assert.match(initial[1].text, /转弱[\s\S]*依据/);
  assert.equal(await previous.getAttribute('aria-disabled'), 'true');
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth));

  await next.press('Enter');
  const pending = await checkpoint(4, [...retained, 'pending', 'pending'], retried);
  assert.deepEqual(await player.locator('.replay-active').evaluateAll(rows => rows.map(row => row.dataset.agent)), ['E', 'F']);
  assert.deepEqual(pending.slice(0, 4), initial.slice(0, 4), 'A partial retry must preserve every accepted response');
  await page.keyboard.press('Space');
  const corrected = await checkpoint(5, [...retained, 'valid', 'pending'], retried);
  await page.keyboard.press('Enter');
  const complete = await checkpoint(6, [...retained, 'valid', 'valid'], retried);
  await page.keyboard.press('Enter');
  const duplicate = await checkpoint(6, [...retained, 'valid', 'valid'], retried);
  assert.deepEqual(duplicate, complete, 'Late and duplicate responses must preserve the accepted result and its evidence');
  assert.equal(new Set(notices).size, 5, 'Each change has its own status announcement');
  assert.match(notices[4], /迟到|过时|旧/);
  assert.match(notices[4], /重复/);
  assert.equal(await next.getAttribute('aria-disabled'), 'true');
  assert.ok(await next.evaluate(b => document.activeElement === b), 'Finishing keeps the keyboard focus');
  await auditRegion(page, '#replay');

  await previous.press('Space');
  assert.equal((await liveNotice.innerText()).trim(), notices[3], 'Going back restores the previous explanation');
  assert.deepEqual(await readAgents(player), complete);
  await reset.press('Enter');
  assert.deepEqual(await readAgents(player), initial, 'Reset restores all six original responses and attempts');
  assert.equal((await liveNotice.innerText()).trim(), notices[0]);
  for (const [index, expected] of [pending, corrected, complete, duplicate].entries()) {
    await next.press('Enter');
    assert.deepEqual(await readAgents(player), expected, 'Replay must reproduce the same results at step ' + (index + 2));
    assert.equal((await liveNotice.innerText()).trim(), notices[index + 1]);
  }
  await page.emulateMedia({ media: 'print' });
  try {
    assert.ok(await player.isHidden());
    assert.ok(await replay.locator('.coordination-example').isVisible(), 'Print the complete worked example');
  } finally {
    await page.emulateMedia({ media: 'screen' });
  }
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
    visitor.setDefaultNavigationTimeout(30000);
    for (const slug of projects) {
      const id = 'project-' + slug;
      const detailPath = '/cases/' + slug + '/';
      const caseUrl = new URL(detailPath, origin).href;
      const readerUrl = new URL('/resume/#' + id, origin).href;
      const entrySelector = 'a[href$="cases/' + slug + '/"]';
      const replaySelector = 'a[href$="cases/jmsai/#replay"]';
      await visitor.goto(new URL('/#' + id, origin).href);
      const card = visitor.locator('#' + id);
      const facts = await readCard(card, slug);
      const responsibilities = slug === 'amiweave' ? await card.locator('.case-facts > div').evaluateAll(rows =>
        rows.map(row => ['dt', 'dd'].map(tag => row.querySelector(tag).textContent.trim()))) : [];
      const seoGeoSelector = 'a[href$="cases/amiweave/#seo-geo"]';
      const chatSelector = 'a[href$="cases/hyaloria/#chat-contract"]';
      const probabilitySelector = 'a[href$="cases/worldcup/#probability-check"]';
      if (slug === 'worldcup') {
        await follow(card.locator(probabilitySelector), visitor, caseUrl + '#probability-check');
        await checkForecastProbabilities(visitor);
        await visitor.goBack();
      }
      const recoverySelector = 'a[href$="cases/hyaloria-playground/#task-recovery"]';
      if (slug === 'hyaloria-playground') {
        await follow(card.locator(recoverySelector), visitor, caseUrl + '#task-recovery');
        await checkVideoRecovery(visitor);
        await visitor.goBack();
      }
      if (slug === 'hyaloria') {
        await follow(card.locator(chatSelector), visitor, caseUrl + '#chat-contract');
        await checkChatContract(visitor, caseUrl);
        await visitor.goBack();
      }
      if (slug === 'amiweave') {
        await follow(card.locator(seoGeoSelector), visitor, caseUrl + '#seo-geo');
        await visitor.reload();
        await checkAmiweaveSearchEvidence(visitor);
        await visitor.goBack();
      }
      if (slug === 'jmsai') {
        await follow(card.locator(replaySelector), visitor, caseUrl + '#replay');
        await checkReplayFallback(visitor);
        await visitor.goBack();
      }
      await follow(card.locator(entrySelector), visitor, caseUrl);
      await checkCaseContent(visitor, slug, facts);
      await checkCoordination(visitor, slug, caseUrl);
      if (slug === 'hyaloria-playground') await checkPlaygroundInputs(visitor, caseUrl, facts);
      if (slug === 'amiweave') await checkAmiweaveDelivery(visitor, caseUrl, responsibilities);
      if (slug === 'worldcup') await checkForecastEvaluation(visitor, caseUrl);
      if (slug === 'astrrot') await checkAstrrotWalkthrough(visitor, caseUrl, facts);
      if (slug === 'jmsai') {
        await follow(visitor.locator('nav a[href="#replay"]'), visitor, caseUrl + '#replay');
        await checkReplayFallback(visitor);
      }

      const resume = visitor.locator('a[href*="resume/#' + id + '"]').first();
      await follow(resume, visitor, readerUrl);
      assert.equal((await visitor.locator('li:target h3').innerText()).trim(), facts.title);
      await follow(visitor.locator('li:target').locator(entrySelector), visitor, caseUrl);
      await visitor.goBack();
      await visitor.waitForURL(readerUrl);
      if (slug === 'worldcup') {
        await follow(visitor.locator('li:target').locator(probabilitySelector), visitor, caseUrl + '#probability-check');
        assert.ok(await visitor.locator('#probability-check:target').isVisible());
      }
      if (slug === 'hyaloria-playground') {
        await follow(visitor.locator('li:target').locator(recoverySelector), visitor, caseUrl + '#task-recovery');
        assert.ok(await visitor.locator('#task-recovery:target').isVisible());
      }
      if (slug === 'hyaloria') {
        await follow(visitor.locator('li:target').locator(chatSelector), visitor, caseUrl + '#chat-contract');
        assert.ok(await visitor.locator('#chat-contract:target').isVisible());
      }
      if (slug === 'amiweave') {
        await follow(visitor.locator('li:target').locator(seoGeoSelector), visitor, caseUrl + '#seo-geo');
        await checkAmiweaveSearchEvidence(visitor);
        await checkAmiweaveSourceCheck(visitor, caseUrl);
      }
      if (slug === 'jmsai') {
        await follow(visitor.locator('li:target').locator(replaySelector), visitor, caseUrl + '#replay');
        await checkReplayFallback(visitor);
      }
    }
  } finally {
    await context.close();
  }

  await checkReadingPrivacy(page, origin);
  for (const slug of projects) {
    if (slug === 'hyaloria-playground') {
      const modelRequests = [];
      const intercept = async route => {
        modelRequests.push(route.request().url());
        await route.abort();
      };
      await page.route('https://api.hyaloria.cn/**', intercept);
      try {
        await page.goto(new URL('/cases/hyaloria-playground/#task-recovery', origin).href);
        await checkVideoRecovery(page);
        assert.deepEqual(modelRequests, [], 'Reading the worked example must never call the live product');
        await auditRegion(page, 'html');
      } finally {
        await page.unroute('https://api.hyaloria.cn/**', intercept);
      }
      continue;
    }
    await page.goto(new URL('/cases/' + slug + '/', origin).href);
    await auditRegion(page, 'html');
  }
  await checkReplay(page, origin, auditRegion);
}
