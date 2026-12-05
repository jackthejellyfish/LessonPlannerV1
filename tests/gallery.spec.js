const { test, expect } = require('@playwright/test');

/* =========================================================
   GALLERY WALK (stage 10, added 2026-12-04)
   Six pictures with questions go round the room (printed one to an A4
   page); students answer on a sheet (printed two to a page); the
   teacher then reveals each answer on the board.
========================================================= */

async function openGallery(page, lesson = 0){
  await page.goto('/index.html');
  await page.locator('.lesson-card').nth(lesson).click();
  await page.locator('.step').nth(11).evaluate((el) => el.click());
  await expect(page.locator('#stage12')).toBeVisible();
}

test('board: cards start covered; uncover one, open it, reveal its answer, step through, show / hide all', async ({ page }) => {
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  await openGallery(page);

  // The cards start covered (the class has to find them on the walls):
  // the first tap uncovers one, the next opens it big.
  await expect(page.locator('.gw-card')).toHaveCount(6);
  await expect(page.locator('.gw-card.shown')).toHaveCount(0);
  await expect(page.locator('.gw-card').nth(2).locator('.gw-card-q')).toBeHidden();
  await expect(page.locator('.gw-card').nth(2).locator('.gw-cover-num')).toHaveText('3');
  await page.locator('.gw-card').nth(2).click();
  await expect(page.locator('#galleryOverview')).toBeVisible();
  await expect(page.locator('.gw-card').nth(2).locator('.gw-card-q')).toBeVisible();
  await expect(page.locator('.gw-card.shown')).toHaveCount(1);
  await page.locator('.gw-card').nth(2).click();
  await expect(page.locator('#galleryCheck')).toBeVisible();
  await expect(page.locator('#galleryNum')).toHaveText('Station 3 of 6');
  await expect(page.locator('#galleryAnswerText')).toBeHidden();

  await page.click('#galleryAnswer');
  await expect(page.locator('#galleryAnswerText')).toBeVisible();
  await expect(page.locator('#galleryAnswer')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('.gw-dot').nth(2)).toHaveClass(/done/);

  await page.click('#galleryNextStationBtn');
  await expect(page.locator('#galleryNum')).toHaveText('Station 4 of 6');
  await expect(page.locator('#galleryAnswerText')).toBeHidden();
  await page.locator('.gw-dot').nth(5).click();
  await expect(page.locator('#galleryNextStationBtn')).toBeDisabled();

  // The revealed answer stays revealed on the overview card.
  await page.click('#galleryAllBtn');
  await expect(page.locator('#galleryOverview')).toBeVisible();
  await expect(page.locator('.gw-card').nth(2)).toHaveClass(/revealed/);
  await expect(page.locator('.gw-card.revealed')).toHaveCount(1);
  // Stations opened big are uncovered too (3, 4 and 6); Show all / Hide all.
  await expect(page.locator('.gw-card.shown')).toHaveCount(3);
  await expect(page.locator('#galleryShowAllBtn')).toHaveText('Show all');
  await page.click('#galleryShowAllBtn');
  await expect(page.locator('.gw-card.shown')).toHaveCount(6);
  await expect(page.locator('#galleryShowAllBtn')).toHaveText('Hide all');
  await page.click('#galleryShowAllBtn');
  await expect(page.locator('.gw-card.shown')).toHaveCount(0);

  expect(errors).toEqual([]);
});

test('fits a 1280x720 board in both views', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 720 });
  await openGallery(page);
  const bottoms = async () => page.evaluate(() => {
    const s = document.querySelector('#stage12');
    const foot = s.querySelector('.stage-footer').getBoundingClientRect().top;
    const shown = [...s.querySelectorAll('.gw-card, .gw-check-pic, .gw-check-side')].filter((e) => e.offsetParent);
    return { foot, content: Math.max(...shown.map((e) => e.getBoundingClientRect().bottom)) };
  });
  let b = await bottoms();
  expect(b.content, 'overview cards end above the footer').toBeLessThanOrEqual(b.foot);
  await page.click('#galleryCheckBtn');
  await page.click('#galleryAnswer');
  b = await bottoms();
  expect(b.content, 'one station ends above the footer').toBeLessThanOrEqual(b.foot);
});

test('prints six A4 posters and two answer sheets to a page', async ({ page }) => {
  await openGallery(page);
  await page.evaluate(() => { window.print = () => {}; });

  await page.click('#galleryPrintBtn');
  const box = page.locator('#printableActivity');
  await expect(box.locator('.pa-gw-page')).toHaveCount(6);
  await expect(box.locator('.pa-gw-page .gw-svg')).toHaveCount(6);
  await expect(box.locator('.pa-gw-num').nth(5)).toHaveText('6');
  await expect(box).toHaveClass(/pa-tight/);

  // Each poster is exactly one page tall and nothing spills out of it,
  // laid out at the printed width (A4 less its 9mm margins, at 96dpi).
  await page.setViewportSize({ width: 726, height: 1047 });
  await page.emulateMedia({ media: 'print' });
  await page.evaluate(() => document.getElementById('printableActivity').classList.add('active-print'));
  const pages = await page.evaluate(() => [...document.querySelectorAll('.pa-gw-page')].map((p) => {
    const r = p.getBoundingClientRect();
    const last = p.lastElementChild.getBoundingClientRect();
    return { h: r.height, spill: last.bottom - r.bottom };
  }));
  for (const p of pages) {
    expect(Math.round(p.h / 96 * 25.4)).toBe(277); // inside the 279mm that A4's 9mm margins leave
    expect(p.spill).toBeLessThanOrEqual(1);
  }
  await page.emulateMedia({ media: 'screen' });

  await page.click('#galleryAnswersPrintBtn');
  await expect(box.locator('.pa-gw-sheet')).toHaveCount(2);
  await expect(box.locator('.pa-gw-cut')).toHaveCount(1);
  await expect(box.locator('.pa-gw-sheet').first().locator('.pa-gw-answers li')).toHaveCount(6);
});
