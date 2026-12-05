import assert from 'node:assert/strict';
import { buffer } from 'node:stream/consumers';

export async function checkCouponReview(page, origin, auditRegion) {
  const archive = new URL('/?view=archive#project-couponmega-details', origin).href;
  const review = new URL('/archive/couponmega/#review', origin).href;
  const context = await page.context().browser().newContext({
    viewport: page.viewportSize(), javaScriptEnabled: false, serviceWorkers: 'block'
  });
  try {
    const reader = await context.newPage();
    reader.setDefaultTimeout(7000);
    await reader.goto(archive);
    await reader.locator('#project-couponmega-details a[href="archive/couponmega/#review"]').press('Enter');
    await reader.waitForURL(review);
    const table = reader.locator('#query-table');
    const ids = ['brand', 'seasonal', 'longtail'];
    assert.equal(await table.locator('caption').count(), 1);
    assert.equal(await table.locator('tbody th[scope="row"]').count(), ids.length);
    assert.deepEqual(await table.locator('tbody tr').evaluateAll(rows => rows.map(row => row.dataset.queryId)), ids);
    assert.ok(await reader.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth));
    for (const id of ids) {
      const row = table.locator('#query-' + id);
      await row.locator('a[href="#decision-' + id + '"]').press('Enter');
      const decision = reader.locator('#decision-' + id + ':target');
      await decision.waitFor();
      await reader.reload();
      assert.ok(await decision.isVisible(), 'The shared editorial decision should survive reload');
      await decision.locator('a[href="#query-' + id + '"]').press('Enter');
      await reader.locator('#query-' + id + ':target').waitFor();
      await reader.goBack();
      await decision.waitFor();
    }
    const file = reader.locator('a[download][href$="search-review.csv"]').first();
    const [download] = await Promise.all([reader.waitForEvent('download'), file.press('Enter')]);
    assert.equal(download.suggestedFilename(), 'search-review.csv');
    const response = await reader.request.get(new URL('search-review.csv', review).href);
    assert.equal(response.status(), 200);
    assert.deepEqual(await buffer(await download.createReadStream()), await response.body());
    await reader.emulateMedia({ media: 'print' });
    for (const id of ids) {
      assert.ok(await table.locator('#query-' + id).isVisible());
      assert.ok(await reader.locator('#decision-' + id).isVisible());
    }
    await reader.emulateMedia({ media: 'screen' });
    await reader.locator('a[href$="#project-couponmega-details"]').first().press('Enter');
    await reader.waitForURL(archive);
    await reader.locator('#project-couponmega-details dl').waitFor();
  } finally {
    await context.close();
  }
  await page.goto(review);
  const mix = page.locator('#query-mix');
  const output = mix.locator('[data-mix-result]');
  const selected = id => mix.locator('input[value="' + id + '"]');
  await selected('brand').uncheck();
  assert.deepEqual(await output.locator('strong').allTextContents(), ['4.00%', '5.02%']);
  assert.match(await output.innerText(), /上升 1\.02 个百分点/);
  await selected('seasonal').uncheck();
  assert.deepEqual(await output.locator('strong').allTextContents(), ['无曝光', '6.67%']);
  assert.match(await output.innerText(), /无法计算/);
  await selected('longtail').uncheck();
  assert.match(await output.innerText(), /至少一项/);
  for (const id of ['brand', 'seasonal', 'longtail']) await selected(id).check();
  assert.deepEqual(await output.locator('strong').allTextContents(), ['4.00%', '3.14%']);
  await auditRegion(page, 'html');
}

export async function checkArchiveSample(page, origin, auditRegion) {
  const archive = new URL('/?view=archive#project-searateguide-details', origin).href;
  const quotes = new URL('/archive/searateguide/#quotes', origin).href;
  const measurement = new URL('#measurement', quotes).href;
  const context = await page.context().browser().newContext({
    viewport: page.viewportSize(), javaScriptEnabled: false, serviceWorkers: 'block'
  });
  try {
    await context.route('**/*', route => new URL(route.request().url()).origin === origin.origin
      ? route.continue() : route.abort());
    const reader = await context.newPage();
    reader.setDefaultTimeout(7000);
    await reader.goto(archive);
    const entry = reader.locator('#project-searateguide a[href="archive/searateguide/#quotes"]');
    assert.ok(await entry.isVisible());
    await entry.press('Enter');
    await reader.waitForURL(quotes);
    const table = reader.getByRole('table');
    assert.equal(await table.count(), 1);
    assert.ok(await table.locator('caption').isVisible());
    assert.equal(await table.locator('thead th[scope=col]').count(), 3);
    assert.equal(await table.locator('tbody th[scope=row]').count(), 7);
    for (const cell of await table.getByRole('cell').all()) {
      assert.ok(await cell.isVisible());
      const bounds = await cell.boundingBox();
      assert.ok(bounds.x >= -1 && bounds.x + bounds.width <= reader.viewportSize().width + 1,
        'Both quotes should fit on the screen together');
    }
    assert.match(await reader.locator('#difference').innerText(), /11\.74\s*MYR/);
    const calculation = reader.locator('details#calculation');
    await calculation.locator('summary').press('Enter');
    assert.ok(await calculation.evaluate(el => el.open), 'Expand the worked calculation using the keyboard');
    await reader.locator('a[href="#measurement"]').first().press('Enter');
    await reader.waitForURL(measurement);
    assert.deepEqual(await reader.locator('#measurement li code').allTextContents(),
      ['compare_start', 'compare_complete', 'provider_outbound_click']);
    await reader.reload();
    assert.ok(await reader.locator('#measurement:target').isVisible());
    assert.ok(await reader.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth));
    await reader.goBack();
    await reader.waitForURL(quotes);
    assert.ok(await reader.locator('#quotes:target').isVisible());
    const oldResume = reader.locator('a[href^="https://erick-zzz.github.io/zhangjianhua/"]');
    assert.ok(await oldResume.first().isVisible(), 'The original résumé should be available alongside the example');
    const returnLink = reader.locator('a[href$="#project-searateguide-details"]').first();
    assert.equal(await returnLink.evaluate(a => a.href), archive, 'Return directly to the archived project');
    await returnLink.press('Enter');
    await reader.waitForURL(archive);
    await reader.locator('#project-searateguide-details dl').waitFor();
  } finally {
    await context.close();
  }
  await page.goto(measurement);
  await auditRegion(page, 'html');
}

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
