import assert from 'node:assert/strict';

export async function checkArchiveReading(page, origin, auditRegion) {
  const cards = ['project-couponmega', 'project-aimegapro', 'project-searateguide'];
  const id = cards[1];
  const deep = '#' + id + '-details';
  const details = card => page.locator('#' + card + ' .project-details');
  const filter = view => page.locator('[data-project-filter="' + view + '"]');
  await page.goto(new URL('/' + deep, origin).href);
  assert.equal(await page.locator(deep).count(), 1, 'An individual role and delivery section needs a native fragment');
  await page.locator(deep + ':visible').waitFor();
  assert.equal(new URL(page.url()).searchParams.get('view'), 'archive');
  assert.equal(await filter('archive').getAttribute('aria-pressed'), 'true');
  assert.ok(await details(id).evaluate(el => el.open));
  assert.equal(await page.locator('.archive-item .project-details[open]').count(), 1);
  await page.reload();
  assert.ok(await page.locator(deep + ' dl').isVisible());
  await auditRegion(page, '#' + id);
  await details(id).locator('summary').press('Space');
  await page.waitForURL(url => url.hash === '#' + id);
  assert.ok(!await details(id).evaluate(el => el.open));
  for (const card of [cards[0], cards[2]]) await details(card).locator('summary').press('Enter');
  await filter('all').press('Enter');
  await details(cards[0]).locator('summary').press('Space');
  await details(id).locator('summary').press('Enter');
  await page.goBack();
  await page.locator('[data-project-filter="all"]:focus').waitFor();
  const expanded = await page.locator('.archive-item:has(.project-details[open])').evaluateAll(items => items.map(item => item.id));
  assert.deepEqual(expanded, [cards[0], cards[2]], 'Restore the original entry’s expanded case notes');
  const plain = await page.context().browser().newContext({ javaScriptEnabled:false, viewport:page.viewportSize() });
  try {
    const reader = await plain.newPage();
    await reader.goto(new URL('/?view=archive' + deep, origin).href);
    await reader.locator(deep + ' dl:visible').waitFor({timeout:5000});
    assert.ok(await reader.locator(deep).evaluate(el => el.closest('details').open && el.closest('#project-archive').open));
  } finally { await plain.close(); }
}
