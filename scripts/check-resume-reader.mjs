import assert from 'node:assert/strict';
import { buffer } from 'node:stream/consumers';

const caseIds = [
  'project-hyaloria', 'project-hyaloria-playground', 'project-amiweave',
  'project-jmsai', 'project-worldcup', 'project-astrrot'
];

// Read the shipped homepage HTML so a stale standalone résumé fails the same
// checks as a broken link, even when both pages still display six project names.
async function portfolioFacts(page, origin) {
  const response = await page.request.get(new URL('/', origin).href);
  assert.equal(response.status(), 200);
  return page.evaluate(html => {
    const doc = new DOMParser().parseFromString(html, 'text/html');
    const texts = (root, selector) => [...root.querySelectorAll(selector)].map(el => el.textContent.trim());
    const hashes = selector => [...doc.querySelectorAll(selector)].map(link => link.hash);
    return {
      profile: doc.querySelector('.hero-description').textContent.trim(),
      canonical: doc.querySelector('link[rel="canonical"]').href,
      jobs: [...doc.querySelectorAll('.resume-jobs > li')].map(li =>
        texts(li, 'h4, .resume-job-meta > span:first-child, time, :scope > p')),
      skills: [...doc.querySelectorAll('.resume-skills > div')].map(group => {
        const description = group.querySelector('dd').cloneNode(true);
        description.querySelector('a')?.remove();
        return [group.querySelector('dt').textContent.trim(), description.textContent.trim()];
      }),
      education: [...doc.querySelectorAll('.resume-education > li')].map(li => texts(li, 'strong, p, small')),
      jobEvidence: hashes('.resume-jobs .resume-project-links a'),
      skillEvidence: hashes('.resume-skills a'),
      projects: [...doc.querySelectorAll('#work .case-showcase')].map(el => ({
        id: el.id, title: el.querySelector('h3').textContent.trim(),
        role: el.querySelector('.live-badge').textContent.trim(),
        productUrl: el.querySelector('.case-footer a.btn[href^="https://"]')?.href ?? null,
        sampleUrl: el.querySelector('a.evidence-sample[href]')?.href ?? null,
        responsibilities: texts(el, el.id === 'project-amiweave' ? '.case-facts dd' : '.resume-project-role dd')
      })),
      targets: [...doc.querySelectorAll('[id]')].map(el => el.id)
    };
  }, await response.text());
}

function includesFacts(actual, facts, message) {
  const compact = s => s.replace(/\s+/g, '');
  for (const fact of facts) assert.ok(compact(actual).includes(compact(fact)), message + ' — ' + fact);
}

async function checkContent(page, facts) {
  for (const [selector, groups, expected] of [
    ['#experience .jobs > li', facts.jobs, 4],
    ['#skills .skills > div', facts.skills, 3],
    ['#education .education > li', facts.education, 3]
  ]) {
    const rows = page.locator(selector);
    assert.equal(groups.length, expected);
    assert.equal(await rows.count(), expected);
    for (const [index, group] of groups.entries()) {
      assert.ok(await rows.nth(index).isVisible());
      includesFacts(await rows.nth(index).innerText(), group, selector + ' row ' + (index + 1));
    }
  }
  assert.match(await page.locator('#education').innerText(), /MBA\s*在读/);
  assert.deepEqual(facts.projects.map(p => p.id), caseIds);
  const projects = page.locator('#projects .projects > li');
  assert.equal(await projects.count(), caseIds.length);
  assert.equal(facts.projects.filter(project => project.productUrl).length, 5);
  for (const [index, project] of facts.projects.entries()) {
    const row = projects.nth(index);
    assert.equal(await row.getAttribute('id'), project.id);
    const link = row.locator('h3 a');
    assert.ok(await link.isVisible());
    includesFacts(await link.innerText(), [project.title], 'Project title');
    assert.ok(project.responsibilities.length > 0, 'Source responsibilities for ' + project.title);
    includesFacts(await row.innerText(), [project.role, ...project.responsibilities], 'Project contribution');
    const destination = new URL(await link.getAttribute('href'), page.url());
    assert.equal(destination.origin + destination.pathname + destination.hash,
      new URL('/#' + project.id, page.url()).href);
    const share = row.locator('.reader-share');
    await share.locator('summary').press('Enter');
    const permalink = new URL('/resume/#' + project.id, facts.canonical).href;
    assert.equal(await share.getByRole('textbox').inputValue(), permalink);
    const draft = new URL(await share.getByRole('link', { name: '用邮件转发' }).getAttribute('href'));
    assert.equal(draft.protocol, 'mailto:');
    assert.equal(draft.pathname, '', 'Let the visitor choose the recipient');
    assert.ok(draft.searchParams.get('subject').includes(project.title));
    assert.ok(draft.searchParams.get('body').split('\r\n').includes(permalink));
    assert.ok(await share.locator('button').isHidden(), 'Without JS the selectable URL and mail draft remain available');
    await share.locator('summary').press('Enter');
    const productLinks = row.locator('a[href^="https://"]').filter({ visible: true });
    const externalUrls = await productLinks.evaluateAll(links => links
      .filter(a => a.origin !== location.origin).map(a => a.href));
    assert.deepEqual(externalUrls.sort(), [project.productUrl, project.sampleUrl].filter(Boolean).sort(),
      'The reader should expose the verified product and sample for ' + project.title);
  }
  const playground = facts.projects.find(p => p.id === 'project-hyaloria-playground');
  const workspace = page.locator('#project-hyaloria-playground a[href="' + playground.productUrl + '"]');
  const accessId = await workspace.getAttribute('aria-describedby');
  assert.ok(accessId, 'The Playground product link should announce the sign-in requirement');
  assert.match(await page.locator('#' + accessId).innerText(), /登录/);
  const backtest = await page.locator('#project-worldcup').innerText();
  assert.match(backtest, /103\s*场/);
  assert.match(backtest, /回测/);
  assert.match(backtest, /胜平负/);
  assert.match(backtest, /61\s*%/);
  const destinations = await page.locator('main a[href]').evaluateAll(links =>
    links.map(a => new URL(a.href)).filter(url => url.pathname === '/' && url.hash).map(url => url.hash.slice(1)));
  for (const id of destinations) assert.ok(facts.targets.includes(id), 'Missing portfolio target #' + id);
}

async function checkEvidenceNavigation(reader, url, facts) {
  for (const [selector, hashes] of [
    ['#experience .proof-links a', facts.jobEvidence],
    ['#skills .proof-links a', facts.skillEvidence]
  ]) {
    const destinations = await reader.locator(selector).evaluateAll(links => links.map(a => ({
      path: a.pathname, hash: a.hash
    })));
    assert.deepEqual(destinations, hashes.map(hash => ({
      path: caseIds.includes(hash.slice(1)) ? url.pathname : '/', hash
    })), 'Each proof link should lead to the closest supporting description');
  }
  await reader.getByRole('navigation', { name: '简历目录' }).locator('[href="#skills"]').press('Enter');
  const hash = facts.skillEvidence[0];
  const skill = reader.locator('#skills .proof-links a').first();
  await skill.press('Enter');
  const shareUrl = new URL(hash, url).href;
  await reader.waitForURL(shareUrl);
  const project = reader.locator('#projects li:target h3');
  const headingInView = el => {
    const box = el.getBoundingClientRect();
    return box.top >= 0 && box.top < innerHeight;
  };
  assert.ok(await project.evaluate(headingInView), 'Following skill evidence should scroll the project into view');
  await reader.goBack();
  await reader.waitForURL(new URL('#skills', url).href);

  const shared = await reader.context().newPage();
  try {
    await shared.goto(shareUrl);
    const heading = shared.locator('#projects li:target h3');
    assert.equal(await heading.textContent(), facts.projects.find(p => '#' + p.id === hash).title);
    assert.ok(await heading.evaluate(headingInView), 'Opening the shared résumé URL should reveal the same project');
  } finally {
    await shared.close();
  }
}

async function keyboardDownload(page, link) {
  const [download] = await Promise.all([page.waitForEvent('download'), link.press('Enter')]);
  assert.equal(download.suggestedFilename(), await link.getAttribute('download'));
  return buffer(await download.createReadStream());
}

async function checkTopicGuide(reader, url, facts) {
  const topics = [
    ['topic-model-delivery', ['hyaloria/#chat-contract', 'hyaloria-playground/#task-recovery']],
    ['topic-agent-evaluation', ['jmsai/#replay', 'worldcup/#probability-check']],
    ['topic-product-growth', ['amiweave/#source-check', 'astrrot/#walkthrough']]
  ];
  const guide = reader.locator('#case-guide');
  const nav = guide.getByRole('navigation', { name: '面试主题' });
  const panels = guide.locator('section.case-topic');
  const visibleTopics = () => panels.filter({ visible: true }).evaluateAll(nodes => nodes.map(node => node.id));
  await reader.locator('.directory a[href="#case-guide"]').press('Enter');
  await reader.waitForURL(new URL('#case-guide', url).href);
  assert.deepEqual(await visibleTopics(), [topics[0][0]]);
  assert.deepEqual(await nav.getByRole('link').evaluateAll(links => links.map(a => a.hash)),
    topics.map(([id]) => '#' + id));

  for (const [id, paths] of topics) {
    const permalink = new URL('#' + id, url).href;
    await nav.locator('a[href="#' + id + '"]').press('Enter');
    await reader.waitForURL(permalink);
    assert.deepEqual(await visibleTopics(), [id]);
    const topic = guide.locator('#' + id);
    const proofs = topic.locator('a.case-proof');
    const urls = paths.map(path => new URL('/cases/' + path, url).href);
    assert.deepEqual(await proofs.evaluateAll(links => links.map(a => a.href)), urls);
    await reader.keyboard.press('Tab');
    assert.ok(await proofs.first().evaluate(a => a === document.activeElement),
      'Following a topic should put its first proof next in the keyboard order');
    assert.ok(await reader.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth));
    for (const [index, destination] of urls.entries()) {
      const proof = proofs.nth(index);
      const slug = paths[index].split('/')[0];
      const project = facts.projects.find(item => item.id === 'project-' + slug);
      const label = await proof.innerText();
      includesFacts(label, [project.title, project.role], 'Interview topic project ownership');
      if (slug === 'jmsai') assert.match(label, /推演|设计示例/);
      if (slug === 'worldcup') assert.match(label, /赛后|历史/);
      if (slug === 'astrrot') assert.match(label, /历史|过往|旧版/);
      await proof.press('Enter');
      await reader.waitForURL(destination);
      const target = reader.locator(':target');
      const headingId = await target.getAttribute('aria-labelledby');
      assert.ok(headingId, 'The evidence should have a named case section');
      const heading = target.getByRole('heading').and(target.locator('[id="' + headingId + '"]'));
      assert.ok(await heading.evaluate(el => {
        const box = el.getBoundingClientRect();
        return box.bottom > 0 && box.top < innerHeight;
      }), 'The linked case heading should be in the viewport: ' + destination);
      await reader.goBack();
      await reader.waitForURL(permalink);
      assert.deepEqual(await visibleTopics(), [id]);
    }
  }

  const shared = await reader.context().newPage();
  try {
    await shared.goto(new URL('#topic-product-growth', url).href);
    await shared.reload();
    assert.ok(await shared.locator('#topic-product-growth:target a.case-proof').first().isVisible());
    assert.ok(await shared.locator('#topic-model-delivery').isHidden());
    await shared.emulateMedia({ media: 'print' });
    assert.ok(await shared.locator('#case-guide').isHidden());
    assert.deepEqual(await shared.locator('#projects .projects > li:visible').evaluateAll(rows => rows.map(row => row.id)), caseIds);
  } finally {
    await shared.close();
  }
}

async function checkTextDownload(page, facts) {
  const link = page.getByRole('link', { name: /下载纯文本简历/ });
  assert.equal(new URL(await link.getAttribute('href'), page.url()).pathname, '/assets/erick-zhang-resume.txt');
  const bytes = await keyboardDownload(page, link);
  const text = new TextDecoder('utf-8', { fatal: true }).decode(bytes).replace(/\r\n/g, '\n');
  const parts = text.split(/^(工作经历|专业技能|教育背景|项目经历)$/m);
  assert.deepEqual(parts.filter((_, index) => index % 2 === 1), ['工作经历', '专业技能', '教育背景', '项目经历']);
  includesFacts(parts[0], [facts.profile, 'zjh_fxh@163.com', '+8617621988864'], 'Text profile and contact');
  const projects = facts.projects.map(project => [
    project.title, project.role, ...project.responsibilities, new URL('#' + project.id, facts.canonical).href
  ]);
  for (const [i, groups] of [facts.jobs, facts.skills, facts.education, projects].entries()) {
    const entries = parts[2 + i * 2].trim().split(/\n\s*\n/);
    assert.equal(entries.length, groups.length);
    groups.forEach((group, index) => includesFacts(entries[index], group, 'Downloaded text, ' + parts[1 + i * 2]));
  }
}

async function checkNativeActions(page, facts) {
  const email = page.locator('a[href^="mailto:"]').first();
  assert.ok(await email.isVisible());
  const mailto = new URL(await email.getAttribute('href'));
  assert.equal(mailto.pathname, 'zjh_fxh@163.com');
  assert.equal(mailto.searchParams.get('subject'), 'AI 应用与 Agent 开发岗位沟通');

  assert.equal(await page.getByRole('link', {name: /电话/}).getAttribute('href'), 'tel:+8617621988864');
  const pdf = page.getByRole('link', { name: '下载简历 PDF' });
  assert.equal(new URL(await pdf.getAttribute('href'), page.url()).href,
    new URL('/assets/erick-zhang-resume.pdf', page.url()).href);
  const file = await keyboardDownload(page, pdf);
  assert.equal(file.subarray(0, 5).toString('ascii'), '%PDF-');
  assert.match(file.subarray(-24).toString('ascii'), /%%EOF\s*$/);
  await checkTextDownload(page, facts);
}

export async function checkResumeReader(page, origin, auditRegion) {
  const url = new URL('/resume/', origin);
  const facts = await portfolioFacts(page, origin);
  const context = await page.context().browser().newContext({
    viewport: page.viewportSize(), javaScriptEnabled: false, reducedMotion: 'reduce', serviceWorkers: 'block'
  });
  try {
    await context.route('**/*', route => new URL(route.request().url()).origin === url.origin
      ? route.continue() : route.abort());
    const reader = await context.newPage();
    reader.setDefaultTimeout(7000);
    assert.equal((await reader.goto(url.href)).status(), 200);
    assert.equal(await reader.getByRole('heading', { level: 1 }).count(), 1);
    assert.equal(await reader.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth), true,
      'Reader must fit the viewport without horizontal scrolling');
    await checkContent(reader, facts);
    await reader.reload();

    await reader.keyboard.press('Tab');
    assert.equal(await reader.locator(':focus').getAttribute('href'), '#main');
    await reader.keyboard.press('Enter');
    await reader.waitForURL(target => target.hash === '#main');
    const directory = reader.getByRole('navigation', { name: '简历目录' });
    for (const id of ['experience', 'skills', 'education', 'projects']) {
      const entry = directory.locator('a[href="#' + id + '"]');
      assert.ok(await entry.isVisible());
      await entry.press('Enter');
      await reader.waitForURL(target => target.hash === '#' + id);
      assert.ok(await reader.locator('#' + id).isVisible());
    }
    await checkEvidenceNavigation(reader, url, facts);
    await checkTopicGuide(reader, url, facts);
    await checkNativeActions(reader, facts);
    await reader.locator('#projects h3 a').first().press('Enter');
    await reader.waitForURL(target => target.pathname === '/' && target.hash === '#' + caseIds[0]);
    assert.ok(await reader.locator('#' + caseIds[0] + ' h3').isVisible());
  } finally {
    await context.close();
  }
  await page.goto(url.href);
  await auditRegion(page, 'html');
}


export async function checkResumeSharing(page, origin, auditRegion) {
  await page.goto(new URL('/resume/?source=internal#projects', origin).href);
  const share = page.locator('#project-jmsai .reader-share');
  await share.locator('summary').press('Enter');
  const url = 'https://erick-huazi.github.io/resume/#project-jmsai';
  const box = share.getByRole('textbox');
  assert.equal(await box.inputValue(), url);
  const button = share.getByRole('button', { name: '复制链接' });
  await page.evaluate(() => {
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: {
      writeText: async text => { window.lastResumeCopy = text; }
    } });
  });
  await button.press('Enter');
  assert.equal(await page.evaluate(() => window.lastResumeCopy), url);
  await share.getByText('项目链接已复制。', { exact: true }).waitFor();
  await page.evaluate(() => {
    navigator.clipboard.writeText = async () => { throw new Error('denied'); };
  });
  await button.press('Enter');
  await share.getByText('链接已选中，可使用系统复制功能。', { exact: true }).waitFor();
  assert.ok(await box.evaluate(el => el === document.activeElement && el.value === el.value.slice(el.selectionStart, el.selectionEnd)));
  await auditRegion(page, '#project-jmsai .reader-share');
  await page.emulateMedia({ media: 'print' });
  assert.ok(await share.isHidden(), 'Printing an open sharing panel should omit mail and copy controls');
}
