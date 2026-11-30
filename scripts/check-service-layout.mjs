import assert from 'node:assert/strict';

export async function checkServiceLayout(page, origin) {
  await page.goto(new URL('/#services', origin).href);
  await page.evaluate(async () => {
    await document.fonts.ready;
    await new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done)));
  });
  const services = page.locator('.service-card');
  await page.waitForFunction(() => {
    const top = document.getElementById('services').getBoundingClientRect().top;
    const headerBottom = document.querySelector('.nav').getBoundingClientRect().bottom;
    return top >= headerBottom - 1 && top <= headerBottom + 32;
  });
  const expectCurrent = async id => {
    await page.locator('#nav-links a[href="#' + id + '"][aria-current="location"]').waitFor({state:'attached'});
    assert.equal(await page.locator('#nav-links [aria-current]').count(), 1);
  };
  await expectCurrent('services');
  assert.equal(await services.count(), 3);
  for (const service of await services.all()) {
    const summary = service.locator('summary');
    const scenario = service.locator('.offer-lead');
    const direction = service.locator('.offer-body [data-service]');
    assert.equal(await service.locator('h3').innerText(), await direction.getAttribute('data-service'),
      'The visible service name should match the choice on its inquiry form');
    assert.ok(await scenario.evaluate(lead => {
      const r = lead.getBoundingClientRect();
      return r.top >= 0 && r.bottom <= innerHeight;
    }), 'Read each service and its example in the first viewport');
    assert.ok(await summary.evaluate(el => {
      const icon = el.querySelector('.offer-toggle-symbol').getBoundingClientRect();
      const hit = document.elementFromPoint(icon.x + icon.width / 2, icon.y + icon.height / 2);
      return el.getBoundingClientRect().height >= 44 && el.contains(hit);
    }), 'All three disclosure controls should be immediately reachable');
  }
  for (const service of await services.all()) {
    const summary = service.locator('summary');
    await summary.press('Enter');
    assert.ok(await service.locator('.offer-body ul').isVisible());
    const action = service.locator('.offer-body [data-service]');
    assert.ok(await action.isVisible());
    assert.ok(await action.evaluate(el => el.getBoundingClientRect().height >= 44));
    assert.ok(await service.evaluate(el => el.scrollWidth <= el.clientWidth + 1));
    await summary.press('Space');
    assert.ok(await action.isHidden());
  }
  assert.ok(await page.locator('.consult-strip [data-service="一对一咨询"]').isVisible());
  for (const id of ['work','services','about','services']) {
    await page.locator('#' + id).evaluate(el => el.scrollIntoView({behavior:'instant', block:'start'}));
    await expectCurrent(id);
  }
  if (page.viewportSize().width === 844) {
    // A boundary at y=200 lies above the portrait reading line and below the landscape line.
    for (const [width, height, current] of [[390,844,'services'], [844,390,'work']]) {
      await page.setViewportSize({width,height});
      await page.evaluate(() => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done))));
      await page.locator('#services').evaluate(el => window.scrollTo({
        top: scrollY + el.getBoundingClientRect().top - 200, behavior:'instant'
      }));
      await expectCurrent(current);
    }
  }
}
