import assert from 'node:assert/strict';

async function measureImages(page) {
  return page.evaluate(async () => {
    async function readPixels(image) {
      await image.decode();
      const canvas = document.createElement('canvas');
      canvas.width = image.naturalWidth;
      canvas.height = image.naturalHeight;
      const ctx = canvas.getContext('2d');
      ctx.drawImage(image, 0, 0);
      return { width: canvas.width, height: canvas.height, pixels: ctx.getImageData(0, 0, canvas.width, canvas.height).data };
    }
    const reference = await readPixels(document.querySelector('#reference-image'));
    const scores = [];
    for (const method of ['bicubic', 'learned']) {
      const sample = await readPixels(document.querySelector('#pair-fallback img[data-method="' + method + '"]'));
      if (sample.width !== reference.width || sample.height !== reference.height) throw new Error('Different output framing');
      let absolute = 0, squared = 0;
      for (let i = 0; i < reference.pixels.length; i += 4) {
        for (let c = 0; c < 3; c++) {
          const delta = reference.pixels[i + c] - sample.pixels[i + c];
          absolute += Math.abs(delta);
          squared += delta * delta;
        }
      }
      const count = sample.width * sample.height * 3;
      scores.push({ method, mae: absolute / count, psnr: 10 * Math.log10(255 ** 2 / (squared / count)) });
    }
    return scores;
  });
}

export async function checkUpscaleComparison(page, origin, auditRegion) {
  const url = new URL('/archive/aimegapro/#compare', origin);
  const archive = new URL('/?view=archive#project-aimegapro-details', origin);
  await page.goto(archive.href);
  await page.locator('#project-aimegapro-details a[href="archive/aimegapro/#compare"]').press('Enter');
  await page.waitForURL(url.href);
  const range = page.locator('#split-position');
  await range.waitFor();
  for (const [key, value] of [['End', '100'], ['Home', '0'], ['ArrowRight', '1']]) {
    await range.press(key);
    assert.equal(await range.inputValue(), value);
    assert.equal(await page.locator('#wipe .wipe-before').evaluate(el => getComputedStyle(el).getPropertyValue('--split').trim()), value + '%');
  }
  for (const result of await measureImages(page)) {
    for (const metric of ['mae', 'psnr']) {
      const cell = page.locator('#score-table tr[data-method="' + result.method + '"] [data-metric="' + metric + '"]');
      const display = Number(await cell.getAttribute('value'));
      assert.ok(Math.abs(display - result[metric]) <= .00501, result.method + ' ' + metric + ' differs from rendered RGB pixels');
      assert.ok((await cell.textContent()).includes(display.toFixed(2)), 'Visible score should match the pixels');
    }
  }
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth));
  await auditRegion(page, 'html');
  const context = await page.context().browser().newContext({ javaScriptEnabled: false, viewport: page.viewportSize() });
  try {
    const plain = await context.newPage();
    await plain.goto(url.href);
    for (const key of ['bicubic', 'learned']) assert.ok(await plain.locator('#pair-fallback img[data-method="' + key + '"]').isVisible());
    assert.ok(await plain.locator('#reference-image').isVisible());
    assert.ok(await plain.locator('#split-position').isHidden());
    await plain.locator('a[href="#method"]').first().press('Enter'); await plain.locator('#method:target').waitFor();
    await plain.reload();
    await plain.emulateMedia({media:'print'});
    assert.ok(await plain.locator('#score-table').isVisible());
    assert.ok(await plain.locator('#pair-fallback').isVisible());
    await plain.emulateMedia({media:'screen'});
    await plain.locator('a[href$="#project-aimegapro-details"]').first().press('Enter');
    await plain.waitForURL(archive.href);
    assert.ok(await plain.locator('#project-aimegapro-details').isVisible());
  } finally { await context.close(); }
}
