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
    return {
      jobs: [...doc.querySelectorAll('.resume-jobs > li')].map(li =>
        texts(li, 'h4, .resume-job-meta > span:first-child, time, :scope > p')),
      skills: [...doc.querySelectorAll('.resume-skills > div')].map(group => {
        const description = group.querySelector('dd').cloneNode(true);
        description.querySelector('a')?.remove();
        return [group.querySelector('dt').textContent.trim(), description.textContent.trim()];
      }),
      education: [...doc.querySelectorAll('.resume-education > li')].map(li => texts(li, 'strong, p, small')),
      projects: [...doc.querySelectorAll('#work .case-showcase')].map(el => ({
        id: el.id, title: el.querySelector('h3').textContent.trim(),
        role: el.querySelector('.live-badge').textContent.trim(),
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
  for (const [index, project] of facts.projects.entries()) {
    const row = projects.nth(index);
    const link = row.locator('h3 a');
    assert.ok(await link.isVisible());
    includesFacts(await link.innerText(), [project.title], 'Project title');
    assert.ok(project.responsibilities.length > 0, 'Source responsibilities for ' + project.title);
    includesFacts(await row.innerText(), [project.role, ...project.responsibilities], 'Project contribution');
    const destination = new URL(await link.getAttribute('href'), page.url());
    assert.equal(destination.origin + destination.pathname + destination.hash,
      new URL('/#' + project.id, page.url()).href);
  }
  const destinations = await page.locator('main a[href]').evaluateAll(links =>
    links.map(a => new URL(a.href)).filter(url => url.pathname === '/' && url.hash).map(url => url.hash.slice(1)));
  for (const id of destinations) assert.ok(facts.targets.includes(id), 'Missing portfolio target #' + id);
}

async function checkNativeActions(page) {
  const email = page.locator('a[href^="mailto:"]').first();
  assert.ok(await email.isVisible());
  const mailto = new URL(await email.getAttribute('href'));
  assert.equal(mailto.pathname, 'zjh_fxh@163.com');
  assert.equal(mailto.searchParams.get('subject'), 'AI 应用与 Agent 开发岗位沟通');

  assert.equal(await page.getByRole('link', {name: /电话/}).getAttribute('href'), 'tel:+8617621988864');
  const pdf = page.locator('a[download]').first();
  assert.equal(new URL(await pdf.getAttribute('href'), page.url()).href,
    new URL('/assets/erick-zhang-resume.pdf', page.url()).href);
  const [download] = await Promise.all([page.waitForEvent('download'), pdf.press('Enter')]);
  const file = await buffer(await download.createReadStream());
  assert.equal(file.subarray(0, 5).toString('ascii'), '%PDF-');
  assert.match(file.subarray(-24).toString('ascii'), /%%EOF\s*$/);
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
    await checkNativeActions(reader);
    await reader.locator('#projects h3 a').first().press('Enter');
    await reader.waitForURL(target => target.pathname === '/' && target.hash === '#' + caseIds[0]);
    assert.ok(await reader.locator('#' + caseIds[0] + ' h3').isVisible());
  } finally {
    await context.close();
  }
  await page.goto(url.href);
  await auditRegion(page, 'html');
}
