import assert from 'node:assert/strict';

const publicDestinations = [
  'https://amiweave.com/guides/mid-autumn-festival-activities',
  'https://amiweave.com/mid-autumn-mooncake-sample-a4.pdf',
  'https://amiweave.com/help#find-downloads-title'
];

export async function checkCaseEvidence(page, origin, auditRegion) {
  const context = page.context();
  // Exercise native popup navigation without depending on a third-party site in CI.
  await context.route('https://amiweave.com/**', route => route.fulfill({
    contentType: 'text/html', body: '<main id="find-downloads-title">Test destination</main>'
  }));
  await page.goto(new URL('/?utm_source=test#project-amiweave', origin).href);
  const card = page.locator('#project-amiweave');
  await card.locator('[data-open-project-viewer]').press('Enter');
  await page.locator('#project-viewer-case').press('Enter');
  await card.locator('h3:focus').waitFor();

  const evidence = card.locator('[data-case-evidence]');
  const links = evidence.getByRole('link');
  assert.deepEqual(await links.evaluateAll(elements => elements.map(a => a.href)), publicDestinations);
  await evidence.scrollIntoViewIfNeeded();
  const image = evidence.locator('img');
  await image.evaluate(img => img.decode());
  assert.ok(await image.evaluate(img => img.naturalWidth > 0 && img.getBoundingClientRect().width > 0));
  assert.ok(await evidence.evaluate(el => el.scrollWidth <= el.clientWidth + 1));
  await auditRegion(page, '#project-amiweave [data-case-evidence]');
  const caseURL = page.url();
  for (const [index, target] of publicDestinations.entries()) {
    const [destination] = await Promise.all([context.waitForEvent('page'), links.nth(index).press('Enter')]);
    try {
      await destination.waitForURL(target);
      assert.equal(await destination.evaluate(() => window.opener === null), true);
      assert.equal(page.url(), caseURL);
    } finally { await destination.close(); }
  }

  await card.locator('.case-inquiry').press('Enter');
  const form = page.locator('#inquiry-form');
  const reference = form.locator('#inquiry-reference');
  const outline = form.locator('#inquiry-reference-outline');
  assert.equal(await reference.inputValue(), 'project-amiweave');
  const name = form.locator('#visitor-name');
  const need = form.locator('#visitor-need');
  await name.fill('小周');
  await need.fill('想把教材预览与订单后的文件交付串起来。');
  await form.locator('button[type="submit"]').click();
  const summary = page.locator('#summary-text');
  const draft = await summary.inputValue();
  assert.ok(draft.includes('小周') && draft.includes('Amiweave'));
  const [reader] = await Promise.all([context.waitForEvent('page'), outline.press('Enter')]);
  try {
    await reader.waitForURL(new URL('/#project-amiweave', origin).href);
    await reader.locator('#project-amiweave [data-case-evidence]').waitFor();
  } finally { await reader.close(); }
  assert.equal(await name.inputValue(), '小周');
  assert.equal(await need.inputValue(), '想把教材预览与订单后的文件交付串起来。');
  assert.equal(await summary.inputValue(), draft);
  await reference.selectOption('project-couponmega');
  assert.equal(await outline.evaluate(a => a.href), new URL('/#project-couponmega-details', origin).href);
  await reference.selectOption('');
  assert.ok(await outline.isHidden());
}
