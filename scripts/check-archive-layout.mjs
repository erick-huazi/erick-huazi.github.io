import assert from 'node:assert/strict';

export async function checkArchiveLayout(page, origin) {
  await page.goto(new URL('/?view=archive#work', origin).href);
  await page.evaluate(async () => {
    await document.fonts.ready;
    await new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done)));
  });
  const archive = page.locator('#project-archive');
  const first = archive.locator('article').first();
  const title = first.getByRole('heading', {level:3});
  assert.equal(await title.innerText(), 'CouponMega');
  const geometry = await title.boundingBox();
  const viewport = page.viewportSize();
  assert.ok(geometry.y >= 0 && geometry.y + geometry.height <= viewport.height,
    'Show the first archived project title in the initial viewport');
  const work = page.locator('#work');
  assert.equal(await work.getByRole('heading', {level:2}).innerText(), '过往实践');
  const summary = first.locator('details > summary');
  if (viewport.width <= 390) {
    assert.ok(await summary.evaluate(el => {
      const r = el.getBoundingClientRect();
      return r.height >= 44 && r.bottom <= innerHeight &&
        el.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2));
    }), 'Expose the complete first disclosure as a reachable mobile touch target');
  }
  await summary.press('Enter');
  assert.ok(await first.locator('.archive-facts').isVisible());
  assert.ok(await first.evaluate(el => el.scrollWidth <= el.clientWidth + 1),
    'Keep responsibilities, evidence links and consultation actions inside the card');
  await summary.press('Enter');
  assert.ok(await first.locator('.archive-facts').isHidden());
  await work.locator('[data-project-filter="all"]').press('Enter');
  assert.equal(await work.getByRole('heading', {level:2}).innerText(), '项目经历');
  const directory = work.locator('.project-directory');
  assert.ok(await directory.isHidden(), 'An expanded list already shows the project names');
  await archive.locator(':scope > summary').press('Enter');
  assert.ok(await directory.isVisible(), 'Keep the jump links available when the list collapses');
}
