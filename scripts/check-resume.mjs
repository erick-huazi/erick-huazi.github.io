import assert from 'node:assert/strict';
import { buffer } from 'node:stream/consumers';

const employment = [
  ['experience-zhuhun', '上海筑魂网络科技有限公司', [
    'project-hyaloria', 'project-hyaloria-playground', 'project-jmsai'
  ]],
  ['experience-mahu', '上海马虎科技有限公司', [
    'project-couponmega-details', 'project-aimegapro-details'
  ]]
];

async function checkCompanyLinks(page) {
  assert.equal(await page.locator('#work article a[href^="#experience-"]').count(), 5);
  for (const [id, company, destinations] of employment) {
    const heading = page.locator('#' + id);
    assert.equal(await heading.textContent(), company);
    const projects = heading.locator('..').locator('.resume-project-links a');
    assert.deepEqual(await projects.evaluateAll(links => links.map(a => a.hash.slice(1))), destinations);
    for (const target of destinations) {
      const project = page.locator('#' + target);
      await heading.locator('..').locator('a[href="#' + target + '"]').press('Enter');
      await project.waitFor({ state: 'visible' });
      const backlink = project.locator('xpath=ancestor-or-self::article[1]').locator('a[href="#' + id + '"]');
      assert.ok((await backlink.innerText()).includes(company));
      await backlink.press('Enter');
      await page.waitForURL(url => url.hash === '#' + id);
      await heading.waitFor({state:'visible'});
    }
  }
}

export async function checkResume(page, origin) {
  await page.goto(new URL('/?view=archive#about', origin).href);
  const resume = page.locator('#about');
  assert.equal(await page.locator('#top + section').getAttribute('id'), 'about');
  assert.equal(await resume.locator('.resume-jobs > li').count(), 4);
  assert.match(await resume.locator('#resume-education').innerText(), /MBA 在读/);
  const mail = new URL(await resume.getByRole('link', {name: '发邮件聊岗位'}).getAttribute('href'));
  assert.equal(mail.protocol, 'mailto:');
  assert.equal(mail.pathname, 'zjh_fxh@163.com');
  assert.equal(mail.searchParams.get('subject'), 'AI 应用与 Agent 开发岗位沟通');

  await page.evaluate(() => {
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: {
      writeText: async text => { window.copiedResumeUrl = text; }
    } });
  });
  await resume.getByRole('button', { name: '复制简历链接' }).press('Enter');
  assert.equal(await page.evaluate(() => window.copiedResumeUrl), 'https://erick-huazi.github.io/resume/');
  const downloadLink = page.locator('.hero-actions a[download]');
  assert.equal(new URL(await downloadLink.getAttribute('href'), origin).pathname, '/assets/erick-zhang-resume.pdf');
  const [download] = await Promise.all([page.waitForEvent('download'), downloadLink.click()]);
  assert.equal(download.suggestedFilename(), await downloadLink.getAttribute('download'));
  const pdf = await buffer(await download.createReadStream());
  assert.equal(pdf.subarray(0, 5).toString('ascii'), '%PDF-');
  assert.match(pdf.subarray(-20).toString('ascii'), /%%EOF\s*$/);
  const projects = page.locator('#work .case-showcase h3');
  await page.evaluate(() => { window.print = () => { window.resumePrintRequested = true; }; });
  await resume.locator('[data-print-resume]').press('Enter');
  assert.equal(await page.evaluate(() => window.resumePrintRequested), true);
  await page.emulateMedia({ media: 'print' });
  assert.ok(await page.locator('.resume-print-contact').isVisible());
  assert.equal(await projects.filter({ visible: true }).count(), 6);
  assert.ok(await page.locator('#contact').isHidden());
  assert.ok(await resume.locator('.resume-jump').isHidden());
  await page.emulateMedia({ media: 'screen' });
  const skillTargets = ['project-jmsai', 'project-hyaloria', 'project-amiweave'];
  const examples = resume.locator('#resume-skills a');
  assert.deepEqual(await examples.evaluateAll(links => links.map(a => a.hash.slice(1))), skillTargets);
  for (const target of skillTargets) {
    await page.goto(new URL('/?view=archive#resume-skills', origin).href);
    await resume.locator('#resume-skills a[href="#' + target + '"]').press('Enter');
    await page.waitForURL(url => url.hash === '#' + target);
    await page.evaluate(() => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done))));
    await page.locator('#' + target + ' h3:focus').waitFor();
  }
  await checkCompanyLinks(page);
}
