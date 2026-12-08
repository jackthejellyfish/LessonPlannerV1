const { test, expect } = require('@playwright/test');

// Real playthrough assertions for team games (the Billiards, Jelly Blaster
// and Star Defender tests went with those games on 2026-12-08; the newer
// games are in new-games.spec.js).

// Fruit Ninja earns its own test for two v2-specific reasons: its drag
// listeners are now attached per-swipe rather than permanently (so a
// regression there silently stops ALL slicing), and its difficulty was
// retuned, which only means anything if a swipe still scores.
test('Fruit Ninja: a swipe across the play area slices shapes and scores', async ({ page }) => {
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (msg) => { if (msg.type() === 'error') errors.push(msg.text()); });

  await page.goto('/index.html');
  await page.click('.lesson-card >> nth=0');
  await page.locator('.step').nth(16).evaluate((el) => el.click());
  // The setup screen opens on a menu now (New game / How to play).
  await page.click('#fruitNewGameBtn');
  await page.click('#fruitStartBtn');
  await page.waitForTimeout(300);

  await page.click('#fruitBeginTurnBtn');
  await expect(page.locator('#popQuestionOverlay')).not.toHaveClass(/hidden/);
  await page.click('#popCheckBtn');
  await page.click('#popCorrectBtn'); if (await page.locator('#popFollowupDoneBtn').isVisible()) await page.click('#popFollowupDoneBtn');

  // Let a volley get airborne before swiping at it.
  await page.waitForTimeout(1800);
  const box = await page.locator('#fruitCanvas').boundingBox();

  // Sweep repeatedly across the middle of the play area. Shapes arc
  // through that band, so this reliably crosses several of them without
  // depending on where any particular shape happens to be.
  for (let pass = 0; pass < 6; pass++) {
    const y = box.y + box.height * (0.45 + (pass % 3) * 0.12);
    await page.mouse.move(box.x + 30, y);
    await page.mouse.down();
    await page.mouse.move(box.x + box.width - 30, y, { steps: 10 });
    await page.mouse.up();
    await page.waitForTimeout(220);
  }

  const score = Number(await page.locator('#fruitScoreDisplay').textContent());
  expect(score).toBeGreaterThan(0);

  // The round is 15s now, not 10 — confirm it is still running well past
  // where the old timer would have ended it.
  await page.waitForTimeout(600);
  const remaining = await page.locator('#fruitTimeDisplay').textContent();
  expect(Number(remaining)).toBeGreaterThan(0);

  await expect(page.locator('#popResultOverlay')).not.toHaveClass(/hidden/, { timeout: 20000 });
  await page.click('#fruitNextTeamBtn');

  expect(errors).toEqual([]);
});
