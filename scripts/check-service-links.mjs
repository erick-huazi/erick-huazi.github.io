import assert from 'node:assert/strict';

export async function checkServiceLinks(page, origin, auditRegion) {
  const context = page.context();
  await page.addInitScript(() => Object.defineProperty(navigator, 'clipboard', {
    configurable:true, value:{writeText:async text => { window.copiedService = text; }}
  }));
  const directions = [['ai','AI 应用与智能体'], ['workflow','工作流自动化'], ['content','内容、数据与运营']];
  const form = page.locator('#inquiry-form');
  const outline = form.locator('#inquiry-service-outline');
  for (const [key, title] of directions) {
    const hash = '#service-' + key + '-details';
    await page.goto(new URL('/?utm_campaign=qa' + hash, origin).href, {waitUntil:'domcontentloaded'});
    const body = page.locator(hash);
    assert.equal(await body.count(), 1, 'The service must expose a stable native fragment');
    await body.waitFor();
    assert.equal(await page.locator('.service-card[open]').count(), 1);
    const summary = body.locator('..').locator('summary');
    assert.ok((await summary.innerText()).includes(title));
    const share = body.getByRole('button', {name:'复制服务链接'});
    const initial = page.url();
    await share.press('Enter');
    assert.equal(await page.evaluate(() => window.copiedService), 'https://erick-huazi.github.io/' + hash);
    assert.equal(page.url(), initial);
    const contact = body.locator('a[data-service]');
    await contact.press('Enter');
    assert.equal(await form.locator('#service-select').inputValue(), title);
    assert.equal(await new URL(await outline.getAttribute('href'), origin).hash, hash);
    await page.goBack();
    await page.locator(hash + ' a[data-service]:focus').waitFor();
    assert.ok(await body.isVisible());
    await summary.press('Space');
    await page.waitForURL(url => url.hash === '#services');
  }
  await page.goto(new URL('/?inquiry=service-workflow#inquiry-details', origin).href);
  await form.locator('#visitor-name').fill('小林');
  await form.locator('#visitor-need').fill('想把周报的收集和审核串起来。');
  await form.locator('button[type="submit"]').click();
  const draft = await page.locator('#summary-text').inputValue();
  const [receiver] = await Promise.all([context.waitForEvent('page'), outline.click()]);
  try {
    await receiver.locator('#service-workflow-details').waitFor();
    assert.equal(new URL(receiver.url()).search, '');
    assert.equal(await page.locator('#summary-text').inputValue(), draft);
  } finally { await receiver.close(); }
  await form.locator('#service-select').selectOption('一对一咨询');
  assert.ok(await outline.isHidden());
  await form.locator('#service-select').selectOption('内容、数据与运营');
  assert.equal(new URL(await outline.getAttribute('href'), origin).hash, '#service-content-details');
  const plain = await context.browser().newContext({javaScriptEnabled:false,viewport:page.viewportSize()});
  try {
    const reader = await plain.newPage();
    await reader.goto(new URL('/#service-content-details', origin).href);
    await reader.locator('#service-content-details a[data-service]:visible').waitFor({timeout:5000});
  } finally { await plain.close(); }
  await page.goto(new URL('/#service-content-details', origin).href);
  await page.locator('#service-content-details').waitFor();
  await auditRegion(page, '#scenarios');
  const proof = page.locator('#service-content-details a[href="#project-couponmega-details"]');
  await proof.press('Enter');
  await page.locator('#project-couponmega-details:visible').waitFor();
  await page.goBack();
  await page.locator('#service-content-details a[href="#project-couponmega-details"]:focus').waitFor();
}
