import assert from 'node:assert/strict';

export async function checkResume(page, origin) {
  await page.goto(new URL('/?view=archive#about', origin).href);
  const resume = page.locator('#about');
  assert.equal(await page.locator('#top + section').getAttribute('id'), 'about');
  assert.equal(await resume.locator('.resume-jobs > li').count(), 4);
  assert.match(await resume.locator('#resume-education').innerText(), /MBA 在读/);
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
  await resume.getByRole('link', { name: 'CouponMega 职责与交付' }).click();
  await page.locator('#project-couponmega-details:visible').waitFor();
}
