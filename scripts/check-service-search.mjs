import assert from 'node:assert/strict';

export async function checkServiceSearch(page, origin) {
  const exactOnly = page.viewportSize().width === 320;
  let blockedFuse = false;
  if (exactOnly) {
    await page.route('**/assets/vendor/fuse.basic.min.mjs', route => {
      blockedFuse = true;
      return route.abort();
    });
  }
  await page.goto(new URL('/#work', origin).href);
  const trigger = page.locator('.quick-trigger');
  const input = page.locator('#quick-query');
  const dialog = page.locator('#quick-dialog');
  const selected = dialog.locator('[role="option"][aria-selected=true]');
  await trigger.press('Enter');
  await input.fill('知识库');
  assert.equal(await selected.getAttribute('data-quick-target'), 'service-ai-details',
    'A business question about a knowledge base should first lead to the service');
  assert.ok(await dialog.locator('[data-quick-href="references.html#all-in-rag"]').isVisible());
  await input.press('Escape');
  await page.locator('.quick-trigger:focus').waitFor();
  assert.equal(new URL(page.url()).hash, '#work');

  for (const [query, id] of [
    ['ＡＩ文档问答','service-ai-details'], ['人工审核','service-workflow-details'],
    ['ＳＥＯ周报','service-content-details']
  ]) {
    await trigger.press('Enter');
    await input.fill(query);
    assert.equal(await selected.getAttribute('data-quick-target'), id, query);
    assert.equal(await input.getAttribute('aria-activedescendant'), await selected.getAttribute('id'));
    await input.press('Enter');
    await dialog.waitFor({state:'hidden'});
    const url = new URL(page.url());
    assert.equal(url.hash, '#' + id);
    const card = page.locator('.offer:has(#' + id + ')');
    await card.locator('summary:focus').waitFor();
    assert.ok(await card.evaluate(details => details.open));
    assert.ok(await page.locator('#' + id + ' a[data-service]').isVisible());
    await page.goBack();
    await page.locator('.quick-trigger:focus').waitFor();
    assert.equal(new URL(page.url()).hash, '#work');
    assert.equal(await card.evaluate(details => details.open), false);
  }
  await page.goForward();
  await page.locator('.offer:has(#service-content-details) summary:focus').waitFor();
  assert.ok(await page.locator('#service-content-details').isVisible());
  if (exactOnly) assert.ok(blockedFuse, 'Exercise the exact-only search without the optional fuzzy matcher');
}
